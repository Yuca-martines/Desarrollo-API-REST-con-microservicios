const { ValidationError } = require('../errors/app-error');
const Usuario = require('../models/usuario.model');
const Telefono = require('../models/telefono.model');
const PerfilSocial = require('../models/perfil-social.model');

/**
 * Patrón Chain of Responsibility: manejador base de validaciones de entrada.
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
    throw new Error('Método validate() debe implementarse en la subclase');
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

class PositiveIntHandler extends ValidationHandler {
  #field;
  #label;

  constructor(field, label = field) {
    super();
    this.#field = field;
    this.#label = label;
  }

  validate(data, errors) {
    const value = data?.[this.#field];
    if (value === undefined || value === null || value === '') return;

    const raw = typeof value === 'string' ? value.trim() : value;
    const parsed = typeof raw === 'number' ? raw : Number(raw);
    if (!Number.isInteger(parsed) || parsed <= 0 || (typeof raw === 'string' && !/^\d+$/.test(raw))) {
      errors.push({
        campo: this.#field,
        mensaje: `El campo '${this.#label}' debe ser un entero positivo`,
      });
    }
  }
}

class TextLengthHandler extends ValidationHandler {
  #field;
  #maxLength;
  #label;

  constructor(field, maxLength = 100, label = field) {
    super();
    this.#field = field;
    this.#maxLength = maxLength;
    this.#label = label;
  }

  validate(data, errors) {
    const value = data?.[this.#field];
    if (value === undefined || value === null) return;
    if (typeof value !== 'string') {
      errors.push({ campo: this.#field, mensaje: `El campo '${this.#label}' debe ser texto` });
      return;
    }
    const trimmed = value.trim();
    if (trimmed.length === 0 || trimmed.length > this.#maxLength) {
      errors.push({
        campo: this.#field,
        mensaje: `El campo '${this.#label}' debe tener entre 1 y ${this.#maxLength} caracteres`,
      });
    }
  }
}

class PastOrTodayDateHandler extends ValidationHandler {
  #field;

  constructor(field = 'fecha_nacimiento') {
    super();
    this.#field = field;
  }

  validate(data, errors) {
    const value = data?.[this.#field];
    if (value === undefined || value === null || value === '') return;
    try {
      Usuario.parseStrictDate(value);
    } catch (error) {
      errors.push({ campo: this.#field, mensaje: error.message });
    }
  }
}

class PhoneNumberHandler extends ValidationHandler {
  #field;

  constructor(field = 'numero') {
    super();
    this.#field = field;
  }

  validate(data, errors) {
    const value = data?.[this.#field];
    if (value === undefined || value === null || value === '') return;
    if (typeof value !== 'string' || !Telefono.PHONE_REGEX.test(value.trim())) {
      errors.push({
        campo: this.#field,
        mensaje: 'El número debe tener entre 7 y 15 dígitos (admite + inicial)',
      });
    }
  }
}

class AllowedValueHandler extends ValidationHandler {
  #field;
  #allowedValues;

  constructor(field, allowedValues) {
    super();
    this.#field = field;
    this.#allowedValues = allowedValues;
  }

  validate(data, errors) {
    const value = data?.[this.#field];
    if (value === undefined || value === null || value === '') return;
    if (!this.#allowedValues.includes(value)) {
      errors.push({
        campo: this.#field,
        mensaje: `El campo '${this.#field}' debe ser uno de: ${this.#allowedValues.join(', ')}`,
      });
    }
  }
}

class HttpUrlHandler extends ValidationHandler {
  #field;
  #maxLength;

  constructor(field = 'url_perfil', maxLength = 255) {
    super();
    this.#field = field;
    this.#maxLength = maxLength;
  }

  validate(data, errors) {
    const value = data?.[this.#field];
    if (value === undefined || value === null || value === '') return;
    if (typeof value !== 'string') {
      errors.push({ campo: this.#field, mensaje: 'La URL debe ser texto' });
      return;
    }
    const trimmed = value.trim();
    if (trimmed.length > this.#maxLength || !PerfilSocial.HTTP_URL_REGEX.test(trimmed)) {
      errors.push({
        campo: this.#field,
        mensaje: `La URL debe iniciar con http:// o https:// y no superar ${this.#maxLength} caracteres`,
      });
    }
  }
}

class BooleanHandler extends ValidationHandler {
  #field;

  constructor(field = 'activo') {
    super();
    this.#field = field;
  }

  validate(data, errors) {
    const value = data?.[this.#field];
    if (value === undefined) return;
    if (typeof value !== 'boolean') {
      errors.push({ campo: this.#field, mensaje: `El campo '${this.#field}' debe ser booleano` });
    }
  }
}

function validateWithChain(handlers, data) {
  for (let i = 0; i < handlers.length - 1; i += 1) {
    handlers[i].setNext(handlers[i + 1]);
  }
  const errors = handlers[0].handle(data, []);
  if (errors.length > 0) {
    throw new ValidationError('Datos de entrada inválidos', errors);
  }
}

module.exports = {
  ValidationHandler,
  RequiredFieldsHandler,
  PositiveIntHandler,
  TextLengthHandler,
  PastOrTodayDateHandler,
  PhoneNumberHandler,
  AllowedValueHandler,
  HttpUrlHandler,
  BooleanHandler,
  validateWithChain,
};
