const DatabasePool = require('../config/database');
const IdentidadProveedor = require('../models/identidad-proveedor.model');

/**
 * Patrón Repository: aísla el acceso SQL a identidad_proveedor, oauth_state y oauth_codigo.
 */
class OAuthRepository {
  #db;

  constructor(db = DatabasePool.getInstance()) {
    this.#db = db;
  }

  async guardarState({ stateHash, proveedor, expiraEn }) {
    await this.#db.query(
      `INSERT INTO authentication.oauth_state (state_hash, proveedor, expira_en)
       VALUES ($1, $2, $3)`,
      [stateHash, proveedor, expiraEn]
    );
  }

  async consumirState({ stateHash, proveedor }) {
    const { rows } = await this.#db.query(
      `UPDATE authentication.oauth_state
       SET usado_en = NOW()
       WHERE state_hash = $1
         AND proveedor = $2
         AND usado_en IS NULL
         AND expira_en > NOW()
       RETURNING state_hash, proveedor, expira_en, usado_en`,
      [stateHash, proveedor]
    );
    return rows[0] || null;
  }

  async buscarIdentidadPorProveedorUid(proveedor, proveedorUid, client = null) {
    const runner = client || this.#db;
    const { rows } = await runner.query(
      `SELECT *
       FROM authentication.identidad_proveedor
       WHERE proveedor = $1 AND proveedor_uid = $2
       LIMIT 1`,
      [proveedor, String(proveedorUid)]
    );
    return IdentidadProveedor.fromRow(rows[0]);
  }

  async buscarIdentidadPorCuentaYProveedor(cuentaId, proveedor, client = null) {
    const runner = client || this.#db;
    const { rows } = await runner.query(
      `SELECT *
       FROM authentication.identidad_proveedor
       WHERE cuenta_id = $1 AND proveedor = $2
       LIMIT 1`,
      [Number(cuentaId), proveedor]
    );
    return IdentidadProveedor.fromRow(rows[0]);
  }

  async vincularIdentidad({ cuentaId, proveedor, proveedorUid, correo }, client = null) {
    const runner = client || this.#db;
    const { rows } = await runner.query(
      `INSERT INTO authentication.identidad_proveedor (cuenta_id, proveedor, proveedor_uid, correo)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [Number(cuentaId), proveedor, String(proveedorUid), correo || null]
    );
    return IdentidadProveedor.fromRow(rows[0]);
  }

  async guardarCodigoOAuth({ codigoHash, cuentaId, expiraEn }) {
    await this.#db.query(
      `INSERT INTO authentication.oauth_codigo (codigo_hash, cuenta_id, expira_en)
       VALUES ($1, $2, $3)`,
      [codigoHash, Number(cuentaId), expiraEn]
    );
  }

  async consumirCodigoOAuth(codigoHash) {
    const { rows } = await this.#db.query(
      `UPDATE authentication.oauth_codigo
       SET usado_en = NOW()
       WHERE codigo_hash = $1
         AND usado_en IS NULL
         AND expira_en > NOW()
       RETURNING codigo_hash, cuenta_id, expira_en, usado_en`,
      [codigoHash]
    );
    return rows[0] || null;
  }
}

module.exports = OAuthRepository;
