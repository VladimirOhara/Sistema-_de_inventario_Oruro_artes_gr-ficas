const path = require('path');
const express = require('express');
const env = require('./config/env');
const pool = require('./database/connection');
const apiRoutes = require('./routes');
const authService = require('./services/auth.service');
const { securityHeaders, corsMiddleware, rateLimit } = require('./middlewares/security');
const { getDriver } = require('./services/storage.service');

const app = express();
app.set('trust proxy', env.trustProxy);
app.disable('x-powered-by');

app.use(securityHeaders);
app.use(corsMiddleware);
app.use(express.json({ limit: '1mb' }));

// Portal único (index.html) e imágenes. Nada más de la raíz del proyecto se expone.
app.use('/Imagenes', express.static(path.join(__dirname, 'Imagenes'), { maxAge: env.isProd ? '7d' : 0 }));
app.get(['/', '/index.html'], (req, res) => res.sendFile(path.join(__dirname, 'index.html')));

app.get('/api/health', async (req, res) => {
  let db = 'ok';
  try { await pool.query('SELECT 1'); } catch { db = 'error'; }
  res.status(db === 'ok' ? 200 : 503).json({
    ok: db === 'ok',
    sistema: 'Oruro Artes Gráficas S.R.L. - API Control de Inventarios',
    version: require('./package.json').version,
    base_de_datos: db,
    almacenamiento: env.storage.driver,
    max_pdf_mb: env.storage.maxPdfMb
  });
});

// Límites de peticiones: login/registro estrictos, API general holgada.
app.use('/api/auth/login', rateLimit({ windowMs: 15 * 60 * 1000, max: 20, message: 'Demasiados intentos de inicio de sesión. Espera 15 minutos.' }));
app.use('/api/auth/register-cliente', rateLimit({ windowMs: 60 * 60 * 1000, max: 15 }));
app.use('/api', rateLimit({ windowMs: 60 * 1000, max: 600 }));

app.use('/api', apiRoutes);
app.use('/api/*', (req, res) => res.status(404).json({ ok: false, message: 'Endpoint API no encontrado' }));

// Manejo centralizado de errores (no filtra detalles internos).
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  let status = err.status || err.statusCode || 500;
  let message = err.message;
  if (err.type === 'entity.too.large') { status = 413; message = `El archivo o la petición supera el tamaño máximo permitido (${env.storage.maxPdfMb} MB para PDF)`; }
  else if (err.type === 'entity.parse.failed') { status = 400; message = 'JSON inválido en la petición'; }
  else if (err.code === 'ER_DUP_ENTRY') { status = 409; message = 'Ya existe un registro con ese valor único (código, NIT, correo...)'; }
  else if (err.code === 'ER_NO_REFERENCED_ROW_2' || err.code === 'ER_ROW_IS_REFERENCED_2') { status = 409; message = 'Operación no permitida por datos relacionados'; }
  if (status >= 500) { console.error('[ERROR]', req.method, req.originalUrl, err); message = 'Error interno del servidor'; }
  res.status(status).json({ ok: false, message });
});

async function start() {
  try { getDriver(); } catch (e) { console.error('Almacenamiento mal configurado:', e.message); process.exit(1); }
  app.listen(env.port, '0.0.0.0', async () => {
    console.log(`\nServidor OAG V3.0 listo (${env.isProd ? 'producción' : 'desarrollo'})`);
    console.log(`\n   ➜  Abre en el navegador:  http://localhost:${env.port}\n`);
    console.log(`Servidor OAG V3.0 escuchando en el puerto ${env.port} (${env.isProd ? 'producción' : 'desarrollo'})`);
    console.log(`BD: ${env.db.host}:${env.db.port}/${env.db.database} | Archivos: ${env.storage.driver}`);
    try {
      const r = await authService.ensureDefaultUsers();
      if (r.demo) console.log('Cuentas demo verificadas (solo desarrollo): admin / encargado / produccion / ventas / cliente.');
    } catch (err) {
      console.warn('Aviso BD: ejecuta "npm run init-db" primero ->', err.message);
    }
  });
}
start();
