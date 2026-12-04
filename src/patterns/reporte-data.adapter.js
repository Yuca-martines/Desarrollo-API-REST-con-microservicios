const PersonaReporte = require('../models/persona-reporte.model');

/**
 * Patrón Adapter: transforma la respuesta del microservicio de gestión de personal
 * en entidades PersonaReporte listas para el generador de PDF.
 */
class ReporteDataAdapter {
  static toPersonasReporte(payload) {
    const rawList = Array.isArray(payload)
      ? payload
      : Array.isArray(payload?.usuarios)
        ? payload.usuarios
        : [];

    return rawList.map((item) => {
      const nombre = item.nombre || '';
      const apellido = item.apellido || '';
      const nombreCompleto =
        item.nombre_completo ||
        item.nombreCompleto ||
        `${nombre} ${apellido}`.trim() ||
        'Sin nombre';

      const telefonosRaw = Array.isArray(item.telefonos) ? item.telefonos : [];
      const perfilesRaw = Array.isArray(item.perfiles_sociales)
        ? item.perfiles_sociales
        : Array.isArray(item.perfilesSociales)
          ? item.perfilesSociales
          : [];

      return new PersonaReporte({
        id: item.id,
        nombreCompleto,
        fechaNacimiento: item.fecha_nacimiento || item.fechaNacimiento || '',
        edad: item.edad ?? 0,
        ciudad: item.ciudad || 'No registrada',
        telefonos: telefonosRaw.map((t) => ({
          numero: t.numero,
          tipo: t.tipo,
          activo: t.activo,
        })),
        perfilesSociales: perfilesRaw.map((p) => ({
          redSocial: p.red_social || p.redSocial || `Red #${p.red_social_id ?? ''}`,
          urlPerfil: p.url_perfil || p.urlPerfil || '',
        })),
      });
    });
  }
}

module.exports = ReporteDataAdapter;
