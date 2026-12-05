# Administración de Personal — Backend con Microservicios

Backend en **Node.js + Express** pensado para ser consumido desde una aplicación móvil en **React Native** (y probado con Postman). El sistema permite autenticar usuarios antes de consultar cualquier dato, administrar la información del personal (personas, teléfonos, redes sociales y perfiles) y descargar un reporte completo en PDF.

---

## URLs desplegadas en Render

Cada microservicio corre de forma independiente desde su propia rama y se comunica únicamente por HTTP/HTTPS compartiendo el mismo `JWT_SECRET`:

| Microservicio | Rama | URL pública (Render) | A dónde lleva / Qué hace |
| :--- | :--- | :--- | :--- |
| **Autenticación** | `srv-autenticacion` | https://srv-autenticacion-cphu.onrender.com | Registro de cuentas, verificación por correo con **EmailJS**, inicio de sesión con correo, **Google** y **Facebook** (OAuth 2.0), y emisión del JWT (`/api/auth/*`). |
| **Gestión de personal** | `srv-gestion` | https://srv-gestion-gsv7.onrender.com | CRUD de personas, teléfonos, redes sociales y perfiles sociales sobre PostgreSQL (`/api/usuarios`, `/api/telefonos`, `/api/redes-sociales`, `/api/perfiles-sociales`). |
| **Reportes PDF** | `srv-reportes` | https://srv-reportes-05pj.onrender.com | Consulta los datos activos a Gestión por HTTPS reenviando el token del usuario y genera el reporte PDF con `pdfkit` (`/api/reportes/personas`). |

> Al abrir la ruta raíz `/` de cualquiera de los tres enlaces, responde un JSON confirmando que el servicio está activo. *(Nota: al estar en el plan gratuito de Render, si un servicio lleva ~15 minutos sin tráfico puede tardar alrededor de 1 minuto en responder la primera petición mientras despierta).*

---

## Cómo funciona el proyecto

1. **Acceso y autenticación (`srv-autenticacion`):**
   - El usuario puede registrarse con correo, contraseña y nombre; recibe un código o enlace de verificación por **EmailJS** (guardado como hash con vencimiento y máximo 5 intentos). Solo las cuentas verificadas pueden iniciar sesión.
   - También puede ingresar con **Google** (`/api/auth/google`) o **Facebook** (`/api/auth/facebook`) mediante Authorization Code Flow en backend, vinculando la cuenta por correo y entregando un código temporal de un solo uso que luego se canjea por el JWT en `POST /api/auth/oauth/token`.
   - Todos los métodos entregan el mismo **JWT (HS256)**, enviado en el encabezado `Authorization: Bearer <token>`.

2. **Gestión de datos (`srv-gestion`):**
   - Cada petición valida el JWT por su cuenta antes de consultar el esquema `personal_management` en Supabase.
   - Calcula la edad en el servidor a partir de la fecha de nacimiento, aplica borrado lógico (`estado = 0`) en personas, valida teléfonos (`Celular`, `Fijo`, `Trabajo`, `Otro`), URLs (`http://` o `https://`) y bloquea duplicados o eliminaciones con dependencias (`409`).

3. **Generación del reporte (`srv-reportes`):**
   - No tiene base de datos propia: verifica el JWT, consulta `GET /api/usuarios/completo` en `srv-gestion` por HTTPS reenviando el token y arma en memoria el archivo `reporte_personas_AAAA-MM-DD.pdf` usando **`pdfkit`**, con fecha/hora, correo del solicitante, totales, teléfonos, perfiles (o `"Sin registros"`) y paginación `Página X de Y`.

---

## Estructura de ramas

- **`main`**: documentación general y colección de Postman ([postman/Microservicios_Personal.postman_collection.json](postman/Microservicios_Personal.postman_collection.json)). No se despliega.
- **`srv-autenticacion`**: código fuente independiente del microservicio de autenticación (`package.json`, `.env.example`, `.gitignore`, `src/`).
- **`srv-gestion`**: código fuente independiente del microservicio de gestión de personal.
- **`srv-reportes`**: código fuente independiente del microservicio de reportes PDF.

---

## Patrones de diseño aplicados

