const DATE_ISO_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

function parseStrictDate(value) {
  let iso;
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) {
      throw new Error('La fecha de nacimiento no es válida');
    }
    iso = value.toISOString().slice(0, 10);
  } else if (typeof value === 'string') {
    const trimmed = value.trim();
    const match = DATE_ISO_REGEX.exec(trimmed);
    if (!match) {
      throw new Error('La fecha de nacimiento debe tener formato YYYY-MM-DD');
    }
    iso = trimmed;
  } else {
    throw new Error('La fecha de nacimiento debe tener formato YYYY-MM-DD');
  }

  const [, yStr, mStr, dStr] = DATE_ISO_REGEX.exec(iso);
  const year = Number(yStr);
  const month = Number(mStr);
  const day = Number(dStr);

  const utcDate = new Date(Date.UTC(year, month - 1, day));
  if (
    utcDate.getUTCFullYear() !== year ||
    utcDate.getUTCMonth() !== month - 1 ||
    utcDate.getUTCDate() !== day
  ) {
    throw new Error('La fecha de nacimiento no corresponde a una fecha real');
  }

  const now = new Date();
  const todayIso = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  )
    .toISOString()
    .slice(0, 10);

  if (iso > todayIso) {
    throw new Error('La fecha de nacimiento no puede ser futura');
  }

  return iso;
}

/**
 * Entidad de dominio Usuario (persona registrada) con campos privados (#).
 */
class Usuario {
  #id;
  #nombre;
  #apellido;
  #fechaNacimiento;
  #ciudad;
  #estado;
  #creadoEn;
  #actualizadoEn;

  constructor({
    id = null,
    nombre,
    apellido,
    fechaNacimiento,
    ciudad,
    estado = 1,
    creadoEn = null,
    actualizadoEn = null,
  }) {
    this.#id = id !== null && id !== undefined ? this.#validatePositiveInt(id, 'id') : null;
    this.nombre = nombre;
    this.apellido = apellido;
    this.fechaNacimiento = fechaNacimiento;
    this.ciudad = ciudad;
    this.#estado = estado === 0 ? 0 : 1;
    this.#creadoEn = creadoEn ? new Date(creadoEn) : null;
    this.#actualizadoEn = actualizadoEn ? new Date(actualizadoEn) : null;
  }

  #validatePositiveInt(value, field) {
    const parsed = Number(value);
    if (!Number.isInteger(parsed) || parsed <= 0) {
      throw new Error(`El campo '${field}' debe ser un entero positivo`);
    }
    return parsed;
  }

  #validateText(value, field, maxLen = 100) {
    if (typeof value !== 'string') {
      throw new Error(`El campo '${field}' debe ser texto`);
    }
    const trimmed = value.trim();
    if (!trimmed || trimmed.length > maxLen) {
      throw new Error(`El campo '${field}' es obligatorio y máximo de ${maxLen} caracteres`);
    }
    return trimmed;
  }

  get id() {
    return this.#id;
  }

  get nombre() {
    return this.#nombre;
  }

  set nombre(value) {
    this.#nombre = this.#validateText(value, 'nombre', 100);
  }

  get apellido() {
    return this.#apellido;
  }

  set apellido(value) {
    this.#apellido = this.#validateText(value, 'apellido', 100);
  }

  get fechaNacimiento() {
    return this.#fechaNacimiento;
  }

  set fechaNacimiento(value) {
    this.#fechaNacimiento = parseStrictDate(value);
  }

  get ciudad() {
    return this.#ciudad;
  }

  set ciudad(value) {
    this.#ciudad = this.#validateText(value, 'ciudad', 100);
  }

  get estado() {
    return this.#estado;
  }

  get creadoEn() {
    return this.#creadoEn;
  }

  get actualizadoEn() {
    return this.#actualizadoEn;
  }

  calcularEdad() {
    const [year, month, day] = this.#fechaNacimiento.split('-').map(Number);
    const now = new Date();
    const currentYear = now.getUTCFullYear();
    const currentMonth = now.getUTCMonth() + 1;
    const currentDay = now.getUTCDate();

    let edad = currentYear - year;
    if (currentMonth < month || (currentMonth === month && currentDay < day)) {
      edad -= 1;
    }
    return Math.max(0, edad);
  }

  static fromRow(row) {
    if (!row) return null;
    return new Usuario({
      id: row.id,
      nombre: row.nombre,
      apellido: row.apellido,
      fechaNacimiento: row.fecha_nacimiento,
      ciudad: row.ciudad,
      estado: row.estado,
      creadoEn: row.creado_en,
      actualizadoEn: row.actualizado_en,
    });
  }

  toJSON() {
    return {
      id: this.#id,
      nombre: this.#nombre,
      apellido: this.#apellido,
      nombre_completo: `${this.#nombre} ${this.#apellido}`,
      fecha_nacimiento: this.#fechaNacimiento,
      edad: this.calcularEdad(),
      ciudad: this.#ciudad,
      estado: this.#estado,
      creado_en: this.#creadoEn,
      actualizado_en: this.#actualizadoEn,
    };
  }
}

Usuario.parseStrictDate = parseStrictDate;
module.exports = Usuario;
