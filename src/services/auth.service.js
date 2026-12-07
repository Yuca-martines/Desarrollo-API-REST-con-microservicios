const bcrypt = require('bcryptjs');
const env = require('../config/env');
const DatabasePool = require('../config/database');
const CuentaRepository = require('../repositories/cuenta.repository');
const VerificacionRepository = require('../repositories/verificacion.repository');
const AuthStrategyFactory = require('../patterns/auth-strategy/auth-strategy.factory');
const AuthEventBus = require('../patterns/event-bus');
const VerificationEmailObserver = require('../patterns/verification-email.observer');
const JwtService = require('./jwt.service');
const {
  RequiredFieldsHandler,
  EmailFormatHandler,
  PasswordStrengthHandler,
  TextLengthHandler,
  AllowedValueHandler,
  validateWithChain,
} = require('../patterns/validation-chain');
const {
  ConflictError,
  ValidationError,
  NotFoundError,
  UnauthorizedError,
} = require('../errors/app-error');
const {
  sha256Hex,
  generateAlphanumericCode,
  generateRandomToken,
  safeCompareHex,
} = require('../utils/crypto');

class AuthService {
  #db;
  #cuentaRepo;
  #verificacionRepo;
  #strategyFactory;
  #eventBus;
  #jwtService;

  constructor({
    db = DatabasePool.getInstance(),
    cuentaRepo = new CuentaRepository(),
    verificacionRepo = new VerificacionRepository(),
    jwtService = new JwtService(),
  } = {}) {
    this.#db = db;
    this.#cuentaRepo = cuentaRepo;
    this.#verificacionRepo = verificacionRepo;
    this.#strategyFactory = new AuthStrategyFactory(this.#cuentaRepo);
    this.#jwtService = jwtService;

    this.#eventBus = AuthEventBus.getInstance();
    if (!AuthService.#observerRegistered) {
      this.#eventBus.subscribe('cuenta.registrada', new VerificationEmailObserver());
      this.#eventBus.subscribe('verificacion.reenviada', new VerificationEmailObserver());
      AuthService.#observerRegistered = true;
    }
  }

  static #observerRegistered = false;

  #buildVerificationPayload(metodoVerificacion) {
    const tipo = metodoVerificacion === 'enlace' ? 'enlace' : 'codigo';
    if (tipo === 'enlace') {
      const rawToken = generateRandomToken(32);
      const expiraEn = new Date(Date.now() + env.ttl.verificationLinkHours * 60 * 60 * 1000);
      return {
        tipo: 'enlace',
        rawValue: rawToken,
        hash: sha256Hex(rawToken),
        expiraEn,
        enlace: `${env.baseUrl}/api/auth/verificar?token=${encodeURIComponent(rawToken)}`,
        codigo: null,
        expiraTexto: `${env.ttl.verificationLinkHours} horas`,
      };
    }

