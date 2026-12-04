const Usuario = require('../models/usuario.model');
const UsuarioRepository = require('../repositories/usuario.repository');
const PersonaDetalleFacade = require('../patterns/persona-detalle.facade');
const InputDtoAdapter = require('../patterns/persona-dto.adapter');
const {
  RequiredFieldsHandler,
  PositiveIntHandler,
  TextLengthHandler,
  PastOrTodayDateHandler,
  validateWithChain,
} = require('../patterns/validation-chain');
const { NotFoundError } = require('../errors/app-error');

class UsuarioService {
  #usuarioRepo;
  #detalleFacade;

  constructor({
    usuarioRepo = new UsuarioRepository(),
    detalleFacade = new PersonaDetalleFacade(),
  } = {}) {
    this.#usuarioRepo = usuarioRepo;
    this.#detalleFacade = detalleFacade;
  }

  async listar() {
    const usuarios = await this.#detalleFacade.obtenerPersonasCompletas();
    return {
      total: usuarios.length,
      usuarios,
    };
  }

  async obtenerPorId(id) {
    validateWithChain([new PositiveIntHandler('id')], { id });
    const persona = await this.#detalleFacade.obtenerPersonaCompletaPorId(Number(id));
    if (!persona) {
      throw new NotFoundError('Persona no encontrada');
    }
    return persona;
  }

  async crear(body) {
    const dto = InputDtoAdapter.adaptUsuarioInput(body);
    validateWithChain(
      [
        new RequiredFieldsHandler(['nombre', 'apellido', 'fecha_nacimiento', 'ciudad']),
        new TextLengthHandler('nombre', 100),
        new TextLengthHandler('apellido', 100),
        new PastOrTodayDateHandler('fecha_nacimiento'),
        new TextLengthHandler('ciudad', 100),
      ],
      dto
    );

    const entidad = new Usuario({
      nombre: dto.nombre,
      apellido: dto.apellido,
      fechaNacimiento: dto.fecha_nacimiento,
      ciudad: dto.ciudad,
    });

    const creado = await this.#usuarioRepo.crear({
      nombre: entidad.nombre,
      apellido: entidad.apellido,
      fechaNacimiento: entidad.fechaNacimiento,
      ciudad: entidad.ciudad,
    });

    return creado.toJSON();
  }

  async actualizar(id, body) {
    validateWithChain([new PositiveIntHandler('id')], { id });
    const dto = InputDtoAdapter.adaptUsuarioInput(body);

    validateWithChain(
      [
        new RequiredFieldsHandler(['nombre', 'apellido', 'fecha_nacimiento', 'ciudad']),
        new TextLengthHandler('nombre', 100),
        new TextLengthHandler('apellido', 100),
        new PastOrTodayDateHandler('fecha_nacimiento'),
        new TextLengthHandler('ciudad', 100),
      ],
      dto
    );

    const entidad = new Usuario({
      id: Number(id),
      nombre: dto.nombre,
      apellido: dto.apellido,
      fechaNacimiento: dto.fecha_nacimiento,
      ciudad: dto.ciudad,
    });

    const actualizado = await this.#usuarioRepo.actualizarActivo(Number(id), {
      nombre: entidad.nombre,
      apellido: entidad.apellido,
      fechaNacimiento: entidad.fechaNacimiento,
      ciudad: entidad.ciudad,
    });

    if (!actualizado) {
      throw new NotFoundError('Persona no encontrada');
    }

    return actualizado.toJSON();
  }

  async eliminar(id) {
    validateWithChain([new PositiveIntHandler('id')], { id });
    const eliminado = await this.#usuarioRepo.borradoLogico(Number(id));
    if (!eliminado) {
      throw new NotFoundError('Persona no encontrada');
    }
    return {
      mensaje: 'Persona desactivada correctamente (borrado lógico)',
      usuario: eliminado.toJSON(),
    };
  }
}

module.exports = UsuarioService;
