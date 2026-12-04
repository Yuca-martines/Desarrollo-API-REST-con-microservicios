const JwtService = require('../services/jwt.service');
const { UnauthorizedError } = require('../errors/app-error');

const jwtService = new JwtService();

function authMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedError('Token de autenticación no proporcionado');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new UnauthorizedError('Token de autenticación vacío');
    }

    const decoded = jwtService.verifyToken(token);
    req.usuario = {
      id: decoded.id,
      correo: decoded.correo,
      nombre: decoded.nombre,
    };

    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = authMiddleware;
