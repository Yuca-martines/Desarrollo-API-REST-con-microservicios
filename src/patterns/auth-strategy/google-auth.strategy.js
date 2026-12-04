const AuthStrategy = require('./auth-strategy.base');
const OAuthProfileAdapter = require('../oauth-adapter');
const env = require('../../config/env');
const { BadGatewayError, AppError } = require('../../errors/app-error');

/**
 * Estrategia concreta de autenticación con Google OAuth 2.0 (Authorization Code).
 */
class GoogleAuthStrategy extends AuthStrategy {
  #assertConfigured() {
    if (!env.google.clientId || !env.google.clientSecret) {
      throw new AppError(
        'La autenticación con Google no está configurada en el servidor',
        503
      );
    }
  }

  buildAuthorizationUrl(state) {
    this.#assertConfigured();
    const params = new URLSearchParams({
      client_id: env.google.clientId,
      redirect_uri: env.google.callbackUrl,
      response_type: 'code',
      scope: 'openid email profile',
      state,
      prompt: 'select_account',
    });
    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  }

  async autenticar({ code }) {
    this.#assertConfigured();

    let tokenData;
    try {
      const body = new URLSearchParams({
        code,
        client_id: env.google.clientId,
        client_secret: env.google.clientSecret,
        redirect_uri: env.google.callbackUrl,
        grant_type: 'authorization_code',
      });

      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
      });

      tokenData = await tokenRes.json();
      if (!tokenRes.ok || !tokenData.access_token) {
        throw new BadGatewayError('No se pudo intercambiar el código con Google');
      }
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new BadGatewayError('Error de comunicación con Google OAuth');
    }

    let rawProfile;
    try {
      const profileRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      });
      rawProfile = await profileRes.json();
      if (!profileRes.ok) {
        throw new BadGatewayError('No se pudo obtener el perfil de usuario en Google');
      }
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new BadGatewayError('Error al consultar el perfil de Google');
    }

    return OAuthProfileAdapter.adapt('google', rawProfile);
  }
}

module.exports = GoogleAuthStrategy;
