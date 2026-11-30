const path = require('path');
const express = require('express');
const cors = require('cors');
const env = require('./config/env');
const apiRoutes = require('./routes');
const authService = require('./services/auth.service');

const app = express();

app.use(cors());
app.use(express.json());

// Sirve el portal web integrado (public/index.html + carpeta Imagenes si la colocas ahí)
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    sistema: 'Oruro Artes Gráficas S.R.L. - API Control de Inventarios',
    version: '1.0.0'
  });
});

app.use('/api', apiRoutes);

app.use('/api/*', (req, res) => {
  res.status(404).json({ ok: false, message: 'Endpoint API no encontrado' });
});

app.use((err, req, res, next) => {
  const status = err.status || 500;
  res.status(status).json({
    ok: false,
    message: err.message || 'Error interno del servidor'
  });
});

app.listen(env.port, async () => {
  console.log(`Servidor OAG corriendo en http://localhost:${env.port}`);
  try {
    await authService.ensureDefaultUsers();
    console.log('Usuarios iniciales verificados (admin / encargado / produccion / ventas).');
  } catch (err) {
    console.warn('Aviso BD: ejecuta "npm run init-db" primero ->', err.message);
  }
});
