/**
 * Patrón Strategy: contrato base para las estrategias de autenticación (correo, Google, Facebook).
 */
class AuthStrategy {
  // eslint-disable-next-line no-unused-vars
  async autenticar(payload) {
    throw new Error('El método autenticar() debe ser implementado por la estrategia');
  }
}

module.exports = AuthStrategy;
