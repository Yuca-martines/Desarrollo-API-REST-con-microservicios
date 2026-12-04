const express = require('express');
const cors = require('cors');
const env = require('./config/env');
const usuarioRoutes = require('./routes/usuario.routes');
const telefonoRoutes = require('./routes/telefono.routes');
const redSocialRoutes = require('./routes/red-social.routes');
const perfilSocialRoutes = require('./routes/perfil-social.routes');
const { notFoundHandler, errorHandler } = require('./middlewares/error-handler.middleware');

const app = express();

app.use(
  cors({
    origin: env.corsOrigin,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json({ limit: '1mb' }));

app.get('/', (req, res) => {
  res.status(200).json({
    servicio: 'srv-gestion',
    estado: 'activo',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/usuarios', usuarioRoutes);
app.use('/api/telefonos', telefonoRoutes);
app.use('/api/redes-sociales', redSocialRoutes);
app.use('/api/perfiles-sociales', perfilSocialRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
