import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { descargarReportePdf } from '../services/backendApi';
import { useAuth } from '../providers/authContext';
import { bwStyles } from '../../components/utils/bwStyles';

export function ReportesModule() {
  const router = useRouter();
  const { token, usuario } = useAuth();

  const [cargando, setCargando] = useState(false);
  const [mensaje, setMensaje] = useState('');

  useEffect(() => {
    if (!token) {
      router.replace('/login');
    }
  }, [token, router]);

  async function manejarDescarga() {
    if (!token) return;
    setCargando(true);
    setMensaje('');
    try {
      const resultado = await descargarReportePdf(token);
      setMensaje(`Reporte generado: ${resultado.filename}`);
    } catch (error) {
      setMensaje(error.message || 'No se pudo generar el reporte PDF');
    } finally {
      setCargando(false);
    }
  }

  return (
    <View style={[bwStyles.screen, bwStyles.container]}>
      <Text style={bwStyles.title}>Reportes PDF</Text>

      <View style={bwStyles.card}>
        <Text style={bwStyles.text}>
          Genera el reporte completo en PDF con todas las personas activas, sus teléfonos y
          perfiles sociales.
        </Text>
        <Text style={bwStyles.text}>
          Solicitante: {usuario?.correo || 'Cuenta autenticada'}
        </Text>

        <TouchableOpacity
          style={bwStyles.primaryButton}
          onPress={manejarDescarga}
          disabled={cargando}
        >
          {cargando ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={bwStyles.primaryButtonText}>Generar y descargar PDF</Text>
          )}
        </TouchableOpacity>
      </View>

      {mensaje ? (
        <View style={bwStyles.messageBox}>
          <Text style={bwStyles.text}>{mensaje}</Text>
        </View>
      ) : null}
    </View>
  );
}
