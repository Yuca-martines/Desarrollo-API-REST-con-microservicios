const AuthService = require('../services/auth.service');

const authService = new AuthService();

class AuthController {
  async registrar(req, res, next) {
    try {
      const resultado = await authService.registrar(req.body || {});
      return res.status(201).json(resultado);
    } catch (error) {
      return next(error);
    }
  }

  async verificarPorCodigo(req, res, next) {
    try {
      const resultado = await authService.verificarPorCodigo(req.body || {});
      return res.status(200).json(resultado);
    } catch (error) {
      return next(error);
    }
  }

  async verificarPorEnlace(req, res, next) {
    try {
      const resultado = await authService.verificarPorEnlace({
        token: req.query?.token,
      });
      return res.status(200).json(resultado);
    } catch (error) {
      return next(error);
    }
  }

  async reenviarVerificacion(req, res, next) {
    try {
      const resultado = await authService.reenviarVerificacion(req.body || {});
      return res.status(200).json(resultado);
    } catch (error) {
      return next(error);
    }
  }

  async login(req, res, next) {
    try {
      const resultado = await authService.login(req.body || {});
      return res.status(200).json(resultado);
    } catch (error) {
      return next(error);
    }
  }

  async perfil(req, res, next) {
    try {
      const cuenta = await authService.obtenerPerfil(req.usuario.id);
      return res.status(200).json({ cuenta });
    } catch (error) {
      return next(error);
    }
  }
}

module.exports = new AuthController();
