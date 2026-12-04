/**
 * Error base de la aplicación para traducir excepciones de dominio a códigos HTTP.
 */
class AppError extends Error {
  #statusCode;
  #detalles;

  constructor(message, statusCode = 500, detalles = []) {
    super(message);
    this.name = this.constructor.name;
    this.#statusCode = statusCode;
    this.#detalles = Array.isArray(detalles) ? detalles : [];
    Error.captureStackTrace(this, this.constructor);
  }

  get statusCode() {
    return this.#statusCode;
  }

  get detalles() {
    return [...this.#detalles];
  }
}

class ValidationError extends AppError {
  constructor(message = 'Datos de entrada inválidos', detalles = []) {
    super(message, 400, detalles);
  }
}

class UnauthorizedError extends AppError {
  constructor(message = 'No autorizado', detalles = []) {
    super(message, 401, detalles);
  }
}

class NotFoundError extends AppError {
  constructor(message = 'Recurso no encontrado', detalles = []) {
    super(message, 404, detalles);
  }
}

class ConflictError extends AppError {
  constructor(message = 'Conflicto con el estado actual del recurso', detalles = []) {
    super(message, 409, detalles);
  }
}

module.exports = {
  AppError,
  ValidationError,
  UnauthorizedError,
  NotFoundError,
  ConflictError,
};
