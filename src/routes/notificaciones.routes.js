const { Router } = require('express');
const pool = require('../config/db');
const { requireAuth } = require('../middleware/auth');

const router = Router();

// GET /api/notificaciones - notificaciones del usuario autenticado
router.get('/', requireAuth, async (req, res) => {
  const [rows] = await pool.query(
    'SELECT * FROM notificaciones WHERE usuario_id = ? ORDER BY fecha_envio DESC',
    [req.user.id]
  );
  res.json({ notificaciones: rows });
});

// PATCH /api/notificaciones/:id/leido - marcar como leida
router.patch('/:id/leido', requireAuth, async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM notificaciones WHERE id = ?', [req.params.id]);
  if (!rows[0] || rows[0].usuario_id !== req.user.id) {
    return res.status(404).json({ error: 'Notificacion no encontrada.' });
  }
  await pool.query('UPDATE notificaciones SET leido = TRUE WHERE id = ?', [req.params.id]);
  res.json({ mensaje: 'Notificacion marcada como leida.' });
});

module.exports = router;
