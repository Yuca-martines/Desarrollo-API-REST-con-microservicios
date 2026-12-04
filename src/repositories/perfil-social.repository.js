const DatabasePool = require('../config/database');
const PerfilSocial = require('../models/perfil-social.model');

/**
 * Patrón Repository: aísla el acceso SQL a personal_management.perfil_social.
 */
class PerfilSocialRepository {
  #db;

  constructor(db = DatabasePool.getInstance()) {
    this.#db = db;
  }

  async listarTodosDeActivos() {
    const { rows } = await this.#db.query(
      `SELECT p.red_social_id, p.usuario_id, p.url_perfil, r.nombre AS red_social_nombre
       FROM personal_management.perfil_social p
       INNER JOIN personal_management.usuario u ON u.id = p.usuario_id
       INNER JOIN personal_management.red_social r ON r.id = p.red_social_id
       WHERE u.estado = 1
       ORDER BY p.usuario_id ASC, p.red_social_id ASC`
    );
    return rows.map((row) => PerfilSocial.fromRow(row));
  }

  async listarPorUsuario(usuarioId) {
    const { rows } = await this.#db.query(
      `SELECT p.red_social_id, p.usuario_id, p.url_perfil, r.nombre AS red_social_nombre
       FROM personal_management.perfil_social p
       INNER JOIN personal_management.red_social r ON r.id = p.red_social_id
       WHERE p.usuario_id = $1
       ORDER BY p.red_social_id ASC`,
      [Number(usuarioId)]
    );
    return rows.map((row) => PerfilSocial.fromRow(row));
  }

  async buscarPorClave(redSocialId, usuarioId) {
    const { rows } = await this.#db.query(
      `SELECT p.red_social_id, p.usuario_id, p.url_perfil, r.nombre AS red_social_nombre
       FROM personal_management.perfil_social p
       INNER JOIN personal_management.red_social r ON r.id = p.red_social_id
       WHERE p.red_social_id = $1 AND p.usuario_id = $2
       LIMIT 1`,
      [Number(redSocialId), Number(usuarioId)]
    );
    return PerfilSocial.fromRow(rows[0]);
  }

  async crear({ redSocialId, usuarioId, urlPerfil }) {
    await this.#db.query(
      `INSERT INTO personal_management.perfil_social (red_social_id, usuario_id, url_perfil)
       VALUES ($1, $2, $3)`,
      [Number(redSocialId), Number(usuarioId), urlPerfil]
    );
    return this.buscarPorClave(redSocialId, usuarioId);
  }

  async actualizar(redSocialId, usuarioId, { urlPerfil }) {
    const { rows } = await this.#db.query(
      `UPDATE personal_management.perfil_social
       SET url_perfil = $3
       WHERE red_social_id = $1 AND usuario_id = $2
       RETURNING red_social_id, usuario_id, url_perfil`,
      [Number(redSocialId), Number(usuarioId), urlPerfil]
    );
    if (!rows[0]) return null;
    return this.buscarPorClave(redSocialId, usuarioId);
  }

  async eliminar(redSocialId, usuarioId) {
    const { rows } = await this.#db.query(
      `DELETE FROM personal_management.perfil_social
       WHERE red_social_id = $1 AND usuario_id = $2
       RETURNING red_social_id, usuario_id, url_perfil`,
      [Number(redSocialId), Number(usuarioId)]
    );
    return PerfilSocial.fromRow(rows[0]);
  }
}

module.exports = PerfilSocialRepository;
