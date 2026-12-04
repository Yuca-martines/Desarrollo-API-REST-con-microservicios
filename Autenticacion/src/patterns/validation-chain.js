const { ValidationError } = require('../errors/app-error');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Patrón Chain of Responsibility: manejador base para validación de entradas.
 */
class ValidationHandler {
  #next = null;

  setNext(handler) {
    this.#next = handler;
    return handler;
  }

  handle(data, errors = []) {
    this.validate(data, errors);
    if (this.#next) {
      return this.#next.handle(data, errors);
    }
    return errors;
  }

  // eslint-disable-next-line no-unused-vars
  validate(data, errors) {
    throw new Error('Método validate() debe ser implementado por la subclase');
  }
}

class RequiredFieldsHandler extends ValidationHandler {
  #fields;

  constructor(fields) {
    super();
    this.#fields = fields;
  }

  validate(data, errors) {
    for (const field of this.#fields) {
      const value = data?.[field];
      if (
        value === undefined ||
        value === null ||
        (typeof value === 'string' && value.trim() === '')
      ) {
        errors.push({ campo: field, mensaje: `El campo '${field}' es obligatorio` });
      }
    }
  }
}

class EmailFormatHandler extends ValidationHandler {
  #field;

  constructor(field = 'correo') {
    super();
    this.#field = field;
  }

  validate(data, errors) {
    const value = data?.[this.#field];
    if (value === undefined || value === null || String(value).trim() === '') {
      return;
    }
    if (typeof value !== 'string') {
      errors.push({ campo: this.#field, mensaje: 'El correo debe ser texto' });
      return;
    }
    const normalized = value.trim().toLowerCase();
    if (normalized.length > 255 || !EMAIL_REGEX.test(normalized)) {
      errors.push({
        campo: this.#field,
        mensaje: 'El formato del correo electrónico no es válido',
      });
    }
  }
}

class PasswordStrengthHandler extends ValidationHandler {
  #field;

  constructor(field = 'password') {
    super();
    this.#field = field;
  }

  validate(data, errors) {
    const value = data?.[this.#field];
    if (value === undefined || value === null || value === '') {
      return;
    }
    if (typeof value !== 'string') {
      errors.push({ campo: this.#field, mensaje: 'La contraseña debe ser texto' });
      return;
    }
    const hasMinLength = value.length >= 8;
    const hasUpper = /[A-Z]/.test(value);
    const hasLower = /[a-z]/.test(value);
    const hasDigit = /[0-9]/.test(value);

    if (!hasMinLength || !hasUpper || !hasLower || !hasDigit) {
      errors.push({
        campo: this.#field,
        mensaje:
          'La contraseña debe tener mínimo 8 caracteres, al menos una mayúscula, una minúscula y un número',
      });
    }
  }
}

class TextLengthHandler extends ValidationHandler {
  #field;
  #maxLength;
  #label;

  constructor(field, maxLength, label = field) {
    super();
    this.#field = field;
    this.#maxLength = maxLength;
    this.#label = label;
  }

  validate(data, errors) {
    const value = data?.[this.#field];
    if (value === undefined || value === null) {
      return;
    }
    if (typeof value !== 'string') {
      errors.push({ campo: this.#field, mensaje: `El campo '${this.#label}' debe ser texto` });
      return;
    }
    if (value.trim().length > this.#maxLength) {
      errors.push({
        campo: this.#field,
        mensaje: `El campo '${this.#label}' no puede superar ${this.#maxLength} caracteres`,
      });
    }
  }
}

class AllowedValueHandler extends ValidationHandler {
  #field;
  #allowedValues;
  #required;

  constructor(field, allowedValues, required = false) {
    super();
    this.#field = field;
    this.#allowedValues = allowedValues;
    this.#required = required;
  }

  validate(data, errors) {
    const value = data?.[this.#field];
    if (value === undefined || value === null || value === '') {
      if (this.#required) {
        errors.push({ campo: this.#field, mensaje: `El campo '${this.#field}' es obligatorio` });
      }
      return;
    }
    if (!this.#allowedValues.includes(value)) {
      errors.push({
        campo: this.#field,
        mensaje: `El campo '${this.#field}' debe ser uno de: ${this.#allowedValues.join(', ')}`,
      });
    }
  }
}

function buildChain(handlers) {
  for (let i = 0; i < handlers.length - 1; i += 1) {
    handlers[i].setNext(handlers[i + 1]);
  }
  return handlers[0];
}

function validateWithChain(handlers, data) {
  const head = buildChain(handlers);
  const errors = head.handle(data, []);
  if (errors.length > 0) {
    throw new ValidationError('Datos de entrada inválidos', errors);
  }
}

module.exports = {
  ValidationHandler,
  RequiredFieldsHandler,
  EmailFormatHandler,
  PasswordStrengthHandler,
  TextLengthHandler,
  AllowedValueHandler,
  validateWithChain,
};
