const cors = require('cors');
const env = require('../config/env');

// Cabeceras de seguridad básicas (sin dependencia extra).
function securityHeaders(req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.removeHeader('X-Powered-By');
  if (env.isProd) res.setHeader('Strict-Transport-Security', 'max-age=15552000; includeSubDomains');
  next();
}

// CORS: en producción solo los orígenes de CORS_ORIGINS; en desarrollo, localhost.
const corsMiddleware = cors({
  origin(origin, cb) {
    if (!origin) return cb(null, true); // mismo origen / curl
    if (env.corsOrigins.includes(origin)) return cb(null, true);
    if (!env.isProd && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return cb(null, true);
    return cb(null, false);
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-File-Name'],
  exposedHeaders: ['Content-Disposition'],
  maxAge: 600
});

// Límite de peticiones en memoria (suficiente para una instancia; usar Redis si escala).
function rateLimit({ windowMs, max, message }) {
  const hits = new Map();
  setInterval(() => { const now = Date.now(); for (const [k, v] of hits) if (v.reset <= now) hits.delete(k); }, windowMs).unref();
  return (req, res, next) => {
    const now = Date.now();
    const rec = hits.get(req.ip);
    if (!rec || rec.reset <= now) { hits.set(req.ip, { count: 1, reset: now + windowMs }); return next(); }
    if (++rec.count > max) {
      res.setHeader('Retry-After', Math.ceil((rec.reset - now) / 1000));
      return res.status(429).json({ ok: false, message: message || 'Demasiadas solicitudes. Intenta más tarde.' });
    }
    next();
  };
}

module.exports = { securityHeaders, corsMiddleware, rateLimit };
