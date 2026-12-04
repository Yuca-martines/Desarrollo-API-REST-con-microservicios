const EmailAuthStrategy = require('./email-auth.strategy');
const GoogleAuthStrategy = require('./google-auth.strategy');
const FacebookAuthStrategy = require('./facebook-auth.strategy');
const { ValidationError } = require('../../errors/app-error');

/**
 * Patrón Factory Method: instancia la estrategia de autenticación según el proveedor solicitado.
 */
class AuthStrategyFactory {
  #cuentaRepository;

  constructor(cuentaRepository) {
    this.#cuentaRepository = cuentaRepository;
  }

  createStrategy(metodo) {
    switch (metodo) {
      case 'correo':
        return new EmailAuthStrategy(this.#cuentaRepository);
      case 'google':
        return new GoogleAuthStrategy();
      case 'facebook':
        return new FacebookAuthStrategy();
      default:
        throw new ValidationError(`Método de autenticación no soportado: ${metodo}`);
    }
  }
}

module.exports = AuthStrategyFactory;
