const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const env = require('../config/env');

async function initDB() {
  const conn = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    multipleStatements: true
  });

  try {
    console.log('Ejecutando schema.sql...');
    const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
    await conn.query(schema);

    console.log('Ejecutando seed.sql...');
    const seed = fs.readFileSync(path.join(__dirname, 'seed.sql'), 'utf8');
    await conn.query(seed);

    console.log('Base de datos oag_inventarios inicializada correctamente.');
  } finally {
    await conn.end();
  }
}

initDB().catch((err) => {
  console.error('Error al inicializar la base de datos:', err.message);
  process.exit(1);
});
