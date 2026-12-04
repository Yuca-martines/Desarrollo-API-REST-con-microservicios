# Desarrollo de API REST con Microservicios (Gestión de Personal)

Backend desarrollado en **Node.js (v24 / >= 20.12)** y **Express**, dividido en **tres microservicios independientes**, alojados cada uno en su propia rama y carpeta, con **PostgreSQL en Supabase** (esquemas `authentication` y `personal_management`), validación estricta en servidor, encapsulamiento mediante campos privados (`#`), manejo centralizado de errores y generación de reportes PDF con `pdfkit`.

---

## 1. Arquitectura general y ramas

| Microservicio | Rama | Carpeta | Puerto local | Base de datos / Esquema | Responsabilidad |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Autenticación** | `srv-autenticacion` | `Autenticacion/` | `3001` | Supabase (`authentication`) | Registro, verificación de correo (`@emailjs/nodejs`), login con correo/Google/Facebook, emisión y firma de JWT (HS256). |
| **Gestión de personal** | `srv-gestion` | `Gestion/` | `3000` | Supabase (`personal_management`) | CRUD completo de personas (`USUARIO`), teléfonos (`TELEFONO`), redes sociales (`RED_SOCIAL`) y perfiles (`PERFIL_SOCIAL`). Verifica JWT por sí mismo. |
| **Reportes** | `srv-reportes` | `Reportes/` | `3002` | Sin base propia (HTTPS a Gestión) | Verifica JWT, consulta a Gestión por HTTPS reenviando el token y genera el PDF con `pdfkit`. |
| **Documentación y contratos** | `main` | Raíz | — | — | README general y colección de Postman (`postman/`). No se despliega. |

```text
Cliente (React Native / Postman)
   ├──► srv-autenticacion (3001) ──► Supabase (authentication) + EmailJS + Google/Facebook OAuth
   ├──► srv-gestion (3000)       ──► Supabase (personal_management) [verifica JWT]
   └──► srv-reportes (3002)      ──► HTTPS + JWT ──► srv-gestion    [verifica JWT + PDFKit]
```

---

## 2. Patrones de diseño implementados

| Patrón | Servicio y archivo | Problema que resuelve | Justificación |
| :--- | :--- | :--- | :--- |
| **Singleton** | `srv-autenticacion` (`Autenticacion/src/config/database.js`, `utils/logger.js`)<br>`srv-gestion` (`Gestion/src/config/database.js`, `utils/logger.js`)<br>`srv-reportes` (`Reportes/src/utils/logger.js`) | Evitar múltiples pools de conexiones hacia Supabase y unificar el logging estructurado. | Garantiza una única instancia compartida de `pg.Pool` y `Logger` por servicio. |
| **Strategy** | `srv-autenticacion` (`Autenticacion/src/patterns/auth-strategy/*.js`) | Soportar múltiples métodos de ingreso (correo, Google, Facebook) sin acoplar condicionales en el servicio. | Cada proveedor implementa el contrato común `autenticar()`. |
| **Factory Method** | `srv-autenticacion` (`Autenticacion/src/patterns/auth-strategy/auth-strategy.factory.js`)<br>`srv-reportes` (`Reportes/src/patterns/report-generator.factory.js`) | Instanciar la estrategia de login o el generador de reporte adecuado en tiempo de ejecución. | Desacopla los servicios y fachadas de las implementaciones concretas. |
| **Adapter** | `srv-autenticacion` (`Autenticacion/src/patterns/oauth-adapter.js`)<br>`srv-gestion` (`Gestion/src/patterns/persona-dto.adapter.js`)<br>`srv-reportes` (`Reportes/src/patterns/reporte-data.adapter.js`) | Normalizar payloads externos heterogéneos (Google/Facebook, camelCase/snake_case, JSON de Gestión). | Permite que los servicios trabajen con DTOs y entidades uniformes. |
| **Repository** | `srv-autenticacion` (`Autenticacion/src/repositories/*.js`)<br>`srv-gestion` (`Gestion/src/repositories/*.js`) | Aislar todas las sentencias SQL parametrizadas fuera de controladores y servicios. | Mantiene la separación por capas (`rutas → middleware → controladores → services → modelos`). |
| **Observer** | `srv-autenticacion` (`Autenticacion/src/patterns/event-bus.js`, `verification-email.observer.js`) | Desacoplar el registro/reenvío del envío de correo vía `@emailjs/nodejs`. | Si EmailJS falla o agota cuota, el servicio informa el detalle sin detener la petición. |
| **Chain of Responsibility** | `srv-autenticacion` (`Autenticacion/src/patterns/validation-chain.js`)<br>`srv-gestion` (`Gestion/src/patterns/validation-chain.js`) | Encadenar reglas de validación reutilizables antes de ejecutar la lógica de negocio. | Reúne todos los errores por campo en `detalles` para responder `400`. |
| **Facade** | `srv-gestion` (`Gestion/src/patterns/persona-detalle.facade.js`)<br>`srv-reportes` (`Reportes/src/patterns/reporte.facade.js`) | Orquestar múltiples consultas/pasos en una interfaz simple (`obtenerPersonasCompletas()`, `generarReporte()`). | Evita consultas N+1 en Gestión y simplifica la generación de PDF en Reportes. |
| **Decorator** | `srv-reportes` (`Reportes/src/patterns/http-client.decorator.js`) | Agregar reintentos y medición de tiempos a las llamadas HTTP hacia `srv-gestion`. | Protege frente a cold starts (~60s) del plan gratuito de Render sin ensuciar el cliente base. |

