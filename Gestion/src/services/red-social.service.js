const RedSocial = require('../models/red-social.model');
const RedSocialRepository = require('../repositories/red-social.repository');
const InputDtoAdapter = require('../patterns/persona-dto.adapter');
const {
  RequiredFieldsHandler,
  PositiveIntHandler,
  TextLengthHandler,
  validateWithChain,
} = require('../patterns/validation-chain');
const { NotFoundError, ConflictError } = require('../errors/app-error');

class RedSocialService {
  #redSocialRepo;

  constructor({ redSocialRepo = new RedSocialRepository() } = {}) {
    this.#redSocialRepo = redSocialRepo;
  }

  async listar() {
    const redes = await this.#redSocialRepo.listarTodas();
    return redes.map((r) => r.toJSON());
  }

  async crear(body) {
    const dto = InputDtoAdapter.adaptRedSocialInput(body);
    validateWithChain(
      [new RequiredFieldsHandler(['nombre']), new TextLengthHandler('nombre', 100)],
      dto
    );

    const entidad = new RedSocial({ nombre: dto.nombre });

    try {
      const creada = await this.#redSocialRepo.crear({ nombre: entidad.nombre });
      return creada.toJSON();
    } catch (error) {
      if (error.code === '23505') {
        throw new ConflictError('Ya existe una red social con ese nombre');
      }
      throw error;
    }
  }

  async actualizar(id, body) {
    validateWithChain([new PositiveIntHandler('id')], { id });
    const dto = InputDtoAdapter.adaptRedSocialInput(body);
    validateWithChain(
      [new RequiredFieldsHandler(['nombre']), new TextLengthHandler('nombre', 100)],
      dto
    );

    const entidad = new RedSocial({ id: Number(id), nombre: dto.nombre });

    try {
      const actualizada = await this.#redSocialRepo.actualizar(Number(id), {
        nombre: entidad.nombre,
      });
      if (!actualizada) {
        throw new NotFoundError('Red social no encontrada');
      }
      return actualizada.toJSON();
    } catch (error) {
      if (error.code === '23505') {
        throw new ConflictError('Ya existe otra red social con ese nombre');
      }
      throw error;
    }
  }

  async eliminar(id) {
    validateWithChain([new PositiveIntHandler('id')], { id });

    try {
      const eliminada = await this.#redSocialRepo.eliminar(Number(id));
      if (!eliminada) {
        throw new NotFoundError('Red social no encontrada');
      }
      return {
        mensaje: 'Red social eliminada correctamente',
        red_social: eliminada.toJSON(),
      };
    } catch (error) {
      if (error.code === '23503') {
        throw new ConflictError(
          'No se puede eliminar la red social porque tiene perfiles asociados'
        );
      }
      throw error;
    }
  }
}

module.exports = RedSocialService;
