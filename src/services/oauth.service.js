const env = require('../config/env');
const DatabasePool = require('../config/database');
const CuentaRepository = require('../repositories/cuenta.repository');
const OAuthRepository = require('../repositories/oauth.repository');
const AuthStrategyFactory = require('../patterns/auth-strategy/auth-strategy.factory');
const JwtService = require('./jwt.service');
const { RequiredFieldsHandler, validateWithChain } = require('../patterns/validation-chain');
const { UnauthorizedError, ValidationError } = require('../errors/app-error');
const {
  sha256Hex,
  generateAlphanumericCode,
  generateRandomToken,
} = require('../utils/crypto');

class OAuthService {
  #db;
  #cuentaRepo;
  #oauthRepo;
  #strategyFactory;
  #jwtService;

  constructor({
    db = DatabasePool.getInstance(),
    cuentaRepo = new CuentaRepository(),
    oauthRepo = new OAuthRepository(),
    jwtService = new JwtService(),
  } = {}) {
    this.#db = db;
    this.#cuentaRepo = cuentaRepo;
    this.#oauthRepo = oauthRepo;
    this.#strategyFactory = new AuthStrategyFactory(this.#cuentaRepo);
    this.#jwtService = jwtService;
  }

  async iniciarFlujo(proveedor) {
    const strategy = this.#strategyFactory.createStrategy(proveedor);
    const rawState = generateRandomToken(32);
    const expiraEn = new Date(Date.now() + env.ttl.oauthStateMinutes * 60 * 1000);

    await this.#oauthRepo.guardarState({
      stateHash: sha256Hex(rawState),
      proveedor,
      expiraEn,
    });

    return strategy.buildAuthorizationUrl(rawState);
  }

  async procesarCallback(proveedor, query) {
    if (query?.error) {
      throw new UnauthorizedError(
        `Autenticación con ${proveedor} cancelada o denegada (${query.error_description || query.error})`
      );
    }

    if (!query?.code || !query?.state) {
      throw new ValidationError(
        'Faltan parámetros de autorización (code o state) en la respuesta del proveedor'
      );
    }

    const stateValido = await this.#oauthRepo.consumirState({
      stateHash: sha256Hex(String(query.state)),
      proveedor,
    });

    if (!stateValido) {
      throw new UnauthorizedError(
        'El parámetro state de OAuth es inválido, ya fue usado o expiró'
      );
    }

    const strategy = this.#strategyFactory.createStrategy(proveedor);
    const profile = await strategy.autenticar({ code: String(query.code) });

    const cuenta = await this.#db.withTransaction(async (client) => {
      const identidadExistente = await this.#oauthRepo.buscarIdentidadPorProveedorUid(
        profile.proveedor,
        profile.proveedorUid,
        client
      );

      if (identidadExistente) {
        return this.#cuentaRepo.buscarPorId(identidadExistente.cuentaId, client);
      }

      let cuentaObjetivo = await this.#cuentaRepo.buscarPorCorreo(profile.correo, client);

      if (cuentaObjetivo) {
        if (!cuentaObjetivo.verificada) {
          cuentaObjetivo = await this.#cuentaRepo.verificarYAnularPassword(
            cuentaObjetivo.id,
            client
          );
        }
      } else {
        cuentaObjetivo = await this.#cuentaRepo.crear(
          {
            correo: profile.correo,
            nombre: profile.nombre,
            passwordHash: null,
            passwordSal: null,
            verificada: true,
          },
          client
        );
      }

      await this.#oauthRepo.vincularIdentidad(
        {
          cuentaId: cuentaObjetivo.id,
          proveedor: profile.proveedor,
          proveedorUid: profile.proveedorUid,
          correo: profile.correo,
        },
        client
      );

      return cuentaObjetivo;
    });

    const rawOAuthCode = generateAlphanumericCode(6);
    const expiraEn = new Date(Date.now() + env.ttl.oauthCodeMinutes * 60 * 1000);

    await this.#oauthRepo.guardarCodigoOAuth({
      codigoHash: sha256Hex(rawOAuthCode),
      cuentaId: cuenta.id,
      expiraEn,
    });

    const redirectUrl = new URL(env.appRedirectUrl);
    redirectUrl.searchParams.set('codigo', rawOAuthCode);
    return redirectUrl.toString();
  }

  async intercambiarCodigoPorToken(input) {
    validateWithChain([new RequiredFieldsHandler(['codigo'])], input);

    const rawCode = String(input.codigo).trim().toUpperCase();
    const registro = await this.#oauthRepo.consumirCodigoOAuth(sha256Hex(rawCode));

    if (!registro) {
      throw new UnauthorizedError('El código OAuth es inválido, ya fue usado o expiró');
    }

    const cuenta = await this.#cuentaRepo.buscarPorId(registro.cuenta_id);
    if (!cuenta) {
      throw new UnauthorizedError('La cuenta asociada al código OAuth no existe');
    }

    const token = this.#jwtService.signToken(cuenta);
    return {
      token,
      tipo: 'Bearer',
      expiraEn: env.jwtExpiresIn,
      cuenta: cuenta.toJSON(),
    };
  }
}

module.exports = OAuthService;