---

## 3. Formato estándar de errores y códigos HTTP

Todos los microservicios responden errores en JSON con la misma estructura:

```json
{
  "error": "Mensaje descriptivo del error",
  "detalles": []
}
```

- `200` / `201`: Operación exitosa / recurso creado.
- `400`: Datos inválidos o referencia inexistente.
- `401`: Token faltante, inválido, expirado o credenciales incorrectas.
- `403`: Cuenta con credenciales válidas pero sin verificar.
- `404`: Registro o ruta inexistente.
- `409`: Correo duplicado, perfil repetido en la misma red social o red social con perfiles asociados.
- `500`: Error interno controlado (sin exponer traza ni SQL).
- `502` / `503`: Servicio dependiente (`srv-gestion` o proveedor OAuth) no disponible o con fallo.

---

## 4. Contrato completo de endpoints

### A. Microservicio de Autenticación (`srv-autenticacion` — puerto `3001`)

| Método y ruta | Protección | Entrada | Respuesta esperada |
| :--- | :--- | :--- | :--- |
| `GET /` | Pública | — | `200` estado activo |
| `POST /api/auth/registro` | Pública | `correo`, `password`, `nombre` (`metodoVerificacion` opcional) | `201` cuenta creada y estado de envío EmailJS (`409` si duplicado) |
| `POST /api/auth/verificar` | Pública | `correo`, `codigo` | `200` cuenta verificada (`400` inválido, usado, expirado o >5 intentos) |
| `GET /api/auth/verificar` | Pública | `?token=...` | `200` cuenta verificada (`400` inválido, usado o expirado) |
| `POST /api/auth/reenviar-verificacion` | Pública | `correo` | `200` anulando verificaciones previas |
| `POST /api/auth/login` | Pública | `correo`, `password` | `200` con JWT HS256 (`401` credenciales inválidas, `403` sin verificar) |
| `GET /api/auth/google` | Pública | — | `302` redirección a Google OAuth 2.0 |
| `GET /api/auth/google/callback` | Pública | `code`, `state` | `302` a `APP_REDIRECT_URL?codigo=...` (máx. 5 min) |
| `GET /api/auth/facebook` | Pública | — | `302` redirección a Facebook OAuth 2.0 |
| `GET /api/auth/facebook/callback` | Pública | `code`, `state` | `302` a `APP_REDIRECT_URL?codigo=...` (máx. 5 min) |
| `POST /api/auth/oauth/token` | Pública | `codigo` | `200` con JWT (`401` si inválido, usado o expirado) |
| `GET /api/auth/oauth/resultado` | Pública | `?codigo=...` | `200` página/JSON de prueba con el código recibido |
| `GET /api/auth/perfil` | Bearer JWT | Header `Authorization` | `200` datos de la cuenta sin secretos (`401` si falta o es inválido) |

