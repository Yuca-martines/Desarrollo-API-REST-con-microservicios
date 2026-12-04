const DatabasePool = require('../config/database');
const Usuario = require('../models/usuario.model');

const USUARIO_SELECT = `
  id,
  nombre,
  apellido,
  TO_CHAR(fecha_nacimiento, 'YYYY-MM-DD') AS fecha_nacimiento,
  ciudad,
  estado,
  creado_en,
  actualizado_en
`;

/**
 * Patrón Repository: aísla el acceso SQL a personal_management.usuario.
 */
class UsuarioRepository {
  #db;

  constructor(db = DatabasePool.getInstance()) {
    this.#db = db;
  }

  async listarActivos() {
    const { rows } = await this.#db.query(
      `SELECT ${USUARIO_SELECT}
       FROM personal_management.usuario
       WHERE estado = 1
       ORDER BY id ASC`
    );
    return rows.map((row) => Usuario.fromRow(row));
  }

  async buscarActivoPorId(id) {
    const { rows } = await this.#db.query(
      `SELECT ${USUARIO_SELECT}
       FROM personal_management.usuario
       WHERE id = $1 AND estado = 1
       LIMIT 1`,
      [Number(id)]
    );
    return Usuario.fromRow(rows[0]);
  }

  async crear({ nombre, apellido, fechaNacimiento, ciudad }) {
    const { rows } = await this.#db.query(
      `INSERT INTO personal_management.usuario (nombre, apellido, fecha_nacimiento, ciudad, estado)
       VALUES ($1, $2, $3::date, $4, 1)
       RETURNING ${USUARIO_SELECT}`,
      [nombre, apellido, fechaNacimiento, ciudad]
    );
    return Usuario.fromRow(rows[0]);
  }

  async actualizarActivo(id, { nombre, apellido, fechaNacimiento, ciudad }) {
    const { rows } = await this.#db.query(
      `UPDATE personal_management.usuario
       SET nombre = $2,
           apellido = $3,
           fecha_nacimiento = $4::date,
           ciudad = $5,
           actualizado_en = NOW()
       WHERE id = $1 AND estado = 1
       RETURNING ${USUARIO_SELECT}`,
      [Number(id), nombre, apellido, fechaNacimiento, ciudad]
    );
    return Usuario.fromRow(rows[0]);
  }

  async borradoLogico(id) {
    const { rows } = await this.#db.query(
      `UPDATE personal_management.usuario
       SET estado = 0,
           actualizado_en = NOW()
       WHERE id = $1 AND estado = 1
       RETURNING ${USUARIO_SELECT}`,
      [Number(id)]
    );
    return Usuario.fromRow(rows[0]);
  }
}

module.exports = UsuarioRepository;
