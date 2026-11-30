require('dotenv').config();

module.exports = {
  port: Number(process.env.PORT) || 3000,
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'oag_inventarios'
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'oag_secret_key_2026',
    expiresIn: process.env.JWT_EXPIRES_IN || '8h'
  }
};
