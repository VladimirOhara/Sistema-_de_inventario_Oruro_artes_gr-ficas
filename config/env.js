require('dotenv').config();

const isProd = process.env.NODE_ENV === 'production';
const num = (v, d) => (v !== undefined && v !== '' && !Number.isNaN(Number(v)) ? Number(v) : d);
const bool = (v, d = false) => (v === undefined || v === '' ? d : ['1', 'true', 'yes', 'si'].includes(String(v).toLowerCase()));
const list = (v) => String(v || '').split(',').map((s) => s.trim()).filter(Boolean);

// Credenciales de BD: DATABASE_URL (Railway/Render/PlanetScale...) o variables separadas.
let dbFromUrl = {};
const dbUrl = process.env.DATABASE_URL || process.env.MYSQL_URL;
if (dbUrl) {
  const u = new URL(dbUrl);
  dbFromUrl = {
    host: u.hostname,
    port: Number(u.port) || 3306,
    user: decodeURIComponent(u.username),
    password: decodeURIComponent(u.password),
    database: u.pathname.replace(/^\//, '')
  };
}

const jwtSecret = process.env.JWT_SECRET;
if (isProd && (!jwtSecret || jwtSecret.length < 32)) {
  throw new Error('JWT_SECRET es obligatorio en producción (mínimo 32 caracteres).');
}
if (!isProd && !jwtSecret) {
  console.warn('[AVISO] JWT_SECRET no definido: usando una clave de DESARROLLO. Define una en .env.');
}

module.exports = {
  isProd,
  port: num(process.env.PORT, 3000),
  trustProxy: num(process.env.TRUST_PROXY, isProd ? 1 : 0),
  corsOrigins: list(process.env.CORS_ORIGINS), // vacío = solo mismo origen (prod) / localhost (dev)
  db: {
    host: dbFromUrl.host || process.env.DB_HOST || '127.0.0.1',
    port: dbFromUrl.port || num(process.env.DB_PORT, 3307), // 3307 = MariaDB de XAMPP
    user: dbFromUrl.user || process.env.DB_USER || 'root',
    password: dbFromUrl.password ?? process.env.DB_PASSWORD ?? '',
    database: dbFromUrl.database || process.env.DB_NAME || 'oag_inventarios',
    ssl: bool(process.env.DB_SSL) ? { rejectUnauthorized: bool(process.env.DB_SSL_REJECT_UNAUTHORIZED, true) } : undefined,
    connectionLimit: num(process.env.DB_POOL_SIZE, 10)
  },
  jwt: {
    secret: jwtSecret || 'oag_dev_only_secret_change_me_0123456789',
    expiresIn: process.env.JWT_EXPIRES_IN || '8h'
  },
  storage: {
    driver: (process.env.STORAGE_DRIVER || 'local').toLowerCase(), // local | s3
    dir: process.env.STORAGE_DIR || 'storage',
    maxPdfMb: num(process.env.MAX_PDF_MB, 10),
    s3: {
      bucket: process.env.S3_BUCKET,
      region: process.env.S3_REGION || 'auto',
      endpoint: process.env.S3_ENDPOINT || undefined,
      accessKeyId: process.env.S3_ACCESS_KEY_ID,
      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
      forcePathStyle: bool(process.env.S3_FORCE_PATH_STYLE)
    }
  },
  seedDefaultUsers: bool(process.env.SEED_DEFAULT_USERS, !isProd),
  adminInitialPassword: process.env.ADMIN_INITIAL_PASSWORD || ''
};
