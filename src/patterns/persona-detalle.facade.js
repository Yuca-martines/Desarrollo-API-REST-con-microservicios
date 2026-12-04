const UsuarioRepository = require('../repositories/usuario.repository');
const TelefonoRepository = require('../repositories/telefono.repository');
const PerfilSocialRepository = require('../repositories/perfil-social.repository');

/**
 * Patrón Facade: coordina los repositorios de personas, teléfonos y perfiles sociales
 * para entregar una vista consolidada sin consultas N+1.
 */
class PersonaDetalleFacade {
  #usuarioRepo;
  #telefonoRepo;
  #perfilRepo;

  constructor({
    usuarioRepo = new UsuarioRepository(),
    telefonoRepo = new TelefonoRepository(),
    perfilRepo = new PerfilSocialRepository(),
  } = {}) {
    this.#usuarioRepo = usuarioRepo;
    this.#telefonoRepo = telefonoRepo;
    this.#perfilRepo = perfilRepo;
  }

  async obtenerPersonasCompletas() {
    const [usuarios, telefonos, perfiles] = await Promise.all([
      this.#usuarioRepo.listarActivos(),
      this.#telefonoRepo.listarTodosDeActivos(),
      this.#perfilRepo.listarTodosDeActivos(),
    ]);

    const telefonosPorUsuario = new Map();
    for (const tel of telefonos) {
      const list = telefonosPorUsuario.get(tel.usuarioId) || [];
      list.push(tel.toJSON());
      telefonosPorUsuario.set(tel.usuarioId, list);
    }

    const perfilesPorUsuario = new Map();
    for (const perfil of perfiles) {
      const list = perfilesPorUsuario.get(perfil.usuarioId) || [];
      list.push(perfil.toJSON());
      perfilesPorUsuario.set(perfil.usuarioId, list);
    }

    return usuarios.map((usuario) => ({
      ...usuario.toJSON(),
      telefonos: telefonosPorUsuario.get(usuario.id) || [],
      perfiles_sociales: perfilesPorUsuario.get(usuario.id) || [],
    }));
  }

  async obtenerPersonaCompletaPorId(id) {
    const usuario = await this.#usuarioRepo.buscarActivoPorId(id);
    if (!usuario) {
      return null;
    }

    const [telefonos, perfiles] = await Promise.all([
      this.#telefonoRepo.listarPorUsuario(usuario.id),
      this.#perfilRepo.listarPorUsuario(usuario.id),
    ]);

    return {
      ...usuario.toJSON(),
      telefonos: telefonos.map((t) => t.toJSON()),
      perfiles_sociales: perfiles.map((p) => p.toJSON()),
    };
  }
}

module.exports = PersonaDetalleFacade;
