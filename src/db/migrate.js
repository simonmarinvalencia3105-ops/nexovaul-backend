require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

(async () => {
  const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  const statements = sql.split(/;\s*$/m).map(s => s.trim()).filter(Boolean);

  const conn = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    multipleStatements: true,
  });

  console.log('Conectado a la base de datos. Creando tablas...');
  for (const statement of statements) {
    const name = (statement.match(/CREATE TABLE IF NOT EXISTS (\w+)/) || [])[1] || 'sentencia';
    await conn.query(statement);
    console.log(' - OK:', name);
  }
  console.log('Esquema creado correctamente.');
  await conn.end();
  process.exit(0);
})().catch((err) => {
  console.error('Error al crear el esquema:', err.message);
  process.exit(1);
});
