const DatabasePool = require('../config/database');
const RedSocial = require('../models/red-social.model');

/**
 * Patrón Repository: aísla el acceso SQL a personal_management.red_social.
 */
class RedSocialRepository {
  #db;

  constructor(db = DatabasePool.getInstance()) {
    this.#db = db;
  }

  async listarTodas() {
    const { rows } = await this.#db.query(
      `SELECT id, nombre
       FROM personal_management.red_social
       ORDER BY id ASC`
    );
    return rows.map((row) => RedSocial.fromRow(row));
  }

  async buscarPorId(id) {
    const { rows } = await this.#db.query(
      `SELECT id, nombre
       FROM personal_management.red_social
       WHERE id = $1
       LIMIT 1`,
      [Number(id)]
    );
    return RedSocial.fromRow(rows[0]);
  }

  async crear({ nombre }) {
    const { rows } = await this.#db.query(
      `INSERT INTO personal_management.red_social (nombre)
       VALUES ($1)
       RETURNING id, nombre`,
      [nombre]
    );
    return RedSocial.fromRow(rows[0]);
  }

  async actualizar(id, { nombre }) {
    const { rows } = await this.#db.query(
      `UPDATE personal_management.red_social
       SET nombre = $2
       WHERE id = $1
       RETURNING id, nombre`,
      [Number(id), nombre]
    );
    return RedSocial.fromRow(rows[0]);
  }

  async eliminar(id) {
    const { rows } = await this.#db.query(
      `DELETE FROM personal_management.red_social
       WHERE id = $1
       RETURNING id, nombre`,
      [Number(id)]
    );
    return RedSocial.fromRow(rows[0]);
  }
}

module.exports = RedSocialRepository;
