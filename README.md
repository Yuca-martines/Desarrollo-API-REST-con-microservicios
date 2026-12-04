# Microservicio de Autenticación (`srv-autenticacion`)

Microservicio encargado del registro de cuentas, verificación de correo electrónico mediante **EmailJS**, inicio de sesión con **correo/contraseña**, **Google OAuth 2.0**, **Facebook OAuth 2.0**, y emisión/verificación de **JWT (HS256)**.

---

## Arquitectura por capas

```text
src/
├── config/          # Variables de entorno y Singleton de conexión PostgreSQL (Supabase)
├── errors/          # Clases de error de dominio (AppError y subclases HTTP)
├── models/          # Entidades encapsuladas con campos privados (#)
├── patterns/        # Patrones de diseño implementados (Strategy, Factory, Adapter, Observer, Chain)
├── repositories/    # Consultas SQL parametrizadas sobre el esquema authentication
├── services/        # Lógica de negocio (registro, verificación, login, OAuth, JWT)
├── middlewares/     # Verificación JWT y manejador centralizado de errores
├── controllers/     # Controladores HTTP (sin SQL)
├── routes/          # Rutas Express (/api/auth)
├── utils/           # Logger Singleton y utilidades criptográficas
├── app.js           # Configuración de Express, CORS y rutas
└── server.js        # Arranque del servidor en PORT / SERVER_PORT
```

---

## Patrones de diseño aplicados

| Patrón | Servicio y archivo | Problema que resuelve | Justificación |
| :--- | :--- | :--- | :--- |
| **Singleton** | `srv-autenticacion` — `src/config/database.js`, `src/utils/logger.js` | Evitar múltiples pools de conexiones hacia Supabase y unificar el registro de eventos. | Garantiza una única instancia compartida de `pg.Pool` y de `Logger` en todo el proceso. |
| **Strategy** | `srv-autenticacion` — `src/patterns/auth-strategy/*.js` | Soportar múltiples métodos de ingreso (correo, Google, Facebook) sin condicionales gigantes en el servicio. | Cada método encapsula su flujo de autenticación detrás de un contrato común (`autenticar()`). |
| **Factory Method** | `srv-autenticacion` — `src/patterns/auth-strategy/auth-strategy.factory.js` | Centralizar la creación de la estrategia adecuada según el proveedor solicitado. | Desacopla los servicios de las clases concretas de cada estrategia. |
| **Adapter** | `srv-autenticacion` — `src/patterns/oauth-adapter.js` | Unificar las respuestas heterogéneas de Google (`sub`, `email`) y Facebook (`id`, `email`). | Permite que `OAuthService` trabaje con un DTO uniforme `{ proveedor, proveedorUid, correo, nombre }`. |
| **Repository** | `srv-autenticacion` — `src/repositories/*.js` | Aislar las sentencias SQL parametrizadas del esquema `authentication` fuera de servicios y controladores. | Mantiene la separación estricta de capas y facilita pruebas y mantenimiento. |
| **Observer** | `srv-autenticacion` — `src/patterns/event-bus.js`, `src/patterns/verification-email.observer.js` | Desacoplar el registro/reenvío del envío asíncrono de correo con `@emailjs/nodejs`. | Permite manejar fallos de EmailJS sin detener el servicio ni acoplar la lógica de correo al registro. |
| **Chain of Responsibility** | `srv-autenticacion` — `src/patterns/validation-chain.js` | Encadenar validaciones reutilizables de entrada (obligatorios, correo, clave fuerte, longitudes). | Acumula todos los errores de campo en `detalles` para responder `400` de forma consistente. |

---

## Endpoints

| Método | Ruta | Protección | Entrada | Respuesta esperada |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/` | Pública | — | `200` confirmando que el servicio está activo |
| `POST` | `/api/auth/registro` | Pública | `correo`, `password`, `nombre` (`metodoVerificacion` opcional: `codigo` \| `enlace`) | `201` con estado de envío de correo (`409` si correo duplicado) |
| `POST` | `/api/auth/verificar` | Pública | `correo`, `codigo` | `200` si es válido (`400` si inválido, usado, expirado o >5 intentos) |
| `GET` | `/api/auth/verificar` | Pública | `?token=...` | `200` si el enlace es válido (`400` si inválido, usado o expirado) |
| `POST` | `/api/auth/reenviar-verificacion` | Pública | `correo` (`metodoVerificacion` opcional) | `200` anulando verificaciones previas |
| `POST` | `/api/auth/login` | Pública | `correo`, `password` | `200` con JWT (`401` credenciales inválidas, `403` sin verificar) |
| `GET` | `/api/auth/google` | Pública | — | `302` redirección a Google OAuth 2.0 |
| `GET` | `/api/auth/google/callback` | Pública | `code`, `state` | `302` a `APP_REDIRECT_URL?codigo=...` (código de un solo uso, máx. 5 min) |
| `GET` | `/api/auth/facebook` | Pública | — | `302` redirección a Facebook OAuth 2.0 |
| `GET` | `/api/auth/facebook/callback` | Pública | `code`, `state` | `302` a `APP_REDIRECT_URL?codigo=...` (código de un solo uso, máx. 5 min) |
| `POST` | `/api/auth/oauth/token` | Pública | `codigo` | `200` con JWT (`401` si inválido, usado o expirado) |
| `GET` | `/api/auth/oauth/resultado` | Pública | `?codigo=...` | `200` mostrando el código recibido y prueba desde navegador |
| `GET` | `/api/auth/perfil` | Bearer JWT | Header `Authorization: Bearer <token>` | `200` con datos de la cuenta sin secretos (`401` si falta o es inválido) |

---

## Instalación y ejecución local

```bash
npm install
cp .env.example .env
# Configura las variables en .env (o usa el .env en la raíz del proyecto padre)
npm start
```

### Variables de entorno requeridas en Render

Crea un Web Service conectado a la rama `srv-autenticacion` (Build Command: `npm install`, Start Command: `npm start`, sin cambiar Root Directory) y agrega:

- `DB_SUPABASE`: cadena de conexión del Session Pooler de Supabase (puerto `5432`).
- `DB_SSL`: `true`
- `JWT_SECRET`: secreto compartido con `srv-gestion` y `srv-reportes`.
- `JWT_EXPIRES_IN`: por ejemplo `24h`.
- `CORS_ORIGIN`: `*` o lista separada por comas.
- `BASE_URL`: URL pública HTTPS del servicio en Render.
- `APP_REDIRECT_URL`: en pruebas `${BASE_URL}/api/auth/oauth/resultado` (en la app móvil, el deep link `miapp://auth`).
- `EMAILJS_SERVICE_ID`, `EMAILJS_TEMPLATE_ID`, `EMAILJS_PUBLIC_KEY`, `EMAILJS_PRIVATE_KEY`.
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL`.
- `FACEBOOK_CLIENT_ID`, `FACEBOOK_CLIENT_SECRET`, `FACEBOOK_CALLBACK_URL`.
