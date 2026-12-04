/**
 * Error base de la aplicación para traducir excepciones a respuestas JSON uniformes.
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

class BadGatewayError extends AppError {
  constructor(
    message = 'El servicio de gestión de personal no respondió correctamente',
    detalles = []
  ) {
    super(message, 502, detalles);
  }
}

class ServiceUnavailableError extends AppError {
  constructor(
    message = 'El servicio de gestión de personal no está disponible en este momento',
    detalles = []
  ) {
    super(message, 503, detalles);
  }
}

module.exports = {
  AppError,
  ValidationError,
  UnauthorizedError,
  NotFoundError,
  BadGatewayError,
  ServiceUnavailableError,
};
