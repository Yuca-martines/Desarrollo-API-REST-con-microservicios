const bcrypt = require('bcryptjs');
const AuthStrategy = require('./auth-strategy.base');
const { UnauthorizedError, ForbiddenError } = require('../../errors/app-error');
const {
  RequiredFieldsHandler,
  EmailFormatHandler,
  validateWithChain,
} = require('../validation-chain');

/**
 * Estrategia concreta de autenticación por correo electrónico y contraseña.
 */
class EmailAuthStrategy extends AuthStrategy {
  #cuentaRepository;

  constructor(cuentaRepository) {
    super();
    this.#cuentaRepository = cuentaRepository;
  }

  async autenticar(payload) {
    validateWithChain(
      [new RequiredFieldsHandler(['correo', 'password']), new EmailFormatHandler('correo')],
      payload
    );

    const correo = String(payload.correo).trim().toLowerCase();
    const password = String(payload.password);

    const cuenta = await this.#cuentaRepository.buscarPorCorreo(correo);

    if (!cuenta || !cuenta.passwordHash) {
      throw new UnauthorizedError('Credenciales inválidas');
    }

    const passwordValido = await bcrypt.compare(password, cuenta.passwordHash);
    if (!passwordValido) {
      throw new UnauthorizedError('Credenciales inválidas');
    }

    if (!cuenta.verificada) {
      throw new ForbiddenError(
        'La cuenta aún no ha sido verificada. Revisa tu correo electrónico.'
      );
    }

    return cuenta;
  }
}

module.exports = EmailAuthStrategy;
