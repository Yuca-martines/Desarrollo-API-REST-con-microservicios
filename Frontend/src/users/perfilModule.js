import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../providers/authContext';
import { bwStyles } from '../../components/utils/bwStyles';

export function PerfilModule() {
  const router = useRouter();
  const { token, usuario, refrescarPerfil, cerrarSesion } = useAuth();

  const [cargando, setCargando] = useState(false);
  const [mensaje, setMensaje] = useState('');

  useEffect(() => {
    if (!token) {
      router.replace('/login');
      return;
    }
    actualizar();
  }, [token]);

  async function actualizar() {
    setCargando(true);
    setMensaje('');
    try {
      await refrescarPerfil();
    } catch (error) {
      if (error?.status === 401) {
        await cerrarSesion();
        router.replace('/login');
        return;
      }
      setMensaje(error.message || 'No se pudo cargar el perfil');
    } finally {
      setCargando(false);
    }
  }

  async function salir() {
    await cerrarSesion();
    router.replace('/login');
  }

  return (
    <View style={[bwStyles.screen, bwStyles.container]}>
      <Text style={bwStyles.title}>Perfil de cuenta</Text>

      <View style={bwStyles.card}>
        {cargando ? <ActivityIndicator color="#25282C" style={{ marginBottom: 8 }} /> : null}

        <Text style={bwStyles.text}>ID: {usuario?.id ?? '-'}</Text>
        <Text style={bwStyles.text}>Nombre: {usuario?.nombre || '-'}</Text>
        <Text style={bwStyles.text}>Correo: {usuario?.correo || '-'}</Text>
        <Text style={bwStyles.text}>
          Verificada: {usuario?.verificada ? 'Sí' : 'No'}
        </Text>

        <TouchableOpacity
          style={bwStyles.secondaryButton}
          onPress={actualizar}
          disabled={cargando}
        >
          <Text style={bwStyles.secondaryButtonText}>Actualizar perfil</Text>
        </TouchableOpacity>

        <TouchableOpacity style={bwStyles.primaryButton} onPress={salir}>
          <Text style={bwStyles.primaryButtonText}>Cerrar sesión</Text>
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
