const { ValidationError } = require('../errors/app-error');

/**
 * Patrón Adapter: convierte los perfiles heterogéneos de Google y Facebook
 * a un formato interno uniforme para el dominio de autenticación.
 */
class OAuthProfileAdapter {
  static adapt(proveedor, rawProfile) {
    if (proveedor === 'google') {
      return OAuthProfileAdapter.#adaptGoogle(rawProfile);
    }
    if (proveedor === 'facebook') {
      return OAuthProfileAdapter.#adaptFacebook(rawProfile);
    }
    throw new ValidationError('Proveedor OAuth no soportado');
  }

  static #adaptGoogle(profile) {
    const proveedorUid = profile?.sub ? String(profile.sub).trim() : '';
    const correo = profile?.email ? String(profile.email).trim().toLowerCase() : '';
    const nombre =
      (profile?.name && String(profile.name).trim()) ||
      (correo ? correo.split('@')[0] : 'Usuario Google');

    if (!proveedorUid) {
      throw new ValidationError('Google no devolvió un identificador de usuario válido');
    }
    if (!correo) {
      throw new ValidationError(
        'Google no entregó un correo electrónico asociado a la cuenta'
      );
    }

    return {
      proveedor: 'google',
      proveedorUid,
      correo,
      nombre: nombre.slice(0, 100),
    };
  }

  static #adaptFacebook(profile) {
    const proveedorUid = profile?.id ? String(profile.id).trim() : '';
    const correo = profile?.email ? String(profile.email).trim().toLowerCase() : '';
    const nombre =
      (profile?.name && String(profile.name).trim()) ||
      (correo ? correo.split('@')[0] : 'Usuario Facebook');

    if (!proveedorUid) {
      throw new ValidationError('Facebook no devolvió un identificador de usuario válido');
    }
    if (!correo) {
      throw new ValidationError(
        'Facebook no entregó un correo electrónico. Verifica que tu cuenta tenga correo confirmado y permisos aceptados'
      );
    }

    return {
      proveedor: 'facebook',
      proveedorUid,
      correo,
      nombre: nombre.slice(0, 100),
    };
  }
}

module.exports = OAuthProfileAdapter;
