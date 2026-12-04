const RedSocialService = require('../services/red-social.service');

const redSocialService = new RedSocialService();

class RedSocialController {
  async listar(req, res, next) {
    try {
      const redes = await redSocialService.listar();
      return res.status(200).json({ total: redes.length, redes_sociales: redes });
    } catch (error) {
      return next(error);
    }
  }

  async crear(req, res, next) {
    try {
      const redSocial = await redSocialService.crear(req.body || {});
      return res.status(201).json({ red_social: redSocial });
    } catch (error) {
      return next(error);
    }
  }

  async actualizar(req, res, next) {
    try {
      const redSocial = await redSocialService.actualizar(req.params.id, req.body || {});
      return res.status(200).json({ red_social: redSocial });
    } catch (error) {
      return next(error);
    }
  }

  async eliminar(req, res, next) {
    try {
      const resultado = await redSocialService.eliminar(req.params.id);
      return res.status(200).json(resultado);
    } catch (error) {
      return next(error);
    }
  }
}

module.exports = new RedSocialController();