| Patrón | Servicio y archivo | Problema que resuelve | Justificación |
| :--- | :--- | :--- | :--- |
| **Singleton** | `srv-autenticacion` (`src/config/database.js`, `src/utils/logger.js`)<br>`srv-gestion` (`src/config/database.js`, `src/utils/logger.js`)<br>`srv-reportes` (`src/utils/logger.js`) | Evitar múltiples pools hacia PostgreSQL y unificar el registro de eventos. | Mantiene una única instancia compartida de `pg.Pool` y `Logger` por servicio. |
| **Strategy** | `srv-autenticacion` (`src/patterns/auth-strategy/*.js`) | Manejar distintos métodos de ingreso (correo, Google, Facebook) sin condicionales acoplados. | Cada método encapsula su flujo bajo la interfaz común `autenticar()`. |
| **Factory Method** | `srv-autenticacion` (`src/patterns/auth-strategy/auth-strategy.factory.js`)<br>`srv-reportes` (`src/patterns/report-generator.factory.js`) | Instanciar la estrategia de ingreso o el generador de reporte según el tipo pedido. | Desacopla los servicios de las implementaciones concretas. |
| **Adapter** | `srv-autenticacion` (`src/patterns/oauth-adapter.js`)<br>`srv-gestion` (`src/patterns/persona-dto.adapter.js`)<br>`srv-reportes` (`src/patterns/reporte-data.adapter.js`) | Normalizar respuestas de Google/Facebook, entradas camelCase/snake_case y datos entre servicios. | Permite trabajar internamente con modelos y DTOs uniformes. |
| **Repository** | `srv-autenticacion` (`src/repositories/*.js`)<br>`srv-gestion` (`src/repositories/*.js`) | Aislar todas las consultas SQL parametrizadas fuera de controladores y servicios. | Mantiene limpia la arquitectura por capas (`rutas → middleware → controladores → services → modelos`). |
| **Observer** | `srv-autenticacion` (`src/patterns/event-bus.js`, `src/patterns/verification-email.observer.js`) | Desacoplar el registro/reenvío del envío de correo por EmailJS. | Si falla el envío de correo, el servicio informa el detalle sin caerse. |
| **Chain of Responsibility** | `srv-autenticacion` (`src/patterns/validation-chain.js`)<br>`srv-gestion` (`src/patterns/validation-chain.js`) | Encadenar validaciones de entrada antes de ejecutar la lógica de negocio. | Reúne todos los errores por campo en `detalles` para responder `400`. |
| **Facade** | `srv-gestion` (`src/patterns/persona-detalle.facade.js`)<br>`srv-reportes` (`src/patterns/reporte.facade.js`) | Coordinar múltiples repositorios o llamadas HTTP + generación PDF en una sola operación. | Evita consultas N+1 en Gestión y simplifica la generación del reporte en Reportes. |
| **Decorator** | `srv-reportes` (`src/patterns/http-client.decorator.js`) | Agregar reintentos y medición de tiempos a la llamada HTTP hacia `srv-gestion`. | Tolera cold starts de Render sin complicar el cliente HTTP base. |

---

## Formato de errores y contrato de endpoints

Todas las respuestas de error usan el mismo formato JSON:

```json
{
  "error": "Mensaje descriptivo",
  "detalles": []
}
```

### Autenticación (`https://srv-autenticacion-cphu.onrender.com`)

| Método y ruta | Protección | Entrada | Respuesta |
| :--- | :--- | :--- | :--- |
| `GET /` | Pública | — | `200` estado activo |
| `POST /api/auth/registro` | Pública | `correo`, `password`, `nombre` | `201` cuenta creada + estado de correo (`409` si existe) |
| `POST /api/auth/verificar` | Pública | `correo`, `codigo` | `200` verificada (`400` si inválido/vencido/usado) |
| `GET /api/auth/verificar` | Pública | `?token=...` | `200` verificada (`400` si inválido/vencido/usado) |
| `POST /api/auth/reenviar-verificacion` | Pública | `correo` | `200` anulando verificaciones anteriores |
| `POST /api/auth/login` | Pública | `correo`, `password` | `200` JWT (`401` credenciales inválidas, `403` sin verificar) |
| `GET /api/auth/google` y `/google/callback` | Pública | — | Redirección a Google y regreso con código temporal |
| `GET /api/auth/facebook` y `/facebook/callback` | Pública | — | Redirección a Facebook y regreso con código temporal |
| `POST /api/auth/oauth/token` | Pública | `codigo` | `200` JWT (`401` si inválido/usado/expirado) |
| `GET /api/auth/oauth/resultado` | Pública | `?codigo=...` | `200` vista de prueba con el código recibido |
| `GET /api/auth/perfil` | Bearer JWT | Header `Authorization` | `200` datos de la cuenta sin secretos (`401` sin token válido) |

### Gestión de personal (`https://srv-gestion-gsv7.onrender.com`)

Todos los endpoints `/api/*` requieren `Authorization: Bearer <token>`.

| Recurso | Endpoints |
| :--- | :--- |
| Personas | `GET /api/usuarios`, `GET /api/usuarios/completo`, `GET /api/usuarios/:id`, `POST /api/usuarios`, `PUT /api/usuarios/:id`, `DELETE /api/usuarios/:id` |
| Teléfonos | `GET /api/telefonos`, `GET /api/telefonos/usuario/:usuarioId`, `POST /api/telefonos`, `PUT /api/telefonos/:id`, `DELETE /api/telefonos/:id` |
| Redes sociales | `GET /api/redes-sociales`, `POST /api/redes-sociales`, `PUT /api/redes-sociales/:id`, `DELETE /api/redes-sociales/:id` |
| Perfiles sociales | `GET /api/perfiles-sociales`, `GET /api/perfiles-sociales/usuario/:usuarioId`, `POST /api/perfiles-sociales`, `PUT /api/perfiles-sociales/:redSocialId/:usuarioId`, `DELETE /api/perfiles-sociales/:redSocialId/:usuarioId` |

### Reportes (`https://srv-reportes-05pj.onrender.com`)

| Método y ruta | Protección | Respuesta |
| :--- | :--- | :--- |
| `GET /` | Pública | `200` estado activo |
| `GET /api/reportes/personas` | Bearer JWT | `200` descarga `reporte_personas_AAAA-MM-DD.pdf` (`401` sin token, `502`/`503` JSON si Gestión no responde) |

---

## Pruebas con Postman o ejecución local

- **Postman:** importa [postman/Microservicios_Personal.postman_collection.json](postman/Microservicios_Personal.postman_collection.json) y coloca en las variables de colección las URLs de Render (o `http://localhost:3001`, `3000`, `3002` en local). Al ejecutar **Login**, la colección guarda el `token` automáticamente.
- **Local:** entra a la carpeta de cada servicio, instala dependencias (`npm install`), configura `.env` tomando `.env.example` como guía y ejecuta `npm start`.
