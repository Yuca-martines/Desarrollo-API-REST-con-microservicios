const TIPOS_TELEFONO = Object.freeze(['Celular', 'Fijo', 'Trabajo', 'Otro']);
const PHONE_REGEX = /^\+?[0-9]{7,15}$/;

/**
 * Entidad de dominio Telefono con campos privados (#).
 */
class Telefono {
  #id;
  #usuarioId;
  #numero;
  #tipo;
  #activo;

  constructor({ id = null, usuarioId, numero, tipo, activo = true }) {
    this.#id = id !== null && id !== undefined ? this.#validateId(id, 'id') : null;
    this.usuarioId = usuarioId;
    this.numero = numero;
    this.tipo = tipo;
    this.activo = activo;
  }

  #validateId(value, field) {
    const parsed = Number(value);
    if (!Number.isInteger(parsed) || parsed <= 0) {
      throw new Error(`El campo '${field}' debe ser un entero positivo`);
    }
    return parsed;
  }

  get id() {
    return this.#id;
  }

  get usuarioId() {
    return this.#usuarioId;
  }

  set usuarioId(value) {
    this.#usuarioId = this.#validateId(value, 'usuario_id');
  }

  get numero() {
    return this.#numero;
  }

  set numero(value) {
    if (typeof value !== 'string') {
      throw new Error('El número telefónico debe ser texto');
    }
    const trimmed = value.trim();
    if (!PHONE_REGEX.test(trimmed)) {
      throw new Error(
        'El número telefónico debe tener entre 7 y 15 dígitos (puede iniciar con +)'
      );
    }
    this.#numero = trimmed;
  }

  get tipo() {
    return this.#tipo;
  }

  set tipo(value) {
    if (!TIPOS_TELEFONO.includes(value)) {
      throw new Error(`El tipo de teléfono debe ser uno de: ${TIPOS_TELEFONO.join(', ')}`);
    }
    this.#tipo = value;
  }

  get activo() {
    return this.#activo;
  }

  set activo(value) {
    if (typeof value !== 'boolean') {
      throw new Error("El campo 'activo' debe ser booleano");
    }
    this.#activo = value;
  }

  static fromRow(row) {
    if (!row) return null;
    return new Telefono({
      id: row.id,
      usuarioId: row.usuario_id,
      numero: row.numero,
      tipo: row.tipo,
      activo: row.activo,
    });
  }

  toJSON() {
    return {
      id: this.#id,
      usuario_id: this.#usuarioId,
      numero: this.#numero,
      tipo: this.#tipo,
      activo: this.#activo,
    };
  }
}

Telefono.TIPOS_VALIDOS = TIPOS_TELEFONO;
Telefono.PHONE_REGEX = PHONE_REGEX;
module.exports = Telefono;