### B. Microservicio de Gestión de Personal (`srv-gestion` — puerto `3000`)

Todos los endpoints bajo `/api/*` requieren `Authorization: Bearer <token>`.

| Recurso | Método y ruta | Descripción |
| :--- | :--- | :--- |
| Salud | `GET /` | `200` estado activo (pública) |
| Personas | `GET /api/usuarios` | Lista personas activas (`estado = 1`) con edad, teléfonos y perfiles |
| Personas | `GET /api/usuarios/completo` | Alias con lista consolidada de personas activas y relaciones |
| Personas | `GET /api/usuarios/:id` | Detalle de persona activa con sus teléfonos y perfiles |
| Personas | `POST /api/usuarios` | Crea persona (edad calculada en servidor) |
| Personas | `PUT /api/usuarios/:id` | Actualiza persona activa |
| Personas | `DELETE /api/usuarios/:id` | Borrado lógico (`estado = 0`) |
| Teléfonos | `GET /api/telefonos` | Lista teléfonos de personas activas |
| Teléfonos | `GET /api/telefonos/usuario/:usuarioId` | Lista teléfonos de una persona activa |
| Teléfonos | `POST /api/telefonos` | Crea teléfono (`Celular`, `Fijo`, `Trabajo`, `Otro`) |
| Teléfonos | `PUT /api/telefonos/:id` | Actualiza teléfono |
| Teléfonos | `DELETE /api/telefonos/:id` | Elimina teléfono |
| Redes sociales | `GET /api/redes-sociales` | Lista catálogo de redes sociales |
| Redes sociales | `POST /api/redes-sociales` | Crea red social |
| Redes sociales | `PUT /api/redes-sociales/:id` | Actualiza red social |
| Redes sociales | `DELETE /api/redes-sociales/:id` | Elimina red social (`409` si tiene perfiles asociados) |
| Perfiles sociales | `GET /api/perfiles-sociales` | Lista perfiles de personas activas |
| Perfiles sociales | `GET /api/perfiles-sociales/usuario/:usuarioId` | Lista perfiles de una persona activa |
| Perfiles sociales | `POST /api/perfiles-sociales` | Crea perfil (`409` si la persona ya tiene esa red social) |
| Perfiles sociales | `PUT /api/perfiles-sociales/:redSocialId/:usuarioId` | Actualiza `url_perfil` |
| Perfiles sociales | `DELETE /api/perfiles-sociales/:redSocialId/:usuarioId` | Elimina perfil social |

### C. Microservicio de Reportes (`srv-reportes` — puerto `3002`)

| Método y ruta | Protección | Respuesta |
| :--- | :--- | :--- |
| `GET /` | Pública | `200` estado activo |
| `GET /api/reportes/personas` | Bearer JWT | `200` descarga PDF (`reporte_personas_AAAA-MM-DD.pdf`) generado con `pdfkit` (`npm install pdfkit`) |

---

## 5. Colección de Postman

Importa [postman/Microservicios_Personal.postman_collection.json](postman/Microservicios_Personal.postman_collection.json) en Postman y ajusta las variables de colección:
- `auth_url`: URL local o pública de `srv-autenticacion`
- `gestion_url`: URL local o pública de `srv-gestion`
- `reportes_url`: URL local o pública de `srv-reportes`
- `token`: se guarda automáticamente al ejecutar **Login** o **OAuth - Intercambiar código por JWT**

---

## 6. Despliegue en Render (3 Web Services independientes)

Crea un **Web Service** por rama en Render con **Build Command**: `npm install` y **Start Command**: `npm start`:

1. **`srv-autenticacion`** → Rama `srv-autenticacion` → **Root Directory**: `Autenticacion`
2. **`srv-gestion`** → Rama `srv-gestion` → **Root Directory**: `Gestion`
3. **`srv-reportes`** → Rama `srv-reportes` → **Root Directory**: `Reportes`

Asegúrate de configurar el **mismo `JWT_SECRET`** en los tres servicios, usar el **Session Pooler de Supabase (puerto `5432`, `DB_SSL=true`)** en `Autenticacion` y `Gestion`, y apuntar `GESTION_SERVICE_URL` en `Reportes` a la URL HTTPS pública de `srv-gestion` en Render.
