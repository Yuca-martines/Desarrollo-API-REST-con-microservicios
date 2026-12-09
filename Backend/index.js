const DEFAULT_TIMEOUT_MS = 75000;

const API_URLS = {
  AUTH_URL: 'https://srv-autenticacion-cphu.onrender.com',
  GESTION_URL: 'https://srv-gestion-gsv7.onrender.com',
  REPORTES_URL: 'https://srv-reportes-05pj.onrender.com',
};

async function apiRequest(url, { method = 'GET', token = null, body = null, timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const headers = {
    Accept: 'application/json',
  };

  if (body !== null) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const response = await fetch(url, {
      method,
      headers,
      body: body !== null ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    const text = await response.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch (_) {
      data = null;
    }

    if (!response.ok) {
      const baseMsg = (data && data.error) || `Error HTTP ${response.status}`;
      const detalles = Array.isArray(data && data.detalles)
        ? data.detalles.map((d) => `${d.campo ? `${d.campo}: ` : ''}${d.mensaje}`).join('\n')
        : '';
      const error = new Error(detalles ? `${baseMsg}\n${detalles}` : baseMsg);
      error.status = response.status;
      throw error;
    }

    return data;
  } catch (error) {
    if (error && error.name === 'AbortError') {
      throw new Error('Tiempo de espera agotado al conectar con el servidor');
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

function createBackendClient(customUrls = {}) {
  const urls = {
    AUTH_URL: (customUrls.AUTH_URL || API_URLS.AUTH_URL).replace(/\/+$/, ''),
    GESTION_URL: (customUrls.GESTION_URL || API_URLS.GESTION_URL).replace(/\/+$/, ''),
    REPORTES_URL: (customUrls.REPORTES_URL || API_URLS.REPORTES_URL).replace(/\/+$/, ''),
  };

  return {
    API_URLS: urls,
    apiRequest,

    // --- Autenticación (srv-autenticacion) ---
    registrarCuenta: ({ nombre, correo, password }) =>
      apiRequest(`${urls.AUTH_URL}/api/auth/registro`, {
        method: 'POST',
        body: { nombre, correo, password },
      }),

    verificarCodigo: ({ correo, codigo }) =>
      apiRequest(`${urls.AUTH_URL}/api/auth/verificar`, {
        method: 'POST',
        body: { correo, codigo },
      }),

    reenviarVerificacion: ({ correo }) =>
      apiRequest(`${urls.AUTH_URL}/api/auth/reenviar-verificacion`, {
        method: 'POST',
        body: { correo },
      }),

    loginCorreo: ({ correo, password }) =>
      apiRequest(`${urls.AUTH_URL}/api/auth/login`, {
        method: 'POST',
        body: { correo, password },
      }),

    canjearCodigoOAuth: ({ codigo }) =>
      apiRequest(`${urls.AUTH_URL}/api/auth/oauth/token`, {
        method: 'POST',
        body: { codigo },
      }),

    obtenerPerfil: (token) =>
      apiRequest(`${urls.AUTH_URL}/api/auth/perfil`, {
        method: 'GET',
        token,
      }),

    getGoogleAuthUrl: () => `${urls.AUTH_URL}/api/auth/google`,
    getFacebookAuthUrl: () => `${urls.AUTH_URL}/api/auth/facebook`,

    // --- Gestión de Personal (srv-gestion) ---
    listarUsuarios: (token) =>
      apiRequest(`${urls.GESTION_URL}/api/usuarios`, { token }),

    obtenerUsuario: (token, id) =>
      apiRequest(`${urls.GESTION_URL}/api/usuarios/${id}`, { token }),

    crearUsuario: (token, payload) =>
      apiRequest(`${urls.GESTION_URL}/api/usuarios`, {
        method: 'POST',
        token,
        body: payload,
      }),

    actualizarUsuario: (token, id, payload) =>
      apiRequest(`${urls.GESTION_URL}/api/usuarios/${id}`, {
        method: 'PUT',
        token,
        body: payload,
      }),

    eliminarUsuario: (token, id) =>
      apiRequest(`${urls.GESTION_URL}/api/usuarios/${id}`, {
        method: 'DELETE',
        token,
      }),

    listarTelefonosPorUsuario: (token, usuarioId) =>
      apiRequest(`${urls.GESTION_URL}/api/telefonos/usuario/${usuarioId}`, { token }),

    crearTelefono: (token, payload) =>
      apiRequest(`${urls.GESTION_URL}/api/telefonos`, {
        method: 'POST',
        token,
        body: payload,
      }),

    actualizarTelefono: (token, id, payload) =>
      apiRequest(`${urls.GESTION_URL}/api/telefonos/${id}`, {
        method: 'PUT',
        token,
        body: payload,
      }),

    eliminarTelefono: (token, id) =>
      apiRequest(`${urls.GESTION_URL}/api/telefonos/${id}`, {
        method: 'DELETE',
        token,
      }),

    listarRedesSociales: (token) =>
      apiRequest(`${urls.GESTION_URL}/api/redes-sociales`, { token }),

    crearRedSocial: (token, payload) =>
      apiRequest(`${urls.GESTION_URL}/api/redes-sociales`, {
        method: 'POST',
        token,
        body: payload,
      }),

    actualizarRedSocial: (token, id, payload) =>
      apiRequest(`${urls.GESTION_URL}/api/redes-sociales/${id}`, {
        method: 'PUT',
        token,
        body: payload,
      }),

    eliminarRedSocial: (token, id) =>
      apiRequest(`${urls.GESTION_URL}/api/redes-sociales/${id}`, {
        method: 'DELETE',
        token,
      }),

    crearPerfilSocial: (token, payload) =>
      apiRequest(`${urls.GESTION_URL}/api/perfiles-sociales`, {
        method: 'POST',
        token,
        body: payload,
      }),

    actualizarPerfilSocial: (token, redSocialId, usuarioId, payload) =>
      apiRequest(`${urls.GESTION_URL}/api/perfiles-sociales/${redSocialId}/${usuarioId}`, {
        method: 'PUT',
        token,
        body: payload,
      }),

    eliminarPerfilSocial: (token, redSocialId, usuarioId) =>
      apiRequest(`${urls.GESTION_URL}/api/perfiles-sociales/${redSocialId}/${usuarioId}`, {
        method: 'DELETE',
        token,
      }),

    // --- Reportes PDF (srv-reportes) ---
    getReportePersonasUrl: () => `${urls.REPORTES_URL}/api/reportes/personas`,
  };
}

const defaultClient = createBackendClient();

module.exports = {
  createBackendClient,
  ...defaultClient,
};
