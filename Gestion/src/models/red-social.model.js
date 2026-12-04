/**
 * Entidad de dominio RedSocial con campos privados (#).
 */
class RedSocial {
  #id;
  #nombre;

  constructor({ id = null, nombre }) {
    if (id !== null && id !== undefined) {
      const parsed = Number(id);
      if (!Number.isInteger(parsed) || parsed <= 0) {
        throw new Error("El campo 'id' debe ser un entero positivo");
      }
      this.#id = parsed;
    } else {
      this.#id = null;
    }
    this.nombre = nombre;
  }

  get id() {
    return this.#id;
  }

  get nombre() {
    return this.#nombre;
  }

  set nombre(value) {
    if (typeof value !== 'string') {
      throw new Error("El campo 'nombre' debe ser texto");
    }
    const trimmed = value.trim();
    if (!trimmed || trimmed.length > 100) {
      throw new Error('El nombre de la red social es obligatorio y máximo de 100 caracteres');
    }
    this.#nombre = trimmed;
  }

  static fromRow(row) {
    if (!row) return null;
    return new RedSocial({
      id: row.id,
      nombre: row.nombre,
    });
  }

  toJSON() {
    return {
      id: this.#id,
      nombre: this.#nombre,
    };
  }
}

module.exports = RedSocial;
