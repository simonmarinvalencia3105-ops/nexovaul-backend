const { Router } = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const { requireAuth } = require('../middleware/auth');

const router = Router();

function publicUser(row) {
  const { contrasena, ...rest } = row;
  return rest;
}

// PUT /api/usuarios/me - editar perfil propio
router.put('/me', requireAuth, async (req, res) => {
  const { nombre, apellido, telefono, correo } = req.body || {};

  const fields = [];
  const values = [];
  if (nombre) { fields.push('nombre = ?'); values.push(nombre); }
  if (apellido) { fields.push('apellido = ?'); values.push(apellido); }
  if (telefono !== undefined) { fields.push('telefono = ?'); values.push(telefono); }
  if (correo) { fields.push('correo = ?'); values.push(correo); }

  if (fields.length === 0) {
    return res.status(400).json({ error: 'No hay campos para actualizar.' });
  }

  values.push(req.user.id);
  await pool.query(`UPDATE usuarios SET ${fields.join(', ')} WHERE id = ?`, values);

  const [rows] = await pool.query('SELECT * FROM usuarios WHERE id = ?', [req.user.id]);
  res.json({ usuario: publicUser(rows[0]) });
});

// PUT /api/usuarios/me/contrasena - cambiar contrasena
router.put('/me/contrasena', requireAuth, async (req, res) => {
  const { contrasena_actual, contrasena_nueva } = req.body || {};
  if (!contrasena_actual || !contrasena_nueva) {
    return res.status(400).json({ error: 'contrasena_actual y contrasena_nueva son obligatorias.' });
  }
  if (String(contrasena_nueva).length < 8) {
    return res.status(400).json({ error: 'La nueva contrasena debe tener minimo 8 caracteres.' });
  }

  const [rows] = await pool.query('SELECT * FROM usuarios WHERE id = ?', [req.user.id]);
  const user = rows[0];
  const valid = await bcrypt.compare(contrasena_actual, user.contrasena);
  if (!valid) return res.status(401).json({ error: 'La contrasena actual no es correcta.' });

  const hash = await bcrypt.hash(contrasena_nueva, 10);
  await pool.query('UPDATE usuarios SET contrasena = ? WHERE id = ?', [hash, req.user.id]);
  res.json({ mensaje: 'Contrasena actualizada correctamente.' });
});

// GET /api/usuarios - solo administrador
router.get('/', requireAuth, async (req, res) => {
  if (req.user.rol !== 'administrador') {
    return res.status(403).json({ error: 'Se requiere rol de administrador.' });
  }
  const [rows] = await pool.query('SELECT id, nombre, apellido, documento, correo, telefono, rol, fecha_registro FROM usuarios ORDER BY fecha_registro DESC');
  res.json({ usuarios: rows });
});

module.exports = router;
