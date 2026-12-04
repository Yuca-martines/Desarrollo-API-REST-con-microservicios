const PerfilSocialService = require('../services/perfil-social.service');

const perfilSocialService = new PerfilSocialService();

class PerfilSocialController {
  async listar(req, res, next) {
    try {
      const perfiles = await perfilSocialService.listar();
      return res.status(200).json({ total: perfiles.length, perfiles_sociales: perfiles });
    } catch (error) {
      return next(error);
    }
  }

  async listarPorUsuario(req, res, next) {
    try {
      const perfiles = await perfilSocialService.listarPorUsuario(req.params.usuarioId);
      return res.status(200).json({ total: perfiles.length, perfiles_sociales: perfiles });
    } catch (error) {
      return next(error);
    }
  }

  async crear(req, res, next) {
    try {
      const perfil = await perfilSocialService.crear(req.body || {});
      return res.status(201).json({ perfil_social: perfil });
    } catch (error) {
      return next(error);
    }
  }

  async actualizar(req, res, next) {
    try {
      const perfil = await perfilSocialService.actualizar(
        req.params.redSocialId,
        req.params.usuarioId,
        req.body || {}
      );
      return res.status(200).json({ perfil_social: perfil });
    } catch (error) {
      return next(error);
    }
  }

  async eliminar(req, res, next) {
    try {
      const resultado = await perfilSocialService.eliminar(
        req.params.redSocialId,
        req.params.usuarioId
      );
      return res.status(200).json(resultado);
    } catch (error) {
      return next(error);
    }
  }
}

module.exports = new PerfilSocialController();
