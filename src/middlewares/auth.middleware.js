const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { UnauthorizedError } = require('../errors/app-error');

function authMiddleware(req, res, next) {
  try {
    if (!env.jwtSecret) {
      throw new Error('Falta la variable de entorno JWT_SECRET');
    }

    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedError('Token de autenticación no proporcionado');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new UnauthorizedError('Token de autenticación vacío');
    }

    let decoded;
    try {
      decoded = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        throw new UnauthorizedError('El token ha expirado');
      }
      throw new UnauthorizedError('Token inválido');
    }

    req.usuario = {
      id: decoded.id,
      correo: decoded.correo || 'usuario@desconocido',
      nombre: decoded.nombre || '',
    };
    req.authorizationHeader = `Bearer ${token}`;

    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = authMiddleware;
