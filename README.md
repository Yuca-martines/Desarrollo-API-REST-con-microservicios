# Microservicio de Reportes (`srv-reportes`)

Microservicio encargado de generar el reporte en PDF con todo el personal activo registrado. No tiene base de datos propia: consulta por HTTP/HTTPS al microservicio de Gestión de Personal (`srv-gestion`) reenviando el token JWT del solicitante, verifica el token por sí mismo y construye el PDF directamente en memoria.

---

## Paquete de generación de PDF

- **Paquete elegido:** `pdfkit` (declarado en `dependencies` de `package.json`).
- **Comando de instalación:**

```bash
npm install pdfkit
```

---

## Arquitectura por capas

```text
src/
├── config/          # Variables de entorno (PORT, JWT_SECRET, GESTION_SERVICE_URL)
├── errors/          # Clases de error HTTP (401, 502, 503, etc.)
├── models/          # Entidad encapsulada PersonaReporte con campos privados (#)
├── patterns/        # Decorator, Adapter, Factory Method, Facade y generador PDFKit
├── services/        # Servicio de reportes
├── middlewares/     # Verificación JWT y manejador centralizado de errores
├── controllers/     # Controlador HTTP que devuelve el PDF como buffer binario
├── routes/          # Ruta GET /api/reportes/personas protegida
├── utils/           # Logger Singleton
├── app.js           # Configuración de Express, CORS y rutas
└── server.js        # Arranque del servidor en PORT / SERVER_PORT
```

---

## Patrones de diseño aplicados

| Patrón | Servicio y archivo | Problema que resuelve | Justificación |
| :--- | :--- | :--- | :--- |
| **Singleton** | `srv-reportes` — `src/utils/logger.js` | Centralizar el registro estructurado de eventos y tiempos de respuesta. | Garantiza una única instancia de logger compartida en todo el microservicio. |
| **Decorator** | `srv-reportes` — `src/patterns/http-client.decorator.js` | Añadir reintentos y medición de tiempos ante cold starts de Render o fallos transitorios sin ensuciar el cliente HTTP base. | Envuelve `FetchHttpClient` con tolerancia a fallos y métricas de latencia. |
| **Adapter** | `srv-reportes` — `src/patterns/reporte-data.adapter.js` | Desacoplar el formato JSON recibido de `srv-gestion` de la estructura interna requerida por el generador PDF. | Convierte las respuestas externas en entidades encapsuladas `PersonaReporte`. |
| **Factory Method** | `srv-reportes` — `src/patterns/report-generator.factory.js` | Instanciar el generador adecuado según el formato solicitado (`pdf`). | Facilita extender nuevos formatos en el futuro sin modificar la fachada. |
| **Facade** | `srv-reportes` — `src/patterns/reporte.facade.js` | Coordinar consulta HTTP, adaptación de datos y generación del PDF en una sola llamada `generarReporte()`. | Simplifica el servicio y mantiene al controlador limpio de detalles de red o PDFKit. |

---

## Endpoints

| Método | Ruta | Protección | Respuesta |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Pública | `200` JSON confirmando que el servicio está activo |
| `GET` | `/api/reportes/personas` | Bearer JWT | `200` archivo PDF (`Content-Type: application/pdf`, `Content-Disposition: attachment; filename="reporte_personas_AAAA-MM-DD.pdf"`); `401` sin token válido; `502`/`503` JSON si `srv-gestion` no responde |

---

## Instalación y ejecución local

```bash
npm install
cp .env.example .env
# Configura JWT_SECRET y GESTION_SERVICE_URL en .env
npm start
```

### Despliegue en Render

Crea un Web Service conectado a la rama `srv-reportes` (Build Command: `npm install`, Start Command: `npm start`, sin cambiar Root Directory) y define:
- `JWT_SECRET` (el mismo secreto compartido con `srv-autenticacion` y `srv-gestion`).
- `GESTION_SERVICE_URL` (URL pública HTTPS de `srv-gestion` en Render).
- `REQUEST_TIMEOUT_MS=75000` y `REQUEST_RETRIES=2`.
- `CORS_ORIGIN`.