    const rawCode = generateAlphanumericCode(6);
    const expiraEn = new Date(Date.now() + env.ttl.verificationCodeMinutes * 60 * 1000);
    return {
      tipo: 'codigo',
      rawValue: rawCode,
      hash: sha256Hex(rawCode),
      expiraEn,
      enlace: null,
      codigo: rawCode,
      expiraTexto: `${env.ttl.verificationCodeMinutes} minutos`,
    };
  }

  async registrar(input) {
    validateWithChain(
      [
        new RequiredFieldsHandler(['correo', 'password', 'nombre']),
        new EmailFormatHandler('correo'),
        new PasswordStrengthHandler('password'),
        new TextLengthHandler('nombre', 100, 'nombre'),
        new AllowedValueHandler('metodoVerificacion', ['codigo', 'enlace'], false),
      ],
      input
    );

    const correo = String(input.correo).trim().toLowerCase();
    const nombre = String(input.nombre).trim();
    const password = String(input.password);
    const verificationData = this.#buildVerificationPayload(input.metodoVerificacion);

    const existente = await this.#cuentaRepo.buscarPorCorreo(correo);
    if (existente) {
      throw new ConflictError('Ya existe una cuenta registrada con ese correo electrónico');
    }

    const passwordSal = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, passwordSal);

    let cuenta;
    try {
      cuenta = await this.#db.withTransaction(async (client) => {
        const nuevaCuenta = await this.#cuentaRepo.crear(
          {
            correo,
            nombre,
            passwordHash,
            passwordSal,
            verificada: false,
          },
          client
        );

        await this.#verificacionRepo.crear(
          {
            cuentaId: nuevaCuenta.id,
            tipo: verificationData.tipo,
            hash: verificationData.hash,
            expiraEn: verificationData.expiraEn,
          },
          client
        );

        return nuevaCuenta;
      });
    } catch (error) {
      if (error.code === '23505') {
        throw new ConflictError('Ya existe una cuenta registrada con ese correo electrónico');
      }
      throw error;
    }

    const [envioResult] = await this.#eventBus.notify('cuenta.registrada', {
      correo: cuenta.correo,
      nombre: cuenta.nombre,
      tipo: verificationData.tipo,
      codigo: verificationData.codigo,
      enlace: verificationData.enlace,
      expiraTexto: verificationData.expiraTexto,
    });

    return {
      mensaje: envioResult?.enviado
        ? 'Cuenta registrada correctamente. Revisa tu correo para verificarla.'
        : 'Cuenta registrada, pero hubo un problema al enviar el correo de verificación. Puedes solicitar un reenvío.',
      correoEnviado: Boolean(envioResult?.enviado),
      ...(envioResult?.detalle ? { detalleEnvio: envioResult.detalle } : {}),
      cuenta: cuenta.toJSON(),
    };
  }

  async verificarPorCodigo(input) {
    validateWithChain(
      [new RequiredFieldsHandler(['correo', 'codigo']), new EmailFormatHandler('correo')],
      input
    );

    const correo = String(input.correo).trim().toLowerCase();
    const codigo = String(input.codigo).trim().toUpperCase();

    const cuenta = await this.#cuentaRepo.buscarPorCorreo(correo);
    if (!cuenta) {
      throw new ValidationError('Código de verificación inválido o expirado');
    }
    if (cuenta.verificada) {
      throw new ValidationError('La cuenta ya se encuentra verificada');
    }

    const registro = await this.#verificacionRepo.buscarUltimoActivo(cuenta.id, 'codigo');
    if (!registro || !registro.esUtilizable()) {
      throw new ValidationError(
        'El código de verificación es inválido, ya fue usado, expiró o superó los 5 intentos'
      );
    }

    const inputHash = sha256Hex(codigo);
    if (!safeCompareHex(inputHash, registro.hash)) {
      const actualizado = await this.#verificacionRepo.registrarIntentoFallido(registro.id);
      if (actualizado?.superoIntentos()) {
        throw new ValidationError(
          'Código incorrecto. Se alcanzó el máximo de 5 intentos; solicita un reenvío.'
        );
      }
      throw new ValidationError('Código de verificación incorrecto');
    }

    const cuentaVerificada = await this.#db.withTransaction(async (client) => {
      const usado = await this.#verificacionRepo.marcarComoUsado(registro.id, client);
      if (!usado) {
        throw new ValidationError('El código de verificación ya fue usado o expiró');
      }
      return this.#cuentaRepo.marcarVerificada(cuenta.id, client);
    });

    return {
      mensaje: 'Cuenta verificada correctamente',
      cuenta: cuentaVerificada.toJSON(),
    };
  }

  async verificarPorEnlace(input) {
    validateWithChain([new RequiredFieldsHandler(['token'])], input);

    const tokenHash = sha256Hex(String(input.token).trim());
    const registro = await this.#verificacionRepo.buscarPorHash(tokenHash, 'enlace');

    if (!registro || !registro.esUtilizable()) {
      throw new ValidationError(
        'El enlace de verificación es inválido, ya fue utilizado o expiró'
      );
    }

    const cuenta = await this.#cuentaRepo.buscarPorId(registro.cuentaId);
    if (!cuenta) {
      throw new ValidationError('Cuenta asociada no encontrada');
    }
    if (cuenta.verificada) {
      throw new ValidationError('La cuenta ya se encuentra verificada');
    }

    const cuentaVerificada = await this.#db.withTransaction(async (client) => {
      const usado = await this.#verificacionRepo.marcarComoUsado(registro.id, client);
      if (!usado) {
        throw new ValidationError('El enlace de verificación ya fue utilizado o expiró');
      }
      return this.#cuentaRepo.marcarVerificada(cuenta.id, client);
    });

    return {
      mensaje: 'Cuenta verificada correctamente',
      cuenta: cuentaVerificada.toJSON(),
    };
  }

  async reenviarVerificacion(input) {
    validateWithChain(
      [
        new RequiredFieldsHandler(['correo']),
        new EmailFormatHandler('correo'),
        new AllowedValueHandler('metodoVerificacion', ['codigo', 'enlace'], false),
      ],
      input
    );

    const correo = String(input.correo).trim().toLowerCase();
    const cuenta = await this.#cuentaRepo.buscarPorCorreo(correo);
    if (!cuenta) {
      throw new NotFoundError('No existe una cuenta registrada con ese correo');
    }
    if (cuenta.verificada) {
      throw new ConflictError('La cuenta ya se encuentra verificada');
    }

    const verificationData = this.#buildVerificationPayload(input.metodoVerificacion);

    await this.#db.withTransaction(async (client) => {
      await this.#verificacionRepo.anularPendientes(cuenta.id, client);
      await this.#verificacionRepo.crear(
        {
          cuentaId: cuenta.id,
          tipo: verificationData.tipo,
          hash: verificationData.hash,
          expiraEn: verificationData.expiraEn,
        },
        client
      );
    });

    const [envioResult] = await this.#eventBus.notify('verificacion.reenviada', {
      correo: cuenta.correo,
      nombre: cuenta.nombre,
      tipo: verificationData.tipo,
      codigo: verificationData.codigo,
      enlace: verificationData.enlace,
      expiraTexto: verificationData.expiraTexto,
    });

    return {
      mensaje: envioResult?.enviado
        ? 'Se envió un nuevo correo de verificación. Los códigos anteriores fueron anulados.'
        : 'Se generó una nueva verificación (anulando la anterior), pero falló el envío del correo.',
      correoEnviado: Boolean(envioResult?.enviado),
      ...(envioResult?.detalle ? { detalleEnvio: envioResult.detalle } : {}),
    };
  }

  async login(input) {
    const emailStrategy = this.#strategyFactory.createStrategy('correo');
    const cuenta = await emailStrategy.autenticar(input);
    const token = this.#jwtService.signToken(cuenta);

    return {
      token,
      tipo: 'Bearer',
      expiraEn: env.jwtExpiresIn,
      cuenta: cuenta.toJSON(),
    };
  }

  async obtenerPerfil(cuentaId) {
    const cuenta = await this.#cuentaRepo.buscarPorId(cuentaId);
    if (!cuenta) {
      throw new UnauthorizedError('La cuenta de la sesión no existe');
    }
    return cuenta.toJSON();
  }
}

module.exports = AuthService;
