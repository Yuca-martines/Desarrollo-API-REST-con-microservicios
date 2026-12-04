const TIPOS_VALIDOS = Object.freeze(['codigo', 'enlace']);
const MAX_INTENTOS = 5;

/**
 * Entidad de dominio CodigoVerificacion con campos privados (#) y reglas de vigencia.
 */
class CodigoVerificacion {
  #id;
  #cuentaId;
  #tipo;
  #hash;
  #expiraEn;
  #intentos;
  #usadoEn;
  #anulado;
  #creadoEn;

  constructor({
    id = null,
    cuentaId,
    tipo,
    hash,
    expiraEn,
    intentos = 0,
    usadoEn = null,
    anulado = false,
    creadoEn = null,
  }) {
    this.#id = id !== null && id !== undefined ? Number(id) : null;
    this.cuentaId = cuentaId;
    this.tipo = tipo;
    this.hash = hash;
    this.expiraEn = expiraEn;
    this.intentos = intentos;
    this.#usadoEn = usadoEn ? new Date(usadoEn) : null;
    this.#anulado = Boolean(anulado);
    this.#creadoEn = creadoEn ? new Date(creadoEn) : null;
  }

  get id() {
    return this.#id;
  }

  get cuentaId() {
    return this.#cuentaId;
  }

  set cuentaId(value) {
    const parsed = Number(value);
    if (!Number.isInteger(parsed) || parsed <= 0) {
      throw new Error('cuentaId debe ser un entero positivo');
    }
    this.#cuentaId = parsed;
  }

  get tipo() {
    return this.#tipo;
  }

  set tipo(value) {
    if (!TIPOS_VALIDOS.includes(value)) {
      throw new Error('Tipo de verificación inválido');
    }
    this.#tipo = value;
  }

  get hash() {
    return this.#hash;
  }

  set hash(value) {
    if (typeof value !== 'string' || !value.trim()) {
      throw new Error('El hash de verificación es obligatorio');
    }
    this.#hash = value;
  }

  get expiraEn() {
    return this.#expiraEn;
  }

  set expiraEn(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      throw new Error('Fecha de expiración inválida');
    }
    this.#expiraEn = date;
  }

  get intentos() {
    return this.#intentos;
  }

  set intentos(value) {
    const parsed = Number(value);
    if (!Number.isInteger(parsed) || parsed < 0) {
      throw new Error('intentos debe ser un entero no negativo');
    }
    this.#intentos = parsed;
  }

  get usadoEn() {
    return this.#usadoEn;
  }

  get anulado() {
    return this.#anulado;
  }

  get creadoEn() {
    return this.#creadoEn;
  }

  estaExpirado(now = new Date()) {
    return this.#expiraEn.getTime() <= now.getTime();
  }

  superoIntentos() {
    return this.#intentos >= MAX_INTENTOS;
  }

  esUtilizable(now = new Date()) {
    return (
      !this.#anulado &&
      this.#usadoEn === null &&
      !this.estaExpirado(now) &&
      !this.superoIntentos()
    );
  }

  static fromRow(row) {
    if (!row) return null;
    return new CodigoVerificacion({
      id: row.id,
      cuentaId: row.cuenta_id,
      tipo: row.tipo,
      hash: row.hash,
      expiraEn: row.expira_en,
      intentos: row.intentos,
      usadoEn: row.usado_en,
      anulado: row.anulado,
      creadoEn: row.creado_en,
    });
  }
}

CodigoVerificacion.MAX_INTENTOS = MAX_INTENTOS;
module.exports = CodigoVerificacion;
