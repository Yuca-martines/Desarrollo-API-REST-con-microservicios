const DatabasePool = require('../config/database');
const Telefono = require('../models/telefono.model');

/**
 * Patrón Repository: aísla el acceso SQL a personal_management.telefono.
 */
class TelefonoRepository {
  #db;

  constructor(db = DatabasePool.getInstance()) {
    this.#db = db;
  }

  async listarTodosDeActivos() {
    const { rows } = await this.#db.query(
      `SELECT t.id, t.usuario_id, t.numero, t.tipo, t.activo
       FROM personal_management.telefono t
       INNER JOIN personal_management.usuario u ON u.id = t.usuario_id
       WHERE u.estado = 1
       ORDER BY t.id ASC`
    );
    return rows.map((row) => Telefono.fromRow(row));
  }

  async listarPorUsuario(usuarioId) {
    const { rows } = await this.#db.query(
      `SELECT id, usuario_id, numero, tipo, activo
       FROM personal_management.telefono
       WHERE usuario_id = $1
       ORDER BY id ASC`,
      [Number(usuarioId)]
    );
    return rows.map((row) => Telefono.fromRow(row));
  }

  async buscarPorId(id) {
    const { rows } = await this.#db.query(
      `SELECT id, usuario_id, numero, tipo, activo
       FROM personal_management.telefono
       WHERE id = $1
       LIMIT 1`,
      [Number(id)]
    );
    return Telefono.fromRow(rows[0]);
  }

  async crear({ usuarioId, numero, tipo, activo }) {
    const { rows } = await this.#db.query(
      `INSERT INTO personal_management.telefono (usuario_id, numero, tipo, activo)
       VALUES ($1, $2, $3, $4)
       RETURNING id, usuario_id, numero, tipo, activo`,
      [Number(usuarioId), numero, tipo, Boolean(activo)]
    );
    return Telefono.fromRow(rows[0]);
  }

  async actualizar(id, { numero, tipo, activo }) {
    const { rows } = await this.#db.query(
      `UPDATE personal_management.telefono
       SET numero = $2,
           tipo = $3,
           activo = $4
       WHERE id = $1
       RETURNING id, usuario_id, numero, tipo, activo`,
      [Number(id), numero, tipo, Boolean(activo)]
    );
    return Telefono.fromRow(rows[0]);
  }

  async eliminar(id) {
    const { rows } = await this.#db.query(
      `DELETE FROM personal_management.telefono
       WHERE id = $1
       RETURNING id, usuario_id, numero, tipo, activo`,
      [Number(id)]
    );
    return Telefono.fromRow(rows[0]);
  }
}

module.exports = TelefonoRepository;
