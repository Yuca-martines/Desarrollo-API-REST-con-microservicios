const HTTP_URL_REGEX = /^https?:\/\/\S+$/i;

/**
 * Entidad de dominio PerfilSocial con campos privados (#).
 */
class PerfilSocial {
  #redSocialId;
  #usuarioId;
  #urlPerfil;
  #redSocialNombre;

  constructor({ redSocialId, usuarioId, urlPerfil, redSocialNombre = null }) {
    this.redSocialId = redSocialId;
    this.usuarioId = usuarioId;
    this.urlPerfil = urlPerfil;
    this.#redSocialNombre = redSocialNombre ? String(redSocialNombre).trim() : null;
  }

  #validateId(value, field) {
    const parsed = Number(value);
    if (!Number.isInteger(parsed) || parsed <= 0) {
      throw new Error(`El campo '${field}' debe ser un entero positivo`);
    }
    return parsed;
  }

  get redSocialId() {
    return this.#redSocialId;
  }

  set redSocialId(value) {
    this.#redSocialId = this.#validateId(value, 'red_social_id');
  }

  get usuarioId() {
    return this.#usuarioId;
  }

  set usuarioId(value) {
    this.#usuarioId = this.#validateId(value, 'usuario_id');
  }

  get urlPerfil() {
    return this.#urlPerfil;
  }

  set urlPerfil(value) {
    if (typeof value !== 'string') {
      throw new Error("El campo 'url_perfil' debe ser texto");
    }
    const trimmed = value.trim();
    if (!trimmed || trimmed.length > 255 || !HTTP_URL_REGEX.test(trimmed)) {
      throw new Error(
        'La URL del perfil debe iniciar con http:// o https:// y no superar 255 caracteres'
      );
    }
    this.#urlPerfil = trimmed;
  }

  get redSocialNombre() {
    return this.#redSocialNombre;
  }

  static fromRow(row) {
    if (!row) return null;
    return new PerfilSocial({
      redSocialId: row.red_social_id,
      usuarioId: row.usuario_id,
      urlPerfil: row.url_perfil,
      redSocialNombre: row.red_social_nombre || null,
    });
  }

  toJSON() {
    return {
      red_social_id: this.#redSocialId,
      usuario_id: this.#usuarioId,
      ...(this.#redSocialNombre ? { red_social: this.#redSocialNombre } : {}),
      url_perfil: this.#urlPerfil,
    };
  }
}

PerfilSocial.HTTP_URL_REGEX = HTTP_URL_REGEX;
module.exports = PerfilSocial;
