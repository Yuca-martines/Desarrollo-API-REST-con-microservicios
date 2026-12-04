const TelefonoService = require('../services/telefono.service');

const telefonoService = new TelefonoService();

class TelefonoController {
  async listar(req, res, next) {
    try {
      const telefonos = await telefonoService.listar();
      return res.status(200).json({ total: telefonos.length, telefonos });
    } catch (error) {
      return next(error);
    }
  }

  async listarPorUsuario(req, res, next) {
    try {
      const telefonos = await telefonoService.listarPorUsuario(req.params.usuarioId);
      return res.status(200).json({ total: telefonos.length, telefonos });
    } catch (error) {
      return next(error);
    }
  }

  async crear(req, res, next) {
    try {
      const telefono = await telefonoService.crear(req.body || {});
      return res.status(201).json({ telefono });
    } catch (error) {
      return next(error);
    }
  }

  async actualizar(req, res, next) {
    try {
      const telefono = await telefonoService.actualizar(req.params.id, req.body || {});
      return res.status(200).json({ telefono });
    } catch (error) {
      return next(error);
    }
  }

  async eliminar(req, res, next) {
    try {
      const resultado = await telefonoService.eliminar(req.params.id);
      return res.status(200).json(resultado);
    } catch (error) {
      return next(error);
    }
  }
}

module.exports = new TelefonoController();
