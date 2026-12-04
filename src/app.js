const express = require('express');
const cors = require('cors');
const env = require('./config/env');
const reporteRoutes = require('./routes/reporte.routes');
const { notFoundHandler, errorHandler } = require('./middlewares/error-handler.middleware');

const app = express();

app.use(
  cors({
    origin: env.corsOrigin,
    methods: ['GET', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json({ limit: '1mb' }));

app.get('/', (req, res) => {
  res.status(200).json({
    servicio: 'srv-reportes',
    estado: 'activo',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/reportes', reporteRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
