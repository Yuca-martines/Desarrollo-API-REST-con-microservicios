/**
 * Patrón Singleton para el registro estructurado de eventos del servidor.
 */
class Logger {
  static #instance = null;

  constructor() {
    if (Logger.#instance) {
      return Logger.#instance;
    }
    Logger.#instance = this;
  }

  static getInstance() {
    if (!Logger.#instance) {
      Logger.#instance = new Logger();
    }
    return Logger.#instance;
  }

  #format(level, message, meta) {
    const entry = {
      timestamp: new Date().toISOString(),
      service: 'srv-autenticacion',
      level,
      message,
    };
    if (meta && Object.keys(meta).length > 0) {
      entry.meta = meta;
    }
    return JSON.stringify(entry);
  }

  info(message, meta = {}) {
    console.log(this.#format('INFO', message, meta));
  }

  warn(message, meta = {}) {
    console.warn(this.#format('WARN', message, meta));
  }

  error(message, meta = {}) {
    console.error(this.#format('ERROR', message, meta));
  }
}

module.exports = Logger;
