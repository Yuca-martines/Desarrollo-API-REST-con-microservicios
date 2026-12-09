import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import DateField from '../../components/utils/DateField';
import {
  actualizarPerfilSocial,
  actualizarRedSocial,
  actualizarTelefono,
  actualizarUsuario,
  crearPerfilSocial,
  crearRedSocial,
  crearTelefono,
  crearUsuario,
  eliminarPerfilSocial,
  eliminarRedSocial,
  eliminarTelefono,
  eliminarUsuario,
  listarRedesSociales,
  listarUsuarios,
} from '../services/backendApi';
import { useAuth } from '../providers/authContext';
import { bwStyles } from '../../components/utils/bwStyles';

const TIPOS_TELEFONO = ['Celular', 'Fijo', 'Trabajo', 'Otro'];

export function GestionModule() {
  const router = useRouter();
  const { token, cerrarSesion } = useAuth();

  const [vista, setVista] = useState('personas'); // 'personas' | 'redes'
  const [cargando, setCargando] = useState(false);
  const [mensaje, setMensaje] = useState('');

  const [personas, setPersonas] = useState([]);
  const [redes, setRedes] = useState([]);
  const [modalPersonaVisible, setModalPersonaVisible] = useState(false);

  // Formulario Persona
  const [editPersonaId, setEditPersonaId] = useState(null);
  const [nombre, setNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [fechaNacimiento, setFechaNacimiento] = useState('');
  const [ciudad, setCiudad] = useState('');

  // Persona expandida para teléfonos y perfiles
  const [personaActivaId, setPersonaActivaId] = useState(null);

  // Formulario Teléfono
  const [editTelefonoId, setEditTelefonoId] = useState(null);
  const [telNumero, setTelNumero] = useState('');
  const [telTipo, setTelTipo] = useState('Celular');
  const [telActivo, setTelActivo] = useState(true);

  // Formulario Perfil Social
  const [editPerfilRedId, setEditPerfilRedId] = useState(null);
  const [perfilRedId, setPerfilRedId] = useState(null);
  const [perfilUrl, setPerfilUrl] = useState('https://');

  // Formulario Red Social
  const [editRedId, setEditRedId] = useState(null);
  const [redNombre, setRedNombre] = useState('');

  const manejarError = useCallback(
    async (error) => {
      if (error?.status === 401) {
        await cerrarSesion();
        router.replace('/login');
        return;
      }
      setMensaje(error?.message || 'Error en la operación');
    },
    [cerrarSesion, router]
  );

  const cargarTodo = useCallback(async () => {
    if (!token) return;
    setCargando(true);
    try {
      const [resUsuarios, resRedes] = await Promise.all([
        listarUsuarios(token),
        listarRedesSociales(token),
      ]);
      const listaPersonas = resUsuarios?.usuarios || [];
      const listaRedes = resRedes?.redes_sociales || [];
      setPersonas(listaPersonas);
      setRedes(listaRedes);
      if (listaRedes.length > 0 && !perfilRedId) {
        setPerfilRedId(listaRedes[0].id);
      }
    } catch (error) {
      await manejarError(error);
    } finally {
      setCargando(false);
    }
  }, [token, perfilRedId, manejarError]);

  useEffect(() => {
    if (!token) {
      router.replace('/login');
      return;
    }
    cargarTodo();
  }, [token, cargarTodo, router]);

  function limpiarFormPersona() {
    setEditPersonaId(null);
    setNombre('');
    setApellido('');
    setFechaNacimiento('');
    setCiudad('');
    setModalPersonaVisible(false);
  }

  async function guardarPersona() {
    setMensaje('');
    if (!nombre.trim() || !apellido.trim() || !fechaNacimiento.trim() || !ciudad.trim()) {
      setMensaje('Completa nombre, apellido, fecha de nacimiento y ciudad.');
      return;
    }

    setCargando(true);
    try {
      const payload = {
        nombre: nombre.trim(),
        apellido: apellido.trim(),
        fecha_nacimiento: fechaNacimiento.trim(),
        ciudad: ciudad.trim(),
      };
      if (editPersonaId) {
        await actualizarUsuario(token, editPersonaId, payload);
        setMensaje('Persona actualizada.');
      } else {
        await crearUsuario(token, payload);
        setMensaje('Persona creada.');
      }
      limpiarFormPersona();
      await cargarTodo();
    } catch (error) {
      await manejarError(error);
    } finally {
      setCargando(false);
    }
  }

  function seleccionarEdicionPersona(p) {
    setMensaje('');
    setEditPersonaId(p.id);
    setNombre(p.nombre || '');
    setApellido(p.apellido || '');
    setFechaNacimiento(p.fecha_nacimiento || '');
    setCiudad(p.ciudad || '');
    setModalPersonaVisible(true);
  }

  async function borrarPersona(id) {
    setMensaje('');
    setCargando(true);
    try {
      await eliminarUsuario(token, id);
      if (personaActivaId === id) setPersonaActivaId(null);
      if (editPersonaId === id) limpiarFormPersona();
      setMensaje('Persona desactivada (borrado lógico).');
      await cargarTodo();
    } catch (error) {
      await manejarError(error);
    } finally {
      setCargando(false);
    }
  }

  function limpiarFormTelefono() {
    setEditTelefonoId(null);
    setTelNumero('');
    setTelTipo('Celular');
    setTelActivo(true);
  }

  async function guardarTelefono(usuarioId) {
    setMensaje('');
    if (!telNumero.trim()) {
      setMensaje('Ingresa el número telefónico.');
      return;
    }
    setCargando(true);
    try {
      if (editTelefonoId) {
        await actualizarTelefono(token, editTelefonoId, {
          numero: telNumero.trim(),
          tipo: telTipo,
          activo: telActivo,
        });
        setMensaje('Teléfono actualizado.');
      } else {
        await crearTelefono(token, {
          usuario_id: usuarioId,
          numero: telNumero.trim(),
          tipo: telTipo,
          activo: telActivo,
        });
        setMensaje('Teléfono agregado.');
      }
      limpiarFormTelefono();
      await cargarTodo();
    } catch (error) {
      await manejarError(error);
    } finally {
      setCargando(false);
    }
  }

  async function alternarActivoTelefono(tel) {
    setMensaje('');
    setCargando(true);
    try {
      await actualizarTelefono(token, tel.id, {
        numero: tel.numero,
        tipo: tel.tipo,
        activo: !tel.activo,
      });
      await cargarTodo();
    } catch (error) {
      await manejarError(error);
    } finally {
      setCargando(false);
    }
  }

  async function borrarTelefono(id) {
    setMensaje('');
    setCargando(true);
    try {
      await eliminarTelefono(token, id);
      if (editTelefonoId === id) limpiarFormTelefono();
      setMensaje('Teléfono eliminado.');
      await cargarTodo();
    } catch (error) {
      await manejarError(error);
    } finally {
      setCargando(false);
    }
  }

  function limpiarFormPerfil() {
    setEditPerfilRedId(null);
    setPerfilUrl('https://');
    if (redes.length > 0) {
      setPerfilRedId(redes[0].id);
    }
  }

  async function guardarPerfil(usuarioId) {
    setMensaje('');
    const targetRedId = editPerfilRedId || perfilRedId;
    if (!targetRedId || !perfilUrl.trim() || perfilUrl.trim() === 'https://') {
      setMensaje('Selecciona una red social e ingresa la URL del perfil.');
      return;
    }
    setCargando(true);
    try {
      if (editPerfilRedId) {
        await actualizarPerfilSocial(token, editPerfilRedId, usuarioId, {
          url_perfil: perfilUrl.trim(),
        });
        setMensaje('Perfil social actualizado.');
      } else {
        await crearPerfilSocial(token, {
          usuario_id: usuarioId,
          red_social_id: targetRedId,
          url_perfil: perfilUrl.trim(),
        });
        setMensaje('Perfil social agregado.');
      }
      limpiarFormPerfil();
      await cargarTodo();
    } catch (error) {
      await manejarError(error);
    } finally {
      setCargando(false);
    }
  }

  async function borrarPerfil(redSocialId, usuarioId) {
    setMensaje('');
    setCargando(true);
    try {
      await eliminarPerfilSocial(token, redSocialId, usuarioId);
      if (editPerfilRedId === redSocialId) limpiarFormPerfil();
      setMensaje('Perfil social eliminado.');
      await cargarTodo();
    } catch (error) {
      await manejarError(error);
    } finally {
      setCargando(false);
    }
  }

  async function guardarRed() {
    setMensaje('');
    if (!redNombre.trim()) {
      setMensaje('Ingresa el nombre de la red social.');
      return;
    }
    setCargando(true);
    try {
      if (editRedId) {
        await actualizarRedSocial(token, editRedId, { nombre: redNombre.trim() });
        setMensaje('Red social actualizada.');
      } else {
        await crearRedSocial(token, { nombre: redNombre.trim() });
        setMensaje('Red social creada.');
      }
      setEditRedId(null);
      setRedNombre('');
      await cargarTodo();
    } catch (error) {
      await manejarError(error);
    } finally {
      setCargando(false);
    }
  }

  async function borrarRed(id) {
    setMensaje('');
    setCargando(true);
    try {
      await eliminarRedSocial(token, id);
      if (editRedId === id) {
        setEditRedId(null);
        setRedNombre('');
      }
      setMensaje('Red social eliminada.');
      await cargarTodo();
    } catch (error) {
      await manejarError(error);
    } finally {
      setCargando(false);
    }
  }

  return (
    <View style={bwStyles.screen}>
      <ScrollView
        style={bwStyles.screen}
        contentContainerStyle={[bwStyles.container, { paddingBottom: 100 }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={bwStyles.rowBetween}>
          <View>
            <Text style={bwStyles.title}>Gestión de personal</Text>
            <Text style={bwStyles.text}>
              {personas.length} {personas.length === 1 ? 'persona registrada' : 'personas registradas'}
            </Text>
          </View>
          <TouchableOpacity
            style={bwStyles.smallButton}
            onPress={cargarTodo}
            disabled={cargando}
          >
            <Text style={bwStyles.smallButtonText}>Actualizar</Text>
          </TouchableOpacity>
        </View>

      <View style={[bwStyles.row, { marginBottom: 12 }]}>
        <TouchableOpacity
          style={vista === 'personas' ? bwStyles.smallButtonDark : bwStyles.smallButton}
          onPress={() => setVista('personas')}
        >
          <Text
            style={
              vista === 'personas' ? bwStyles.smallButtonDarkText : bwStyles.smallButtonText
            }
          >
            Personas ({personas.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={vista === 'redes' ? bwStyles.smallButtonDark : bwStyles.smallButton}
          onPress={() => setVista('redes')}
        >
          <Text
            style={vista === 'redes' ? bwStyles.smallButtonDarkText : bwStyles.smallButtonText}
          >
            Redes sociales ({redes.length})
          </Text>
        </TouchableOpacity>
      </View>

      {cargando ? <ActivityIndicator color="#25282C" style={{ marginVertical: 8 }} /> : null}

      {mensaje ? (
        <View style={bwStyles.messageBox}>
          <Text style={bwStyles.text}>{mensaje}</Text>
        </View>
      ) : null}

      {vista === 'personas' ? (
        <View>
          {personas.length === 0 ? (
            <Text style={bwStyles.text}>No hay personas activas registradas.</Text>
          ) : (
            personas.map((persona) => {
              const abierta = personaActivaId === persona.id;
              const telefonos = persona.telefonos || [];
              const perfiles = persona.perfiles_sociales || [];

              return (
                <View key={persona.id} style={bwStyles.card}>
                  <Text style={bwStyles.subtitle}>{persona.nombre_completo}</Text>
                  <Text style={bwStyles.text}>
                    Nacimiento: {persona.fecha_nacimiento} | Edad: {persona.edad} años | Ciudad:{' '}
                    {persona.ciudad}
                  </Text>
                  <Text style={bwStyles.text}>
                    Teléfonos: {telefonos.length} | Perfiles sociales: {perfiles.length}
                  </Text>

                  <View style={bwStyles.row}>
                    <TouchableOpacity
                      style={bwStyles.smallButton}
                      onPress={() => seleccionarEdicionPersona(persona)}
                    >
                      <Text style={bwStyles.smallButtonText}>Editar</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={bwStyles.smallButton}
                      onPress={() => borrarPersona(persona.id)}
                    >
                      <Text style={bwStyles.smallButtonText}>Eliminar</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={abierta ? bwStyles.smallButtonDark : bwStyles.smallButton}
                      onPress={() => {
                        setPersonaActivaId(abierta ? null : persona.id);
                        limpiarFormTelefono();
                        limpiarFormPerfil();
                      }}
                    >
                      <Text
                        style={
                          abierta ? bwStyles.smallButtonDarkText : bwStyles.smallButtonText
                        }
                      >
                        {abierta ? 'Ocultar detalle' : 'Teléfonos y perfiles'}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {abierta ? (
                    <View style={{ marginTop: 12 }}>
                      <View style={bwStyles.divider} />
                      <Text style={bwStyles.subtitle}>Teléfonos</Text>

                      {telefonos.length === 0 ? (
                        <Text style={bwStyles.text}>Sin registros</Text>
                      ) : (
                        telefonos.map((tel) => (
                          <View key={tel.id} style={{ marginBottom: 8 }}>
                            <Text style={bwStyles.text}>
                              {tel.numero} — {tel.tipo} ({tel.activo ? 'Activo' : 'Inactivo'})
                            </Text>
                            <View style={bwStyles.row}>
                              <TouchableOpacity
                                style={bwStyles.smallButton}
                                onPress={() => {
                                  setEditTelefonoId(tel.id);
                                  setTelNumero(tel.numero);
                                  setTelTipo(tel.tipo);
                                  setTelActivo(Boolean(tel.activo));
                                }}
                              >
                                <Text style={bwStyles.smallButtonText}>Editar</Text>
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={bwStyles.smallButton}
                                onPress={() => alternarActivoTelefono(tel)}
                              >
                                <Text style={bwStyles.smallButtonText}>
                                  {tel.activo ? 'Desactivar' : 'Activar'}
                                </Text>
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={bwStyles.smallButton}
                                onPress={() => borrarTelefono(tel.id)}
                              >
                                <Text style={bwStyles.smallButtonText}>Eliminar</Text>
                              </TouchableOpacity>
                            </View>
                          </View>
                        ))
                      )}

                      <Text style={bwStyles.label}>
                        {editTelefonoId ? 'Editar teléfono' : 'Nuevo teléfono'}
                      </Text>
                      <TextInput
                        style={bwStyles.input}
                        value={telNumero}
                        onChangeText={setTelNumero}
                        placeholder="+573001234567"
                        placeholderTextColor="#969BA2"
                        keyboardType="phone-pad"
                      />

                      <View style={bwStyles.row}>
                        {TIPOS_TELEFONO.map((tipo) => (
                          <TouchableOpacity
                            key={tipo}
                            style={
                              telTipo === tipo ? bwStyles.smallButtonDark : bwStyles.smallButton
                            }
                            onPress={() => setTelTipo(tipo)}
                          >
                            <Text
                              style={
                                telTipo === tipo
                                  ? bwStyles.smallButtonDarkText
                                  : bwStyles.smallButtonText
                              }
                            >
                              {tipo}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>

                      <TouchableOpacity
                        style={bwStyles.primaryButton}
                        onPress={() => guardarTelefono(persona.id)}
                      >
                        <Text style={bwStyles.primaryButtonText}>
                          {editTelefonoId ? 'Guardar teléfono' : 'Agregar teléfono'}
                        </Text>
                      </TouchableOpacity>
                      {editTelefonoId ? (
                        <TouchableOpacity
                          style={bwStyles.secondaryButton}
                          onPress={limpiarFormTelefono}
                        >
                          <Text style={bwStyles.secondaryButtonText}>Cancelar</Text>
                        </TouchableOpacity>
                      ) : null}

                      <View style={bwStyles.divider} />
                      <Text style={bwStyles.subtitle}>Perfiles sociales</Text>

                      {perfiles.length === 0 ? (
                        <Text style={bwStyles.text}>Sin registros</Text>
                      ) : (
                        perfiles.map((perf) => (
                          <View
                            key={`${perf.red_social_id}-${perf.usuario_id}`}
                            style={{ marginBottom: 8 }}
                          >
                            <Text style={bwStyles.text}>
                              {perf.red_social || `Red #${perf.red_social_id}`}:{' '}
                              {perf.url_perfil}
                            </Text>
                            <View style={bwStyles.row}>
                              <TouchableOpacity
                                style={bwStyles.smallButton}
                                onPress={() => {
                                  setEditPerfilRedId(perf.red_social_id);
                                  setPerfilRedId(perf.red_social_id);
                                  setPerfilUrl(perf.url_perfil);
                                }}
                              >
                                <Text style={bwStyles.smallButtonText}>Editar URL</Text>
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={bwStyles.smallButton}
                                onPress={() =>
                                  borrarPerfil(perf.red_social_id, perf.usuario_id)
                                }
                              >
                                <Text style={bwStyles.smallButtonText}>Eliminar</Text>
                              </TouchableOpacity>
                            </View>
                          </View>
                        ))
                      )}

                      {redes.length === 0 ? (
                        <Text style={bwStyles.text}>
                          Crea primero una red social en la pestaña "Redes sociales".
                        </Text>
                      ) : (
                        <View>
                          <Text style={bwStyles.label}>
                            {editPerfilRedId ? 'Editar URL de perfil' : 'Agregar perfil social'}
                          </Text>

                          {!editPerfilRedId ? (
                            <View style={[bwStyles.row, { marginBottom: 8 }]}>
                              {redes.map((r) => (
                                <TouchableOpacity
                                  key={r.id}
                                  style={
                                    perfilRedId === r.id
                                      ? bwStyles.smallButtonDark
                                      : bwStyles.smallButton
                                  }
                                  onPress={() => setPerfilRedId(r.id)}
                                >
                                  <Text
                                    style={
                                      perfilRedId === r.id
                                        ? bwStyles.smallButtonDarkText
                                        : bwStyles.smallButtonText
                                    }
                                  >
                                    {r.nombre}
                                  </Text>
                                </TouchableOpacity>
                              ))}
                            </View>
                          ) : null}

                          <TextInput
                            style={bwStyles.input}
                            value={perfilUrl}
                            onChangeText={setPerfilUrl}
                            placeholder="perfil.com/usuario"
                            placeholderTextColor="#969BA2"
                            autoCapitalize="none"
                          />

                          <TouchableOpacity
                            style={bwStyles.primaryButton}
                            onPress={() => guardarPerfil(persona.id)}
                          >
                            <Text style={bwStyles.primaryButtonText}>
                              {editPerfilRedId ? 'Guardar perfil' : 'Agregar perfil'}
                            </Text>
                          </TouchableOpacity>
                          {editPerfilRedId ? (
                            <TouchableOpacity
                              style={bwStyles.secondaryButton}
                              onPress={limpiarFormPerfil}
                            >
                              <Text style={bwStyles.secondaryButtonText}>Cancelar</Text>
                            </TouchableOpacity>
                          ) : null}
                        </View>
                      )}
                    </View>
                  ) : null}
                </View>
              );
            })
          )}
        </View>
      ) : (
        <View>
          <View style={bwStyles.card}>
            <Text style={bwStyles.subtitle}>
              {editRedId ? `Editar red social #${editRedId}` : 'Nueva red social'}
            </Text>

            <Text style={bwStyles.label}>Nombre</Text>
            <TextInput
              style={bwStyles.input}
              value={redNombre}
              onChangeText={setRedNombre}
              placeholder="LinkedIn, Instagram, GitHub..."
              placeholderTextColor="#969BA2"
            />

            <TouchableOpacity
              style={bwStyles.primaryButton}
              onPress={guardarRed}
              disabled={cargando}
            >
              <Text style={bwStyles.primaryButtonText}>
                {editRedId ? 'Guardar cambios' : 'Crear red social'}
              </Text>
            </TouchableOpacity>

            {editRedId ? (
              <TouchableOpacity
                style={bwStyles.secondaryButton}
                onPress={() => {
                  setEditRedId(null);
                  setRedNombre('');
                }}
              >
                <Text style={bwStyles.secondaryButtonText}>Cancelar edición</Text>
              </TouchableOpacity>
            ) : null}
          </View>

          {redes.length === 0 ? (
            <Text style={bwStyles.text}>No hay redes sociales registradas.</Text>
          ) : (
            redes.map((r) => (
              <View key={r.id} style={bwStyles.card}>
                <Text style={bwStyles.subtitle}>{r.nombre}</Text>
                <View style={bwStyles.row}>
                  <TouchableOpacity
                    style={bwStyles.smallButton}
                    onPress={() => {
                      setEditRedId(r.id);
                      setRedNombre(r.nombre);
                    }}
                  >
                    <Text style={bwStyles.smallButtonText}>Editar</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={bwStyles.smallButton}
                    onPress={() => borrarRed(r.id)}
                  >
                    <Text style={bwStyles.smallButtonText}>Eliminar</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </View>
      )}
      </ScrollView>

      <Modal
        visible={modalPersonaVisible}
        transparent
        animationType="slide"
        onRequestClose={limpiarFormPersona}
      >
        <KeyboardAvoidingView
          style={bwStyles.modalBackdrop}
          behavior="padding"
        >
          <View style={bwStyles.modalSheet}>
            <View style={bwStyles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={bwStyles.title}>
                  {editPersonaId ? 'Editar persona' : 'Agregar persona'}
                </Text>
                <Text style={bwStyles.text}>Completa la información básica.</Text>
              </View>
              <TouchableOpacity
                style={bwStyles.closeButton}
                onPress={limpiarFormPersona}
                accessibilityLabel="Cerrar formulario"
              >
                <Ionicons name="close" size={21} color="#42464D" />
              </TouchableOpacity>
            </View>

            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={bwStyles.label}>Nombre</Text>
              <TextInput
                style={bwStyles.input}
                value={nombre}
                onChangeText={setNombre}
                placeholder="Nombre"
                placeholderTextColor="#969BA2"
              />

              <Text style={bwStyles.label}>Apellido</Text>
              <TextInput
                style={bwStyles.input}
                value={apellido}
                onChangeText={setApellido}
                placeholder="Apellido"
                placeholderTextColor="#969BA2"
              />

              <Text style={bwStyles.label}>Fecha de nacimiento</Text>
              <DateField
                value={fechaNacimiento}
                onChange={setFechaNacimiento}
              />

              <Text style={bwStyles.label}>Ciudad</Text>
              <TextInput
                style={bwStyles.input}
                value={ciudad}
                onChangeText={setCiudad}
                placeholder="Ciudad"
                placeholderTextColor="#969BA2"
              />
            </ScrollView>

            {mensaje ? (
              <View style={bwStyles.messageBox}>
                <Text style={bwStyles.text}>{mensaje}</Text>
              </View>
            ) : null}

            <View style={bwStyles.modalFooter}>
              <TouchableOpacity
                style={bwStyles.primaryButton}
                onPress={guardarPersona}
                disabled={cargando}
              >
                {cargando ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={bwStyles.primaryButtonText}>
                    {editPersonaId ? 'Guardar cambios' : 'Guardar persona'}
                  </Text>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={bwStyles.secondaryButton}
                onPress={limpiarFormPersona}
                disabled={cargando}
              >
                <Text style={bwStyles.secondaryButtonText}>Cancelar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <TouchableOpacity
        style={[
          bwStyles.floatingButton,
          { display: vista === 'personas' ? 'flex' : 'none' },
        ]}
        onPress={() => {
          limpiarFormPersona();
          setMensaje('');
          setModalPersonaVisible(true);
        }}
        disabled={cargando}
        accessibilityLabel="Agregar persona"
      >
        <Ionicons name="add" size={30} color="#FFFFFF" />
      </TouchableOpacity>
    </View>
  );
}
