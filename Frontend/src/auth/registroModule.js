import React, { useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  reenviarVerificacion,
  registrarCuenta,
  verificarCodigo,
} from '../services/backendApi';
import { bwStyles } from '../../components/utils/bwStyles';

export function RegistroModule() {
  const router = useRouter();

  const [paso, setPaso] = useState('registro');
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [codigo, setCodigo] = useState('');
  const [cargando, setCargando] = useState(false);
  const [mensaje, setMensaje] = useState('');

  async function manejarRegistro() {
    setMensaje('');
    if (!nombre.trim() || !correo.trim() || !password) {
      setMensaje('Completa nombre, correo y contraseña.');
      return;
    }

    setCargando(true);
    try {
      const data = await registrarCuenta({
        nombre: nombre.trim(),
        correo: correo.trim(),
        password,
      });
      setPaso('verificacion');
      setCodigo('');
      setMensaje(
        data?.mensaje ||
          `Cuenta creada. Ingresa el código que enviamos a ${correo.trim()}.`
      );
    } catch (error) {
      setMensaje(error.message);
    } finally {
      setCargando(false);
    }
  }

  async function manejarVerificar() {
    setMensaje('');
    if (!correo.trim() || !codigo.trim()) {
      setMensaje('Ingresa el correo y el código de verificación.');
      return;
    }

    setCargando(true);
    try {
      await verificarCodigo({
        correo: correo.trim(),
        codigo: codigo.trim(),
      });
      router.replace({ pathname: '/login', params: { verificada: '1' } });
    } catch (error) {
      setMensaje(error.message);
    } finally {
      setCargando(false);
    }
  }

  async function manejarReenviar() {
    setMensaje('');
    if (!correo.trim()) {
      setMensaje('Escribe tu correo primero para reenviar el código.');
      return;
    }

    setCargando(true);
    try {
      const data = await reenviarVerificacion({ correo: correo.trim() });
      setMensaje(data?.mensaje || 'Código reenviado.');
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
          <Text style={bwStyles.title}>
            {paso === 'registro' ? 'Crear cuenta' : 'Verificar correo'}
          </Text>
          <Text style={bwStyles.text}>
            {paso === 'registro'
              ? 'Completa tus datos para comenzar.'
              : `Ingresa el código enviado a ${correo.trim()}.`}
          </Text>
        </View>

        {paso === 'registro' ? (
          <>
            <Text style={bwStyles.label}>Nombre</Text>
            <TextInput
              style={bwStyles.input}
              value={nombre}
              onChangeText={setNombre}
              placeholder="Tu nombre"
              placeholderTextColor="#969BA2"
              autoComplete="name"
            />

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
              placeholder="Mínimo 8 caracteres"
              placeholderTextColor="#969BA2"
              secureTextEntry
              autoComplete="new-password"
            />

            <TouchableOpacity
              style={bwStyles.primaryButton}
              onPress={manejarRegistro}
              disabled={cargando}
            >
              {cargando ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={bwStyles.primaryButtonText}>Crear cuenta</Text>
              )}
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Text style={bwStyles.label}>Código de verificación</Text>
            <TextInput
              style={[bwStyles.input, { textAlign: 'center', letterSpacing: 4 }]}
              value={codigo}
              onChangeText={setCodigo}
              placeholder="A7K9M2"
              placeholderTextColor="#969BA2"
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={6}
            />

            <TouchableOpacity
              style={bwStyles.primaryButton}
              onPress={manejarVerificar}
              disabled={cargando}
            >
              {cargando ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={bwStyles.primaryButtonText}>Verificar y continuar</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={bwStyles.secondaryButton}
              onPress={manejarReenviar}
              disabled={cargando}
            >
              <Text style={bwStyles.secondaryButtonText}>Reenviar código</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={bwStyles.linkButton}
              onPress={() => {
                setPaso('registro');
                setMensaje('');
              }}
              disabled={cargando}
            >
              <Text style={bwStyles.linkText}>Cambiar datos de registro</Text>
            </TouchableOpacity>
          </>
        )}

        {mensaje ? (
          <View style={bwStyles.messageBox}>
            <Text style={bwStyles.text}>{mensaje}</Text>
          </View>
        ) : null}

        <TouchableOpacity
          style={bwStyles.linkButton}
          onPress={() => router.replace('/login')}
          disabled={cargando}
        >
          <Text style={bwStyles.linkText}>Volver a iniciar sesión</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}
