/**
 * Patrón Adapter: normaliza entradas heterogéneas (snake_case o camelCase)
 * hacia el formato uniforme esperado por los validadores y servicios de dominio.
 */
class InputDtoAdapter {
  static adaptUsuarioInput(body = {}) {
    return {
      nombre: body.nombre,
      apellido: body.apellido,
      fecha_nacimiento: body.fecha_nacimiento ?? body.fechaNacimiento,
      ciudad: body.ciudad,
    };
  }

  static adaptTelefonoInput(body = {}, { includeUsuarioId = true } = {}) {
    const adapted = {
      numero: body.numero,
      tipo: body.tipo,
      activo: body.activo === undefined ? true : body.activo,
    };
    if (includeUsuarioId) {
      adapted.usuario_id = body.usuario_id ?? body.usuarioId;
    }
    return adapted;
  }

  static adaptRedSocialInput(body = {}) {
    return {
      nombre: body.nombre,
    };
  }

  static adaptPerfilSocialInput(body = {}, { includeIds = true } = {}) {
    const adapted = {
      url_perfil: body.url_perfil ?? body.urlPerfil,
    };
    if (includeIds) {
      adapted.usuario_id = body.usuario_id ?? body.usuarioId;
      adapted.red_social_id = body.red_social_id ?? body.redSocialId;
    }
    return adapted;
  }
}

module.exports = InputDtoAdapter;
