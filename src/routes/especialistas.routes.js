const { Router } = require('express');
const pool = require('../config/db');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = Router();

// GET /api/especialistas?especialidad_id=1 - listar (opcionalmente filtrado)
router.get('/', requireAuth, async (req, res) => {
  const { especialidad_id } = req.query;
  let sql = `SELECT e.*, esp.nombre AS especialidad_nombre
             FROM especialistas e
             JOIN especialidades esp ON esp.id = e.especialidad_id`;
  const params = [];
  if (especialidad_id) {
    sql += ' WHERE e.especialidad_id = ?';
    params.push(especialidad_id);
  }
  sql += ' ORDER BY e.apellido, e.nombre';
  const [rows] = await pool.query(sql, params);
  res.json({ especialistas: rows });
});

// GET /api/especialistas/:id
router.get('/:id', requireAuth, async (req, res) => {
  const [rows] = await pool.query(
    `SELECT e.*, esp.nombre AS especialidad_nombre
     FROM especialistas e JOIN especialidades esp ON esp.id = e.especialidad_id
     WHERE e.id = ?`,
    [req.params.id]
  );
  if (!rows[0]) return res.status(404).json({ error: 'Especialista no encontrado.' });
  res.json({ especialista: rows[0] });
});

// GET /api/especialistas/:id/horarios - horarios disponibles de un especialista
router.get('/:id/horarios', requireAuth, async (req, res) => {
  const [rows] = await pool.query(
    'SELECT * FROM horarios_disponibles WHERE especialista_id = ? AND disponible = TRUE ORDER BY FIELD(dia_semana, "Lunes","Martes","Miercoles","Jueves","Viernes","Sabado","Domingo"), hora_inicio',
    [req.params.id]
  );
  res.json({ horarios: rows });
});

// POST /api/especialistas - solo administrador
router.post('/', requireAuth, requireAdmin, async (req, res) => {
  const { nombre, apellido, especialidad_id, correo, telefono, biografia } = req.body || {};
  if (!nombre || !apellido || !especialidad_id) {
    return res.status(400).json({ error: 'nombre, apellido y especialidad_id son obligatorios.' });
  }
  const [result] = await pool.query(
    `INSERT INTO especialistas (nombre, apellido, especialidad_id, correo, telefono, biografia)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [nombre, apellido, especialidad_id, correo || null, telefono || null, biografia || null]
  );
  const [rows] = await pool.query('SELECT * FROM especialistas WHERE id = ?', [result.insertId]);
  res.status(201).json({ especialista: rows[0] });
});

// POST /api/especialistas/:id/horarios - agregar bloque de horario (administrador)
router.post('/:id/horarios', requireAuth, requireAdmin, async (req, res) => {
  const { dia_semana, hora_inicio, hora_fin } = req.body || {};
  if (!dia_semana || !hora_inicio || !hora_fin) {
    return res.status(400).json({ error: 'dia_semana, hora_inicio y hora_fin son obligatorios.' });
  }
  const [result] = await pool.query(
    'INSERT INTO horarios_disponibles (especialista_id, dia_semana, hora_inicio, hora_fin) VALUES (?, ?, ?, ?)',
    [req.params.id, dia_semana, hora_inicio, hora_fin]
  );
  const [rows] = await pool.query('SELECT * FROM horarios_disponibles WHERE id = ?', [result.insertId]);
  res.status(201).json({ horario: rows[0] });
});

module.exports = router;
