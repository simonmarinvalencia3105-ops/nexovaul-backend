require('dotenv').config();
const bcrypt = require('bcryptjs');
const pool = require('../config/db');

(async () => {
  console.log('Sembrando datos iniciales...');

  const especialidades = [
    ['Medicina General', 'Atencion medica primaria y valoracion general del paciente.'],
    ['Odontologia', 'Cuidado y tratamiento de la salud oral.'],
    ['Pediatria', 'Atencion medica especializada en ninos y adolescentes.'],
    ['Psicologia', 'Atencion y acompanamiento en salud mental.'],
    ['Dermatologia', 'Diagnostico y tratamiento de enfermedades de la piel.'],
  ];

  const especialidadIds = {};
  for (const [nombre, descripcion] of especialidades) {
    const [existing] = await pool.query('SELECT id FROM especialidades WHERE nombre = ?', [nombre]);
    if (existing.length > 0) {
      especialidadIds[nombre] = existing[0].id;
      continue;
    }
    const [result] = await pool.query(
      'INSERT INTO especialidades (nombre, descripcion) VALUES (?, ?)',
      [nombre, descripcion]
    );
    especialidadIds[nombre] = result.insertId;
    console.log(' - especialidad creada:', nombre);
  }

  const especialistas = [
    ['Valeria', 'Bedoya', 'Medicina General', 'valeria.bedoya@mydoctor.app'],
    ['Simon', 'Marin', 'Odontologia', 'simon.marin@mydoctor.app'],
    ['Salome', 'Santiesteban', 'Pediatria', 'salome.santiesteban@mydoctor.app'],
  ];

  for (const [nombre, apellido, especialidad, correo] of especialistas) {
    const [existing] = await pool.query(
      'SELECT id FROM especialistas WHERE correo = ?',
      [correo]
    );
    let especialistaId;
    if (existing.length > 0) {
      especialistaId = existing[0].id;
    } else {
      const [result] = await pool.query(
        'INSERT INTO especialistas (nombre, apellido, especialidad_id, correo) VALUES (?, ?, ?, ?)',
        [nombre, apellido, especialidadIds[especialidad], correo]
      );
      especialistaId = result.insertId;
      console.log(' - especialista creado:', nombre, apellido);
    }

    const [horarios] = await pool.query(
      'SELECT id FROM horarios_disponibles WHERE especialista_id = ?',
      [especialistaId]
    );
    if (horarios.length === 0) {
      const bloques = [
        ['Lunes', '08:00:00', '12:00:00'],
        ['Miercoles', '14:00:00', '18:00:00'],
        ['Viernes', '08:00:00', '12:00:00'],
      ];
      for (const [dia, inicio, fin] of bloques) {
        await pool.query(
          'INSERT INTO horarios_disponibles (especialista_id, dia_semana, hora_inicio, hora_fin) VALUES (?, ?, ?, ?)',
          [especialistaId, dia, inicio, fin]
        );
      }
      console.log('   horarios creados para', nombre);
    }
  }

  const adminCorreo = 'admin@mydoctor.app';
  const [adminExiste] = await pool.query('SELECT id FROM usuarios WHERE correo = ?', [adminCorreo]);
  if (adminExiste.length === 0) {
    const hash = await bcrypt.hash('Admin1234', 10);
    await pool.query(
      `INSERT INTO usuarios (nombre, apellido, documento, correo, contrasena, rol)
       VALUES ('Admin', 'MyDoctor', '000000000', ?, ?, 'administrador')`,
      [adminCorreo, hash]
    );
    console.log(' - usuario administrador creado:', adminCorreo, '(contrasena: Admin1234)');
  }

  console.log('Datos iniciales listos.');
  process.exit(0);
})().catch((err) => {
  console.error('Error al sembrar datos:', err.message);
  process.exit(1);
});
