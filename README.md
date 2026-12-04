# Microservicio de Gestión de Personal (`srv-gestion`)

Microservicio encargado de administrar personas (`USUARIO`), teléfonos (`TELEFONO`), catálogo de redes sociales (`RED_SOCIAL`) y perfiles sociales (`PERFIL_SOCIAL`) en PostgreSQL (Supabase, esquema `personal_management`). Todos los endpoints de recursos validan JWT (HS256) de forma independiente.

---

## Arquitectura por capas

```text
src/
├── config/          # Variables de entorno y Singleton de conexión PostgreSQL
├── errors/          # Clases de error de dominio y códigos HTTP
├── models/          # Entidades encapsuladas con campos privados (#) y cálculo de edad
├── patterns/        # Chain of Responsibility, Adapter y Facade
├── repositories/    # Consultas SQL parametrizadas sobre personal_management
├── services/        # Reglas de negocio (borrado lógico, 409, validación de fechas/teléfonos)
├── middlewares/     # Verificación JWT y manejador centralizado de errores
├── controllers/     # Controladores HTTP (sin SQL)
├── routes/          # Rutas Express protegidas por authMiddleware
├── utils/           # Logger Singleton
├── app.js           # Configuración de Express, CORS y rutas
└── server.js        # Arranque del servidor en PORT / SERVER_PORT
```

---

## Patrones de diseño aplicados

| Patrón | Servicio y archivo | Problema que resuelve | Justificación |
| :--- | :--- | :--- | :--- |
| **Singleton** | `srv-gestion` — `src/config/database.js`, `src/utils/logger.js` | Evitar múltiples pools hacia Supabase y centralizar los logs del servicio. | Mantiene una única instancia compartida de `pg.Pool` y `Logger`. |
| **Repository** | `srv-gestion` — `src/repositories/*.js` | Separar las consultas SQL parametrizadas de `personal_management` de servicios y controladores. | Asegura separación de capas y facilita el manejo uniforme de errores de PostgreSQL. |
| **Chain of Responsibility** | `srv-gestion` — `src/patterns/validation-chain.js` | Validar de forma encadenada obligatorios, enteros positivos, fechas no futuras, teléfonos, tipos y URLs. | Reporta todos los campos inválidos en `detalles` con estado `400`. |
| **Adapter** | `srv-gestion` — `src/patterns/persona-dto.adapter.js` | Aceptar entradas tanto en `snake_case` como en `camelCase` desde React Native o Postman. | Normaliza los payloads antes de validarlos y pasarlos al dominio. |
| **Facade** | `srv-gestion` — `src/patterns/persona-detalle.facade.js` | Combinar personas activas con sus teléfonos y perfiles sociales sin consultas N+1. | Simplifica `GET /api/usuarios`, `GET /api/usuarios/completo` y `GET /api/usuarios/:id` para la app móvil y `srv-reportes`. |

---

## Endpoints

Todos los endpoints bajo `/api/*` requieren encabezado `Authorization: Bearer <token>` (responden `401` si falta, es inválido o expiró).

| Recurso | Método y ruta | Descripción | Códigos principales |
| :--- | :--- | :--- | :--- |
| Salud | `GET /` | Confirma que el servicio está activo | `200` |
| Personas | `GET /api/usuarios` | Lista personas activas (`estado = 1`) con edad, teléfonos y perfiles | `200`, `401` |
| Personas | `GET /api/usuarios/completo` | Alias explícito con personas activas, teléfonos y perfiles | `200`, `401` |
| Personas | `GET /api/usuarios/:id` | Detalle de persona activa con teléfonos y perfiles | `200`, `400`, `401`, `404` |
| Personas | `POST /api/usuarios` | Crea persona (edad calculada en servidor) | `201`, `400`, `401` |
| Personas | `PUT /api/usuarios/:id` | Actualiza persona activa | `200`, `400`, `401`, `404` |
| Personas | `DELETE /api/usuarios/:id` | Borrado lógico (`estado = 0`) | `200`, `400`, `401`, `404` |
| Teléfonos | `GET /api/telefonos` | Lista teléfonos de personas activas | `200`, `401` |
| Teléfonos | `GET /api/telefonos/usuario/:usuarioId` | Lista teléfonos de una persona activa | `200`, `400`, `401`, `404` |
| Teléfonos | `POST /api/telefonos` | Crea teléfono (`Celular`, `Fijo`, `Trabajo`, `Otro`) | `201`, `400`, `401` |
| Teléfonos | `PUT /api/telefonos/:id` | Actualiza teléfono | `200`, `400`, `401`, `404` |
| Teléfonos | `DELETE /api/telefonos/:id` | Elimina teléfono | `200`, `400`, `401`, `404` |
| Redes sociales | `GET /api/redes-sociales` | Lista redes sociales | `200`, `401` |
| Redes sociales | `POST /api/redes-sociales` | Crea red social | `201`, `400`, `401`, `409` |
| Redes sociales | `PUT /api/redes-sociales/:id` | Actualiza red social | `200`, `400`, `401`, `404`, `409` |
| Redes sociales | `DELETE /api/redes-sociales/:id` | Elimina red social (`409` si tiene perfiles asociados) | `200`, `400`, `401`, `404`, `409` |
| Perfiles sociales | `GET /api/perfiles-sociales` | Lista perfiles de personas activas | `200`, `401` |
| Perfiles sociales | `GET /api/perfiles-sociales/usuario/:usuarioId` | Lista perfiles de una persona activa | `200`, `400`, `401`, `404` |
| Perfiles sociales | `POST /api/perfiles-sociales` | Asocia perfil (`409` si la persona ya tiene esa red) | `201`, `400`, `401`, `409` |
| Perfiles sociales | `PUT /api/perfiles-sociales/:redSocialId/:usuarioId` | Actualiza `url_perfil` | `200`, `400`, `401`, `404` |
| Perfiles sociales | `DELETE /api/perfiles-sociales/:redSocialId/:usuarioId` | Elimina perfil social | `200`, `400`, `401`, `404` |

---

## Instalación y ejecución local

```bash
npm install
cp .env.example .env
# Configura las variables en .env (o usa el .env en la raíz del proyecto padre)
npm start
```

### Despliegue en Render

Crea un Web Service conectado a la rama `srv-gestion` (Build Command: `npm install`, Start Command: `npm start`, sin cambiar Root Directory) y define:
- `DB_SUPABASE`, `DB_SSL=true`, `JWT_SECRET` (el mismo que `srv-autenticacion`), `CORS_ORIGIN`.
