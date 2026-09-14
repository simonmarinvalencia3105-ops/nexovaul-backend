const { Router } = require('express');
const pool = require('../config/db');
const { requireAuth } = require('../middleware/auth');

const router = Router();

const diasSemana = ['Domingo', 'Lunes', 'Martes', 'Miercoles', 'Jueves', 'Viernes', 'Sabado'];

async function crearNotificacion(usuario_id, cita_id, tipo, mensaje) {
  await pool.query(
    'INSERT INTO notificaciones (usuario_id, cita_id, tipo, mensaje) VALUES (?, ?, ?, ?)',
    [usuario_id, cita_id, tipo, mensaje]
  );
}

// GET /api/citas - citas del usuario autenticado (o todas si es administrador con ?todas=1)
router.get('/', requireAuth, async (req, res) => {
  let sql = `SELECT c.*, u.nombre AS paciente_nombre, u.apellido AS paciente_apellido,
                    e.nombre AS especialista_nombre, e.apellido AS especialista_apellido,
                    esp.nombre AS especialidad_nombre
             FROM citas c
             JOIN usuarios u ON u.id = c.usuario_id
             JOIN especialistas e ON e.id = c.especialista_id
             JOIN especialidades esp ON esp.id = e.especialidad_id`;
  const params = [];

  if (req.user.rol === 'administrador' && req.query.todas === '1') {
    // sin filtro: todas las citas
  } else {
    sql += ' WHERE c.usuario_id = ?';
    params.push(req.user.id);
  }
  sql += ' ORDER BY c.fecha DESC, c.hora DESC';

  const [rows] = await pool.query(sql, params);
  res.json({ citas: rows });
});

// POST /api/citas - agendar nueva cita
router.post('/', requireAuth, async (req, res) => {
  const { especialista_id, fecha, hora } = req.body || {};
  if (!especialista_id || !fecha || !hora) {
    return res.status(400).json({ error: 'especialista_id, fecha y hora son obligatorios.' });
  }

  const fechaObj = new Date(fecha + 'T00:00:00');
  if (Number.isNaN(fechaObj.getTime())) {
    return res.status(400).json({ error: 'La fecha no es valida.' });
  }
  if (fechaObj < new Date(new Date().toDateString())) {
    return res.status(400).json({ error: 'No se pueden agendar citas en fechas pasadas.' });
  }

  const diaSemana = diasSemana[fechaObj.getDay()];

  // Validar que el especialista tenga ese horario disponible ese dia de la semana
  const [horarios] = await pool.query(
    `SELECT * FROM horarios_disponibles
     WHERE especialista_id = ? AND dia_semana = ? AND disponible = TRUE
       AND ? >= hora_inicio AND ? < hora_fin`,
    [especialista_id, diaSemana, hora, hora]
  );
  if (horarios.length === 0) {
    return res.status(400).json({ error: 'El especialista no atiende en ese dia/hora.' });
  }

  // Validar que no haya otra cita confirmada en el mismo especialista/fecha/hora
  const [conflicto] = await pool.query(
    `SELECT id FROM citas WHERE especialista_id = ? AND fecha = ? AND hora = ? AND estado = 'confirmada' LIMIT 1`,
    [especialista_id, fecha, hora]
  );
  if (conflicto.length > 0) {
    return res.status(409).json({ error: 'Ese horario ya esta ocupado. Elige otro.' });
  }

  const [result] = await pool.query(
    `INSERT INTO citas (usuario_id, especialista_id, fecha, hora, estado) VALUES (?, ?, ?, ?, 'confirmada')`,
    [req.user.id, especialista_id, fecha, hora]
  );

  await crearNotificacion(
    req.user.id,
    result.insertId,
    'confirmacion',
    `Tu cita del ${fecha} a las ${hora} ha sido confirmada.`
  );

  const [rows] = await pool.query('SELECT * FROM citas WHERE id = ?', [result.insertId]);
  res.status(201).json({ cita: rows[0] });
});

// PUT /api/citas/:id - modificar fecha/hora de una cita propia (solo si es futura)
router.put('/:id', requireAuth, async (req, res) => {
  const { fecha, hora } = req.body || {};
  if (!fecha || !hora) return res.status(400).json({ error: 'fecha y hora son obligatorios.' });

  const [rows] = await pool.query('SELECT * FROM citas WHERE id = ?', [req.params.id]);
  const cita = rows[0];
  if (!cita) return res.status(404).json({ error: 'Cita no encontrada.' });
  if (cita.usuario_id !== req.user.id && req.user.rol !== 'administrador') {
    return res.status(403).json({ error: 'No puedes modificar una cita de otro usuario.' });
  }
  if (cita.estado !== 'confirmada') {
    return res.status(400).json({ error: 'Solo se pueden modificar citas confirmadas.' });
  }

  const fechaObj = new Date(fecha + 'T00:00:00');
  const diaSemana = diasSemana[fechaObj.getDay()];
  const [horarios] = await pool.query(
    `SELECT * FROM horarios_disponibles
     WHERE especialista_id = ? AND dia_semana = ? AND disponible = TRUE
       AND ? >= hora_inicio AND ? < hora_fin`,
    [cita.especialista_id, diaSemana, hora, hora]
  );
  if (horarios.length === 0) {
    return res.status(400).json({ error: 'El especialista no atiende en ese dia/hora.' });
  }

  await pool.query('UPDATE citas SET fecha = ?, hora = ? WHERE id = ?', [fecha, hora, req.params.id]);
  await crearNotificacion(cita.usuario_id, cita.id, 'modificacion', `Tu cita fue reprogramada para el ${fecha} a las ${hora}.`);

  const [updated] = await pool.query('SELECT * FROM citas WHERE id = ?', [req.params.id]);
  res.json({ cita: updated[0] });
});

// PATCH /api/citas/:id/cancelar - cancelar una cita propia
router.patch('/:id/cancelar', requireAuth, async (req, res) => {
  const { motivo_cancelacion } = req.body || {};

  const [rows] = await pool.query('SELECT * FROM citas WHERE id = ?', [req.params.id]);
  const cita = rows[0];
  if (!cita) return res.status(404).json({ error: 'Cita no encontrada.' });
  if (cita.usuario_id !== req.user.id && req.user.rol !== 'administrador') {
    return res.status(403).json({ error: 'No puedes cancelar una cita de otro usuario.' });
  }
  if (cita.estado !== 'confirmada') {
    return res.status(400).json({ error: 'Solo se pueden cancelar citas confirmadas.' });
  }

  await pool.query(
    `UPDATE citas SET estado = 'cancelada', motivo_cancelacion = ? WHERE id = ?`,
    [motivo_cancelacion || null, req.params.id]
  );
  await crearNotificacion(cita.usuario_id, cita.id, 'cancelacion', 'Tu cita ha sido cancelada.');

  const [updated] = await pool.query('SELECT * FROM citas WHERE id = ?', [req.params.id]);
  res.json({ cita: updated[0] });
});

module.exports = router;
