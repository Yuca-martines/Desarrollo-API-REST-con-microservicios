/**
 * Patrón Observer: bus de eventos interno para desacoplar acciones del ciclo de autenticación
 * (por ejemplo, envío de correo de verificación al registrar o reenviar).
 */
class AuthEventBus {
  static #instance = null;
  #listeners = new Map();

  constructor() {
    if (AuthEventBus.#instance) {
      return AuthEventBus.#instance;
    }
    AuthEventBus.#instance = this;
  }

  static getInstance() {
    if (!AuthEventBus.#instance) {
      AuthEventBus.#instance = new AuthEventBus();
    }
    return AuthEventBus.#instance;
  }

  subscribe(eventName, observer) {
    if (!this.#listeners.has(eventName)) {
      this.#listeners.set(eventName, []);
    }
    this.#listeners.get(eventName).push(observer);
  }

  async notify(eventName, payload) {
    const observers = this.#listeners.get(eventName) || [];
    const results = [];
    for (const observer of observers) {
      const result = await observer.update(eventName, payload);
      results.push(result);
    }
    return results;
  }
}

module.exports = AuthEventBus;
