const DatabasePool = require('../config/database');
const CodigoVerificacion = require('../models/codigo-verificacion.model');

/**
 * Patrón Repository: aísla el acceso SQL a authentication.codigo_verificacion.
 */
class VerificacionRepository {
  #db;

  constructor(db = DatabasePool.getInstance()) {
    this.#db = db;
  }

  async anularPendientes(cuentaId, client = null) {
    const runner = client || this.#db;
    await runner.query(
      `UPDATE authentication.codigo_verificacion
       SET anulado = true
       WHERE cuenta_id = $1 AND usado_en IS NULL AND anulado = false`,
      [Number(cuentaId)]
    );
  }

  async crear({ cuentaId, tipo, hash, expiraEn }, client = null) {
    const runner = client || this.#db;
    const { rows } = await runner.query(
      `INSERT INTO authentication.codigo_verificacion (cuenta_id, tipo, hash, expira_en)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [Number(cuentaId), tipo, hash, expiraEn]
    );
    return CodigoVerificacion.fromRow(rows[0]);
  }

  async buscarUltimoActivo(cuentaId, tipo = 'codigo', client = null) {
    const runner = client || this.#db;
    const { rows } = await runner.query(
      `SELECT *
       FROM authentication.codigo_verificacion
       WHERE cuenta_id = $1
         AND tipo = $2
         AND anulado = false
         AND usado_en IS NULL
       ORDER BY creado_en DESC
       LIMIT 1`,
      [Number(cuentaId), tipo]
    );
    return CodigoVerificacion.fromRow(rows[0]);
  }

  async buscarPorHash(hash, tipo = 'enlace', client = null) {
    const runner = client || this.#db;
    const { rows } = await runner.query(
      `SELECT *
       FROM authentication.codigo_verificacion
       WHERE hash = $1 AND tipo = $2
       LIMIT 1`,
      [hash, tipo]
    );
    return CodigoVerificacion.fromRow(rows[0]);
  }

  async registrarIntentoFallido(id, client = null) {
    const runner = client || this.#db;
    const { rows } = await runner.query(
      `UPDATE authentication.codigo_verificacion
       SET intentos = intentos + 1,
           anulado = CASE WHEN intentos + 1 >= $2 THEN true ELSE anulado END
       WHERE id = $1
       RETURNING *`,
      [Number(id), CodigoVerificacion.MAX_INTENTOS]
    );
    return CodigoVerificacion.fromRow(rows[0]);
  }

  async marcarComoUsado(id, client = null) {
    const runner = client || this.#db;
    const { rows } = await runner.query(
      `UPDATE authentication.codigo_verificacion
       SET usado_en = NOW()
       WHERE id = $1
         AND usado_en IS NULL
         AND anulado = false
         AND expira_en > NOW()
       RETURNING *`,
      [Number(id)]
    );
    return CodigoVerificacion.fromRow(rows[0]);
  }
}

module.exports = VerificacionRepository;
