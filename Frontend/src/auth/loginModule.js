import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import {
  canjearCodigoOAuth,
  getFacebookAuthUrl,
  getGoogleAuthUrl,
  loginCorreo,
} from '../services/backendApi';
import { useAuth } from '../providers/authContext';
import { bwStyles } from '../../components/utils/bwStyles';

WebBrowser.maybeCompleteAuthSession();

export function LoginModule() {
  const router = useRouter();
  const { verificada } = useLocalSearchParams();
  const { iniciarSesion } = useAuth();

  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [codigoOAuth, setCodigoOAuth] = useState('');
  const [cargando, setCargando] = useState(false);
  const [mensaje, setMensaje] = useState('');

  const incomingUrl = Linking.useURL();

  useEffect(() => {
    if (verificada === '1') {
      setMensaje('Cuenta verificada. Ya puedes iniciar sesión.');
    }
  }, [verificada]);

  useEffect(() => {
    async function handleDeepLink(url) {
      if (!url) return;
      const parsed = Linking.parse(url);
      const codigo = parsed?.queryParams?.codigo;
      if (codigo && typeof codigo === 'string') {
        await procesarCanjeOAuth(codigo);
      }
    }
    handleDeepLink(incomingUrl);
  }, [incomingUrl]);

  async function manejarLoginCorreo() {
    setMensaje('');
    if (!correo.trim() || !password) {
      setMensaje('Ingresa tu correo y contraseña.');
      return;
    }

    setCargando(true);
    try {
      const data = await loginCorreo({ correo: correo.trim(), password });
      await iniciarSesion(data.token, data.cuenta);
      router.replace('/(tabs)/gestion');
    } catch (error) {
      setMensaje(error.message);
    } finally {
      setCargando(false);
    }
  }

  async function abrirProveedorOAuth(url) {
    setMensaje('');
    try {
      const redirectUri = Linking.createURL('auth');
      const result = await WebBrowser.openAuthSessionAsync(url, redirectUri);
      if (result.type === 'success' && result.url) {
        const parsed = Linking.parse(result.url);
        const codigo = parsed?.queryParams?.codigo;
        if (codigo && typeof codigo === 'string') {
          await procesarCanjeOAuth(codigo);
          return;
        }
      }
      setMensaje(
        'Si el navegador mostró tu código en pantalla, pégalo abajo en "Código OAuth" para entrar.'
      );
    } catch (error) {
      setMensaje(error.message);
    }
  }

  async function procesarCanjeOAuth(codigoDirecto) {
    const codigo = (codigoDirecto || codigoOAuth).trim();
    if (!codigo) {
      setMensaje('Ingresa el código OAuth recibido.');
      return;
    }

    setCargando(true);
    setMensaje('');
    try {
      const data = await canjearCodigoOAuth({ codigo });
      await iniciarSesion(data.token, data.cuenta);
      router.replace('/(tabs)/gestion');
    } catch (error) {
      setMensaje(error.message);
    } finally {
      setCargando(false);
    }
  }

  return (
    <ScrollView
      style={bwStyles.screen}
      contentContainerStyle={bwStyles.authContainer}
      keyboardShouldPersistTaps="handled"
    >
      <View style={bwStyles.authCard}>
        <View style={bwStyles.authHeader}>
          <Text style={bwStyles.title}>Iniciar sesión</Text>
          <Text style={bwStyles.text}>Accede a tu cuenta para continuar.</Text>
        </View>

        <Text style={bwStyles.label}>Correo electrónico</Text>
        <TextInput
          style={bwStyles.input}
          value={correo}
          onChangeText={setCorreo}
          placeholder="correo@ejemplo.com"
          placeholderTextColor="#969BA2"
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email"
        />

        <Text style={bwStyles.label}>Contraseña</Text>
        <TextInput
          style={bwStyles.input}
          value={password}
          onChangeText={setPassword}
          placeholder="Tu contraseña"
          placeholderTextColor="#969BA2"
          secureTextEntry
          autoComplete="current-password"
        />

        <TouchableOpacity
          style={bwStyles.primaryButton}
          onPress={manejarLoginCorreo}
          disabled={cargando}
        >
          {cargando ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={bwStyles.primaryButtonText}>Iniciar sesión</Text>
          )}
        </TouchableOpacity>

        <View style={bwStyles.divider} />
        <Text style={bwStyles.subtitle}>O continúa con</Text>

        <TouchableOpacity
          style={bwStyles.secondaryButton}
          onPress={() => abrirProveedorOAuth(getGoogleAuthUrl())}
          disabled={cargando}
        >
          <Text style={bwStyles.secondaryButtonText}>Google</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={bwStyles.secondaryButton}
          onPress={() => abrirProveedorOAuth(getFacebookAuthUrl())}
          disabled={cargando}
        >
          <Text style={bwStyles.secondaryButtonText}>Facebook</Text>
        </TouchableOpacity>

        <Text style={bwStyles.label}>Código OAuth</Text>
        <TextInput
          style={bwStyles.input}
          value={codigoOAuth}
          onChangeText={setCodigoOAuth}
          placeholder="Código de 6 caracteres"
          placeholderTextColor="#969BA2"
          autoCapitalize="characters"
          maxLength={6}
        />

        <TouchableOpacity
          style={bwStyles.secondaryButton}
          onPress={() => procesarCanjeOAuth()}
          disabled={cargando}
        >
          <Text style={bwStyles.secondaryButtonText}>Canjear código</Text>
        </TouchableOpacity>

        {mensaje ? (
          <View style={bwStyles.messageBox}>
            <Text style={bwStyles.text}>{mensaje}</Text>
          </View>
        ) : null}

        <TouchableOpacity
          style={bwStyles.linkButton}
          onPress={() => router.push('/registro')}
        >
          <Text style={bwStyles.linkText}>Crear una cuenta</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}
