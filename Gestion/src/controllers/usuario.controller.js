const UsuarioService = require('../services/usuario.service');

const usuarioService = new UsuarioService();

class UsuarioController {
  async listar(req, res, next) {
    try {
      const resultado = await usuarioService.listar();
      return res.status(200).json(resultado);
    } catch (error) {
      return next(error);
    }
  }

  async obtenerPorId(req, res, next) {
    try {
      const usuario = await usuarioService.obtenerPorId(req.params.id);
      return res.status(200).json({ usuario });
    } catch (error) {
      return next(error);
    }
  }

  async crear(req, res, next) {
    try {
      const usuario = await usuarioService.crear(req.body || {});
      return res.status(201).json({ usuario });
    } catch (error) {
      return next(error);
    }
  }

  async actualizar(req, res, next) {
    try {
      const usuario = await usuarioService.actualizar(req.params.id, req.body || {});
      return res.status(200).json({ usuario });
    } catch (error) {
      return next(error);
    }
  }

  async eliminar(req, res, next) {
    try {
      const resultado = await usuarioService.eliminar(req.params.id);
      return res.status(200).json(resultado);
    } catch (error) {
      return next(error);
    }
  }
}

module.exports = new UsuarioController();
