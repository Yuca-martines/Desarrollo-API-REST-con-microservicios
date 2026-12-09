import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { obtenerPerfil } from '../services/backendApi';

const TOKEN_STORAGE_KEY = 'auth_jwt_token';
const USER_STORAGE_KEY = 'auth_user_data';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let active = true;
    async function restoreSession() {
      try {
        const [savedToken, savedUser] = await Promise.all([
          AsyncStorage.getItem(TOKEN_STORAGE_KEY),
          AsyncStorage.getItem(USER_STORAGE_KEY),
        ]);
        if (active && savedToken) {
          setToken(savedToken);
          if (savedUser) {
            setUsuario(JSON.parse(savedUser));
          }
        }
      } catch (_) {
        // Ignora errores de almacenamiento al iniciar
      } finally {
        if (active) setCargando(false);
      }
    }
    restoreSession();
    return () => {
      active = false;
    };
  }, []);

  async function iniciarSesion(nuevoToken, cuenta) {
    await AsyncStorage.setItem(TOKEN_STORAGE_KEY, nuevoToken);
    if (cuenta) {
      await AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(cuenta));
    }
    setToken(nuevoToken);
    setUsuario(cuenta || null);
  }

  async function cerrarSesion() {
    await AsyncStorage.multiRemove([TOKEN_STORAGE_KEY, USER_STORAGE_KEY]);
    setToken(null);
    setUsuario(null);
  }

  async function refrescarPerfil() {
    if (!token) return null;
    const data = await obtenerPerfil(token);
    if (data?.cuenta) {
      await AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(data.cuenta));
      setUsuario(data.cuenta);
      return data.cuenta;
    }
    return null;
  }

  return (
    <AuthContext.Provider
      value={{
        token,
        usuario,
        cargando,
        iniciarSesion,
        cerrarSesion,
        refrescarPerfil,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe usarse dentro de AuthProvider');
  }
  return ctx;
}
