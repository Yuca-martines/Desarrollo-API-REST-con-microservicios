/**
 * Entidad de dominio PersonaReporte con campos privados (#) para la generación del PDF.
 */
class PersonaReporte {
  #id;
  #nombreCompleto;
  #fechaNacimiento;
  #edad;
  #ciudad;
  #telefonos;
  #perfilesSociales;

  constructor({
    id,
    nombreCompleto,
    fechaNacimiento,
    edad,
    ciudad,
    telefonos = [],
    perfilesSociales = [],
  }) {
    this.#id = Number(id);
    this.nombreCompleto = nombreCompleto;
    this.fechaNacimiento = fechaNacimiento;
    this.edad = edad;
    this.ciudad = ciudad;
    this.telefonos = telefonos;
    this.perfilesSociales = perfilesSociales;
  }

  get id() {
    return this.#id;
  }

  get nombreCompleto() {
    return this.#nombreCompleto;
  }

  set nombreCompleto(value) {
    const trimmed = String(value || '').trim();
    if (!trimmed) {
      throw new Error('nombreCompleto es obligatorio para el reporte');
    }
    this.#nombreCompleto = trimmed;
  }

  get fechaNacimiento() {
    return this.#fechaNacimiento;
  }

  set fechaNacimiento(value) {
    this.#fechaNacimiento = String(value || '').slice(0, 10) || 'No registrada';
  }

  get edad() {
    return this.#edad;
  }

  set edad(value) {
    const parsed = Number(value);
    this.#edad = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  }

  get ciudad() {
    return this.#ciudad;
  }

  set ciudad(value) {
    this.#ciudad = String(value || '').trim() || 'No registrada';
  }

  get telefonos() {
    return [...this.#telefonos];
  }

  set telefonos(list) {
    this.#telefonos = Array.isArray(list)
      ? list.map((t) => ({
          numero: String(t.numero || '').trim(),
          tipo: String(t.tipo || 'Otro').trim(),
          activo: Boolean(t.activo),
        }))
      : [];
  }

  get perfilesSociales() {
    return [...this.#perfilesSociales];
  }

  set perfilesSociales(list) {
    this.#perfilesSociales = Array.isArray(list)
      ? list.map((p) => ({
          redSocial: String(p.redSocial || 'Red social').trim(),
          urlPerfil: String(p.urlPerfil || '').trim(),
        }))
      : [];
  }
}

module.exports = PersonaReporte;
