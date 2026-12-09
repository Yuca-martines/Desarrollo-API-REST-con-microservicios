import React, { useEffect } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from './providers/authContext';
import { bwStyles } from '../components/utils/bwStyles';

export function IndexModule() {
  const router = useRouter();
  const { token, cargando } = useAuth();

  useEffect(() => {
    if (!cargando && token) {
      router.replace('/(tabs)/gestion');
    }
  }, [cargando, token, router]);

  if (cargando) {
    return (
      <View style={bwStyles.centered}>
        <ActivityIndicator size="large" color="#000000" />
        <Text style={[bwStyles.text, { marginTop: 12 }]}>Cargando sesión...</Text>
      </View>
    );
  }

  return (
    <View style={bwStyles.centered}>
      <View style={bwStyles.authCard}>
        <Text style={bwStyles.title}>Gestión de personal</Text>
        <Text style={bwStyles.text}>
          Administra personas, información de contacto y reportes desde un solo lugar.
        </Text>

        <TouchableOpacity
          style={bwStyles.primaryButton}
          onPress={() => router.push('/login')}
        >
          <Text style={bwStyles.primaryButtonText}>Iniciar sesión</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={bwStyles.secondaryButton}
          onPress={() => router.push('/registro')}
        >
          <Text style={bwStyles.secondaryButtonText}>Crear cuenta</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
