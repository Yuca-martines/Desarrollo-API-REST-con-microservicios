import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as backend from 'entregable-backend';

export const {
  API_URLS,
  createBackendClient,
  registrarCuenta,
  verificarCodigo,
  reenviarVerificacion,
  loginCorreo,
  canjearCodigoOAuth,
  obtenerPerfil,
  getGoogleAuthUrl,
  getFacebookAuthUrl,
  listarUsuarios,
  obtenerUsuario,
  crearUsuario,
  actualizarUsuario,
  eliminarUsuario,
  listarTelefonosPorUsuario,
  crearTelefono,
  actualizarTelefono,
  eliminarTelefono,
  listarRedesSociales,
  crearRedSocial,
  actualizarRedSocial,
  eliminarRedSocial,
  crearPerfilSocial,
  actualizarPerfilSocial,
  eliminarPerfilSocial,
  getReportePersonasUrl,
} = backend;

export async function descargarReportePdf(token) {
  const url = getReportePersonasUrl();
  const today = new Date().toISOString().slice(0, 10);
  const filename = `reporte_personas_${today}.pdf`;

  if (Platform.OS === 'web') {
    const response = await fetch(url, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) {
      let msg = `Error HTTP ${response.status}`;
      try {
        const errJson = await response.json();
        msg = errJson?.error || msg;
      } catch (_) {}
      throw new Error(msg);
    }
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(objectUrl);
    return { filename };
  }

  const destination = new File(Paths.cache, filename);
  const downloadedFile = await File.downloadFileAsync(url, destination, {
    headers: { Authorization: `Bearer ${token}` },
    idempotent: true,
  });

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(downloadedFile.uri, {
      mimeType: 'application/pdf',
      dialogTitle: 'Reporte de Personal PDF',
    });
  }

  return { filename, uri: downloadedFile.uri, shared: canShare };
}
