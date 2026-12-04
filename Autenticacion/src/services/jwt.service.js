const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { UnauthorizedError } = require('../errors/app-error');

class JwtService {
  #assertSecret() {
    if (!env.jwtSecret) {
      throw new Error('Falta la variable de entorno JWT_SECRET');
    }
  }

  signToken(cuenta) {
    this.#assertSecret();
    const payload = {
      id: cuenta.id,
      correo: cuenta.correo,
      nombre: cuenta.nombre,
    };

    return jwt.sign(payload, env.jwtSecret, {
      algorithm: 'HS256',
      expiresIn: env.jwtExpiresIn,
      subject: String(cuenta.id),
    });
  }

  verifyToken(token) {
    this.#assertSecret();
    try {
      return jwt.verify(token, env.jwtSecret, {
        algorithms: ['HS256'],
      });
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        throw new UnauthorizedError('El token ha expirado');
      }
      throw new UnauthorizedError('Token inválido');
    }
  }
}

module.exports = JwtService;
