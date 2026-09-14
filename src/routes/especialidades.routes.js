const { Router } = require('express');
const pool = require('../config/db');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = Router();

// GET /api/especialidades - publico (requiere sesion de todas formas para consistencia)
router.get('/', requireAuth, async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM especialidades ORDER BY nombre');
  res.json({ especialidades: rows });
});

// POST /api/especialidades - solo administrador
router.post('/', requireAuth, requireAdmin, async (req, res) => {
  const { nombre, descripcion } = req.body || {};
  if (!nombre) return res.status(400).json({ error: 'nombre es obligatorio.' });
  const [result] = await pool.query(
    'INSERT INTO especialidades (nombre, descripcion) VALUES (?, ?)',
    [nombre, descripcion || null]
  );
  const [rows] = await pool.query('SELECT * FROM especialidades WHERE id = ?', [result.insertId]);
  res.status(201).json({ especialidad: rows[0] });
});

// PUT /api/especialidades/:id - solo administrador
router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
  const { nombre, descripcion } = req.body || {};
  await pool.query(
    'UPDATE especialidades SET nombre = COALESCE(?, nombre), descripcion = COALESCE(?, descripcion) WHERE id = ?',
    [nombre || null, descripcion || null, req.params.id]
  );
  const [rows] = await pool.query('SELECT * FROM especialidades WHERE id = ?', [req.params.id]);
  if (!rows[0]) return res.status(404).json({ error: 'Especialidad no encontrada.' });
  res.json({ especialidad: rows[0] });
});

// DELETE /api/especialidades/:id - solo administrador
router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  await pool.query('DELETE FROM especialidades WHERE id = ?', [req.params.id]);
  res.json({ mensaje: 'Especialidad eliminada.' });
});

module.exports = router;
