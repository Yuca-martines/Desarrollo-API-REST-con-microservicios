const AuthStrategy = require('./auth-strategy.base');
const OAuthProfileAdapter = require('../oauth-adapter');
const env = require('../../config/env');
const { BadGatewayError, AppError } = require('../../errors/app-error');

/**
 * Estrategia concreta de autenticación con Facebook OAuth 2.0 (Authorization Code).
 */
class FacebookAuthStrategy extends AuthStrategy {
  #assertConfigured() {
    if (!env.facebook.clientId || !env.facebook.clientSecret) {
      throw new AppError(
        'La autenticación con Facebook no está configurada en el servidor',
        503
      );
    }
  }

  buildAuthorizationUrl(state) {
    this.#assertConfigured();
    const params = new URLSearchParams({
      client_id: env.facebook.clientId,
      redirect_uri: env.facebook.callbackUrl,
      response_type: 'code',
      scope: 'email,public_profile',
      state,
    });
    return `https://www.facebook.com/v19.0/dialog/oauth?${params.toString()}`;
  }

  async autenticar({ code }) {
    this.#assertConfigured();

    let tokenData;
    try {
      const tokenParams = new URLSearchParams({
        client_id: env.facebook.clientId,
        client_secret: env.facebook.clientSecret,
        redirect_uri: env.facebook.callbackUrl,
        code,
      });

      const tokenRes = await fetch(
        `https://graph.facebook.com/v19.0/oauth/access_token?${tokenParams.toString()}`
      );
      tokenData = await tokenRes.json();
      if (!tokenRes.ok || !tokenData.access_token) {
        throw new BadGatewayError('No se pudo intercambiar el código con Facebook');
      }
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new BadGatewayError('Error de comunicación con Facebook OAuth');
    }

    let rawProfile;
    try {
      const profileParams = new URLSearchParams({
        fields: 'id,name,email',
        access_token: tokenData.access_token,
      });
      const profileRes = await fetch(
        `https://graph.facebook.com/v19.0/me?${profileParams.toString()}`
      );
      rawProfile = await profileRes.json();
      if (!profileRes.ok || rawProfile.error) {
        throw new BadGatewayError('No se pudo obtener el perfil de usuario en Facebook');
      }
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new BadGatewayError('Error al consultar el perfil de Facebook');
    }

    return OAuthProfileAdapter.adapt('facebook', rawProfile);
  }
}

module.exports = FacebookAuthStrategy;
