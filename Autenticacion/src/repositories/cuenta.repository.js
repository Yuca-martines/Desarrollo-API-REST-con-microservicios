const DatabasePool = require('../config/database');
const Cuenta = require('../models/cuenta.model');

/**
 * Patrón Repository: aísla el acceso SQL parametrizado a authentication.cuenta.
 */
class CuentaRepository {
  #db;

  constructor(db = DatabasePool.getInstance()) {
    this.#db = db;
  }

  async buscarPorCorreo(correo, client = null) {
    const runner = client || this.#db;
    const normalized = String(correo).trim().toLowerCase();
    const { rows } = await runner.query(
      `SELECT id, correo, nombre, password_hash, password_sal, verificada, creada_en, actualizada_en
       FROM authentication.cuenta
       WHERE correo = $1
       LIMIT 1`,
      [normalized]
    );
    return Cuenta.fromRow(rows[0]);
  }

  async buscarPorId(id, client = null) {
    const runner = client || this.#db;
    const { rows } = await runner.query(
      `SELECT id, correo, nombre, password_hash, password_sal, verificada, creada_en, actualizada_en
       FROM authentication.cuenta
       WHERE id = $1
       LIMIT 1`,
      [Number(id)]
    );
    return Cuenta.fromRow(rows[0]);
  }

  async crear({ correo, nombre, passwordHash = null, passwordSal = null, verificada = false }, client = null) {
    const runner = client || this.#db;
    const normalized = String(correo).trim().toLowerCase();
    const { rows } = await runner.query(
      `INSERT INTO authentication.cuenta (correo, nombre, password_hash, password_sal, verificada)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, correo, nombre, password_hash, password_sal, verificada, creada_en, actualizada_en`,
      [normalized, nombre.trim(), passwordHash, passwordSal, Boolean(verificada)]
    );
    return Cuenta.fromRow(rows[0]);
  }

  async marcarVerificada(id, client = null) {
    const runner = client || this.#db;
    const { rows } = await runner.query(
      `UPDATE authentication.cuenta
       SET verificada = true, actualizada_en = NOW()
       WHERE id = $1
       RETURNING id, correo, nombre, password_hash, password_sal, verificada, creada_en, actualizada_en`,
      [Number(id)]
    );
    return Cuenta.fromRow(rows[0]);
  }

  /**
   * Al vincular OAuth sobre una cuenta previamente no verificada,
   * se marca verificada y se anula su contraseña para evitar apropiación de cuenta.
   */
  async verificarYAnularPassword(id, client = null) {
    const runner = client || this.#db;
    const { rows } = await runner.query(
      `UPDATE authentication.cuenta
       SET verificada = true,
           password_hash = NULL,
           password_sal = NULL,
           actualizada_en = NOW()
       WHERE id = $1
       RETURNING id, correo, nombre, password_hash, password_sal, verificada, creada_en, actualizada_en`,
      [Number(id)]
    );
    return Cuenta.fromRow(rows[0]);
  }
}

module.exports = CuentaRepository;
