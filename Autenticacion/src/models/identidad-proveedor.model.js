const PROVEEDORES_VALIDOS = Object.freeze(['google', 'facebook']);

/**
 * Entidad de dominio IdentidadProveedor con campos privados (#).
 */
class IdentidadProveedor {
  #id;
  #cuentaId;
  #proveedor;
  #proveedorUid;
  #correo;
  #creadaEn;

  constructor({
    id = null,
    cuentaId,
    proveedor,
    proveedorUid,
    correo = null,
    creadaEn = null,
  }) {
    this.#id = id !== null && id !== undefined ? Number(id) : null;
    this.cuentaId = cuentaId;
    this.proveedor = proveedor;
    this.proveedorUid = proveedorUid;
    this.correo = correo;
    this.#creadaEn = creadaEn ? new Date(creadaEn) : null;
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

  get proveedor() {
    return this.#proveedor;
  }

  set proveedor(value) {
    if (!PROVEEDORES_VALIDOS.includes(value)) {
      throw new Error('Proveedor OAuth no soportado');
    }
    this.#proveedor = value;
  }

  get proveedorUid() {
    return this.#proveedorUid;
  }

  set proveedorUid(value) {
    if (typeof value !== 'string' || !value.trim()) {
      throw new Error('proveedorUid es obligatorio');
    }
    this.#proveedorUid = value.trim();
  }

  get correo() {
    return this.#correo;
  }

  set correo(value) {
    if (value === null || value === undefined || value === '') {
      this.#correo = null;
      return;
    }
    this.#correo = String(value).trim().toLowerCase();
  }

  get creadaEn() {
    return this.#creadaEn;
  }

  static fromRow(row) {
    if (!row) return null;
    return new IdentidadProveedor({
      id: row.id,
      cuentaId: row.cuenta_id,
      proveedor: row.proveedor,
      proveedorUid: row.proveedor_uid,
      correo: row.correo,
      creadaEn: row.creada_en,
    });
  }
}

module.exports = IdentidadProveedor;
