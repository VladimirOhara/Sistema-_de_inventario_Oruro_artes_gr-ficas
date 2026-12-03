/**
 * Inicialización SEGURA de la BD (idempotente, no destructiva).
 *  1. Crea la base de datos si no existe (si el hosting no lo permite, se omite).
 *  2. schema.sql  -> solo CREATE TABLE IF NOT EXISTS.
 *  3. Migraciones numeradas en database/migrations (se registran en tabla `migracion`).
 *  4. seed.sql    -> solo INSERT IGNORE (no pisa datos existentes).
 * Usa DB_HOST/DB_PORT/DB_USER/DB_PASSWORD/DB_NAME (o DATABASE_URL) del entorno.
 */
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const env = require('../config/env');

const read = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8');
// El schema/seed originales traen CREATE DATABASE / USE con nombre fijo: se quitan y se usa DB_NAME.
const stripDbStatements = (sql) => sql
  .replace(/CREATE DATABASE[^;]*;/gi, '')
  .replace(/^\s*USE\s+[^;]+;/gim, '');

async function initDB() {
  const base = { host: env.db.host, port: env.db.port, user: env.db.user, password: env.db.password, ssl: env.db.ssl, multipleStatements: true };
  const dbName = env.db.database;
  if (!/^[A-Za-z0-9_]+$/.test(dbName)) throw new Error('DB_NAME inválido (solo letras, números y _).');

  console.log(`Conectando a ${env.db.host}:${env.db.port} como ${env.db.user}...`);
  let conn = await mysql.createConnection(base);
  try {
    await conn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  } catch (err) {
    console.warn(`Aviso: no se pudo crear la BD (${err.message}). Se asume que ya existe.`);
  }
  await conn.query(`USE \`${dbName}\``);

  try {
    console.log('Aplicando schema.sql (solo CREATE IF NOT EXISTS)...');
    await conn.query(stripDbStatements(read('schema.sql')));

    const [cols] = await conn.query("SHOW COLUMNS FROM cliente LIKE 'id_usuario'");
    if (cols.length === 0) {
      await conn.query(`ALTER TABLE cliente ADD COLUMN id_usuario INT NULL UNIQUE,
        ADD CONSTRAINT fk_cliente_usuario FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario) ON DELETE SET NULL`);
      console.log('Columna cliente.id_usuario agregada.');
    }

    await conn.query(`CREATE TABLE IF NOT EXISTS migracion (
      nombre VARCHAR(150) PRIMARY KEY, aplicada_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`);
    const dir = path.join(__dirname, 'migrations');
    const files = fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();
    for (const f of files) {
      const [done] = await conn.query('SELECT 1 FROM migracion WHERE nombre = ?', [f]);
      if (done.length) { console.log(`  = ${f} (ya aplicada)`); continue; }
      await conn.query(fs.readFileSync(path.join(dir, f), 'utf8'));
      await conn.query('INSERT INTO migracion (nombre) VALUES (?)', [f]);
      console.log(`  + ${f} aplicada`);
    }

    console.log('Aplicando seed.sql (solo INSERT IGNORE)...');
    await conn.query(stripDbStatements(read('seed.sql')));
    console.log(`Base de datos "${dbName}" lista.`);
  } finally {
    await conn.end();
  }
}

initDB().catch((err) => {
  console.error('Error al inicializar la base de datos:', err.message);
  process.exit(1);
});
