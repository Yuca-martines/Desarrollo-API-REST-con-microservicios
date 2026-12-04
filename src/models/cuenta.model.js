const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Entidad de dominio Cuenta con encapsulamiento mediante campos privados (#).
 */
class Cuenta {
  #id;
  #correo;
  #nombre;
  #passwordHash;
  #passwordSal;
  #verificada;
  #creadaEn;
  #actualizadaEn;

  constructor({
    id = null,
    correo,
    nombre,
    passwordHash = null,
    passwordSal = null,
    verificada = false,
    creadaEn = null,
    actualizadaEn = null,
  }) {
    if (id !== null && id !== undefined) {
      this.id = id;
    } else {
      this.#id = null;
    }
    this.correo = correo;
    this.nombre = nombre;
    this.passwordHash = passwordHash;
    this.passwordSal = passwordSal;
    this.verificada = verificada;
    this.#creadaEn = creadaEn ? new Date(creadaEn) : null;
    this.#actualizadaEn = actualizadaEn ? new Date(actualizadaEn) : null;
  }

  get id() {
    return this.#id;
  }

  set id(value) {
    const parsed = Number(value);
    if (!Number.isInteger(parsed) || parsed <= 0) {
      throw new Error('El identificador de cuenta debe ser un entero positivo');
    }
    this.#id = parsed;
  }

  get correo() {
    return this.#correo;
  }

  set correo(value) {
    if (typeof value !== 'string') {
      throw new Error('El correo debe ser una cadena de texto');
    }
    const normalized = value.trim().toLowerCase();
    if (!normalized || normalized.length > 255 || !EMAIL_REGEX.test(normalized)) {
      throw new Error('El formato del correo electrónico no es válido');
    }
    this.#correo = normalized;
  }

  get nombre() {
    return this.#nombre;
  }

  set nombre(value) {
    if (typeof value !== 'string') {
      throw new Error('El nombre debe ser una cadena de texto');
    }
    const trimmed = value.trim();
    if (!trimmed || trimmed.length > 100) {
      throw new Error('El nombre es obligatorio y no puede superar 100 caracteres');
    }
    this.#nombre = trimmed;
  }

  get passwordHash() {
    return this.#passwordHash;
  }

  set passwordHash(value) {
    if (value !== null && value !== undefined && typeof value !== 'string') {
      throw new Error('passwordHash inválido');
    }
    this.#passwordHash = value ?? null;
  }

  get passwordSal() {
    return this.#passwordSal;
  }

  set passwordSal(value) {
    if (value !== null && value !== undefined && typeof value !== 'string') {
      throw new Error('passwordSal inválido');
    }
    this.#passwordSal = value ?? null;
  }

  get verificada() {
    return this.#verificada;
  }

  set verificada(value) {
    this.#verificada = Boolean(value);
  }

  get creadaEn() {
    return this.#creadaEn;
  }

  get actualizadaEn() {
    return this.#actualizadaEn;
  }

  static fromRow(row) {
    if (!row) return null;
    return new Cuenta({
      id: row.id,
      correo: row.correo,
      nombre: row.nombre,
      passwordHash: row.password_hash,
      passwordSal: row.password_sal,
      verificada: row.verificada,
      creadaEn: row.creada_en,
      actualizadaEn: row.actualizada_en,
    });
  }

  /**
   * Serialización pública segura: nunca incluye hashes ni sales.
   */
  toJSON() {
    return {
      id: this.#id,
      correo: this.#correo,
      nombre: this.#nombre,
      verificada: this.#verificada,
      creadaEn: this.#creadaEn,
      actualizadaEn: this.#actualizadaEn,
    };
  }
}

module.exports = Cuenta;
