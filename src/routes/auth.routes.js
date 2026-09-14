const { Router } = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { requireAuth } = require('../middleware/auth');

const router = Router();

function signToken(user) {
  return jwt.sign(
    { id: user.id, correo: user.correo, rol: user.rol },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function publicUser(row) {
  const { contrasena, ...rest } = row;
  return rest;
}

// POST /api/auth/register
router.post('/register', async (req, res) => {
  const { nombre, apellido, documento, correo, contrasena, telefono } = req.body || {};

  if (!nombre || !apellido || !documento || !correo || !contrasena) {
    return res.status(400).json({ error: 'nombre, apellido, documento, correo y contrasena son obligatorios.' });
  }
  if (String(contrasena).length < 8) {
    return res.status(400).json({ error: 'La contrasena debe tener minimo 8 caracteres.' });
  }

  const [existing] = await pool.query(
    'SELECT id FROM usuarios WHERE correo = ? OR documento = ? LIMIT 1',
    [correo, documento]
  );
  if (existing.length > 0) {
    return res.status(409).json({ error: 'Ya existe un usuario con ese correo o documento.' });
  }

  const hash = await bcrypt.hash(contrasena, 10);
  const [result] = await pool.query(
    `INSERT INTO usuarios (nombre, apellido, documento, correo, contrasena, telefono, rol)
     VALUES (?, ?, ?, ?, ?, ?, 'paciente')`,
    [nombre, apellido, documento, correo, hash, telefono || null]
  );

  const [rows] = await pool.query('SELECT * FROM usuarios WHERE id = ?', [result.insertId]);
  const user = rows[0];
  const token = signToken(user);
  res.status(201).json({ token, usuario: publicUser(user) });
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { correo, contrasena } = req.body || {};
  if (!correo || !contrasena) {
    return res.status(400).json({ error: 'correo y contrasena son obligatorios.' });
  }

  const [rows] = await pool.query('SELECT * FROM usuarios WHERE correo = ? LIMIT 1', [correo]);
  const user = rows[0];
  if (!user) {
    return res.status(401).json({ error: 'Credenciales invalidas.' });
  }

  const valid = await bcrypt.compare(contrasena, user.contrasena);
  if (!valid) {
    return res.status(401).json({ error: 'Credenciales invalidas.' });
  }

  const token = signToken(user);
  res.json({ token, usuario: publicUser(user) });
});

// GET /api/auth/me
router.get('/me', requireAuth, async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM usuarios WHERE id = ?', [req.user.id]);
  if (!rows[0]) return res.status(404).json({ error: 'Usuario no encontrado.' });
  res.json({ usuario: publicUser(rows[0]) });
});

module.exports = router;
