const Telefono = require('../models/telefono.model');
const TelefonoRepository = require('../repositories/telefono.repository');
const UsuarioRepository = require('../repositories/usuario.repository');
const InputDtoAdapter = require('../patterns/persona-dto.adapter');
const {
  RequiredFieldsHandler,
  PositiveIntHandler,
  PhoneNumberHandler,
  AllowedValueHandler,
  BooleanHandler,
  validateWithChain,
} = require('../patterns/validation-chain');
const { NotFoundError, ValidationError } = require('../errors/app-error');

class TelefonoService {
  #telefonoRepo;
  #usuarioRepo;

  constructor({
    telefonoRepo = new TelefonoRepository(),
    usuarioRepo = new UsuarioRepository(),
  } = {}) {
    this.#telefonoRepo = telefonoRepo;
    this.#usuarioRepo = usuarioRepo;
  }

  async listar() {
    const telefonos = await this.#telefonoRepo.listarTodosDeActivos();
    return telefonos.map((t) => t.toJSON());
  }

  async listarPorUsuario(usuarioId) {
    validateWithChain([new PositiveIntHandler('usuarioId', 'usuarioId')], { usuarioId });
    const usuario = await this.#usuarioRepo.buscarActivoPorId(Number(usuarioId));
    if (!usuario) {
      throw new NotFoundError('Persona no encontrada');
    }
    const telefonos = await this.#telefonoRepo.listarPorUsuario(usuario.id);
    return telefonos.map((t) => t.toJSON());
  }

  async crear(body) {
    const dto = InputDtoAdapter.adaptTelefonoInput(body, { includeUsuarioId: true });
    validateWithChain(
      [
        new RequiredFieldsHandler(['usuario_id', 'numero', 'tipo']),
        new PositiveIntHandler('usuario_id'),
        new PhoneNumberHandler('numero'),
        new AllowedValueHandler('tipo', Telefono.TIPOS_VALIDOS),
        new BooleanHandler('activo'),
      ],
      dto
    );

    const usuario = await this.#usuarioRepo.buscarActivoPorId(Number(dto.usuario_id));
    if (!usuario) {
      throw new ValidationError('La persona referenciada no existe o está inactiva', [
        { campo: 'usuario_id', mensaje: 'usuario_id no corresponde a una persona activa' },
      ]);
    }

    const entidad = new Telefono({
      usuarioId: Number(dto.usuario_id),
      numero: dto.numero,
      tipo: dto.tipo,
      activo: dto.activo,
    });

    const creado = await this.#telefonoRepo.crear({
      usuarioId: entidad.usuarioId,
      numero: entidad.numero,
      tipo: entidad.tipo,
      activo: entidad.activo,
    });

    return creado.toJSON();
  }

  async actualizar(id, body) {
    validateWithChain([new PositiveIntHandler('id')], { id });
    const existente = await this.#telefonoRepo.buscarPorId(Number(id));
    if (!existente) {
      throw new NotFoundError('Teléfono no encontrado');
    }

    const usuario = await this.#usuarioRepo.buscarActivoPorId(existente.usuarioId);
    if (!usuario) {
      throw new NotFoundError('La persona asociada al teléfono no está activa');
    }

    const dto = InputDtoAdapter.adaptTelefonoInput(body, { includeUsuarioId: false });
    validateWithChain(
      [
        new RequiredFieldsHandler(['numero', 'tipo']),
        new PhoneNumberHandler('numero'),
        new AllowedValueHandler('tipo', Telefono.TIPOS_VALIDOS),
        new BooleanHandler('activo'),
      ],
      dto
    );

    const entidad = new Telefono({
      id: existente.id,
      usuarioId: existente.usuarioId,
      numero: dto.numero,
      tipo: dto.tipo,
      activo: dto.activo,
    });

    const actualizado = await this.#telefonoRepo.actualizar(existente.id, {
      numero: entidad.numero,
      tipo: entidad.tipo,
      activo: entidad.activo,
    });

    return actualizado.toJSON();
  }

  async eliminar(id) {
    validateWithChain([new PositiveIntHandler('id')], { id });
    const eliminado = await this.#telefonoRepo.eliminar(Number(id));
    if (!eliminado) {
      throw new NotFoundError('Teléfono no encontrado');
    }
    return {
      mensaje: 'Teléfono eliminado correctamente',
      telefono: eliminado.toJSON(),
    };
  }
}

module.exports = TelefonoService;
