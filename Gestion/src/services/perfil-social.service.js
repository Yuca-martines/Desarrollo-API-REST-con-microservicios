const PerfilSocial = require('../models/perfil-social.model');
const PerfilSocialRepository = require('../repositories/perfil-social.repository');
const UsuarioRepository = require('../repositories/usuario.repository');
const RedSocialRepository = require('../repositories/red-social.repository');
const InputDtoAdapter = require('../patterns/persona-dto.adapter');
const {
  RequiredFieldsHandler,
  PositiveIntHandler,
  HttpUrlHandler,
  validateWithChain,
} = require('../patterns/validation-chain');
const { NotFoundError, ConflictError, ValidationError } = require('../errors/app-error');

class PerfilSocialService {
  #perfilRepo;
  #usuarioRepo;
  #redSocialRepo;

  constructor({
    perfilRepo = new PerfilSocialRepository(),
    usuarioRepo = new UsuarioRepository(),
    redSocialRepo = new RedSocialRepository(),
  } = {}) {
    this.#perfilRepo = perfilRepo;
    this.#usuarioRepo = usuarioRepo;
    this.#redSocialRepo = redSocialRepo;
  }

  async listar() {
    const perfiles = await this.#perfilRepo.listarTodosDeActivos();
    return perfiles.map((p) => p.toJSON());
  }

  async listarPorUsuario(usuarioId) {
    validateWithChain([new PositiveIntHandler('usuarioId', 'usuarioId')], { usuarioId });
    const usuario = await this.#usuarioRepo.buscarActivoPorId(Number(usuarioId));
    if (!usuario) {
      throw new NotFoundError('Persona no encontrada');
    }
    const perfiles = await this.#perfilRepo.listarPorUsuario(usuario.id);
    return perfiles.map((p) => p.toJSON());
  }

  async crear(body) {
    const dto = InputDtoAdapter.adaptPerfilSocialInput(body, { includeIds: true });
    validateWithChain(
      [
        new RequiredFieldsHandler(['usuario_id', 'red_social_id', 'url_perfil']),
        new PositiveIntHandler('usuario_id'),
        new PositiveIntHandler('red_social_id'),
        new HttpUrlHandler('url_perfil', 255),
      ],
      dto
    );

    const usuarioId = Number(dto.usuario_id);
    const redSocialId = Number(dto.red_social_id);

    const [usuario, redSocial] = await Promise.all([
      this.#usuarioRepo.buscarActivoPorId(usuarioId),
      this.#redSocialRepo.buscarPorId(redSocialId),
    ]);

    if (!usuario) {
      throw new ValidationError('La persona referenciada no existe o está inactiva', [
        { campo: 'usuario_id', mensaje: 'usuario_id no corresponde a una persona activa' },
      ]);
    }
    if (!redSocial) {
      throw new ValidationError('La red social referenciada no existe', [
        { campo: 'red_social_id', mensaje: 'red_social_id no existe' },
      ]);
    }

    const entidad = new PerfilSocial({
      usuarioId,
      redSocialId,
      urlPerfil: dto.url_perfil,
    });

    try {
      const creado = await this.#perfilRepo.crear({
        usuarioId: entidad.usuarioId,
        redSocialId: entidad.redSocialId,
        urlPerfil: entidad.urlPerfil,
      });
      return creado.toJSON();
    } catch (error) {
      if (error.code === '23505') {
        throw new ConflictError(
          'La persona ya tiene un perfil registrado en esta red social'
        );
      }
      throw error;
    }
  }

  async actualizar(redSocialId, usuarioId, body) {
    validateWithChain(
      [
        new PositiveIntHandler('redSocialId', 'redSocialId'),
        new PositiveIntHandler('usuarioId', 'usuarioId'),
      ],
      { redSocialId, usuarioId }
    );

    const dto = InputDtoAdapter.adaptPerfilSocialInput(body, { includeIds: false });
    validateWithChain(
      [
        new RequiredFieldsHandler(['url_perfil']),
        new HttpUrlHandler('url_perfil', 255),
      ],
      dto
    );

    const usuario = await this.#usuarioRepo.buscarActivoPorId(Number(usuarioId));
    if (!usuario) {
      throw new NotFoundError('Persona no encontrada');
    }

    const entidad = new PerfilSocial({
      redSocialId: Number(redSocialId),
      usuarioId: Number(usuarioId),
      urlPerfil: dto.url_perfil,
    });

    const actualizado = await this.#perfilRepo.actualizar(
      entidad.redSocialId,
      entidad.usuarioId,
      { urlPerfil: entidad.urlPerfil }
    );

    if (!actualizado) {
      throw new NotFoundError('Perfil social no encontrado');
    }

    return actualizado.toJSON();
  }

  async eliminar(redSocialId, usuarioId) {
    validateWithChain(
      [
        new PositiveIntHandler('redSocialId', 'redSocialId'),
        new PositiveIntHandler('usuarioId', 'usuarioId'),
      ],
      { redSocialId, usuarioId }
    );

    const eliminado = await this.#perfilRepo.eliminar(
      Number(redSocialId),
      Number(usuarioId)
    );
    if (!eliminado) {
      throw new NotFoundError('Perfil social no encontrado');
    }

    return {
      mensaje: 'Perfil social eliminado correctamente',
      perfil_social: eliminado.toJSON(),
    };
  }
}

module.exports = PerfilSocialService;
