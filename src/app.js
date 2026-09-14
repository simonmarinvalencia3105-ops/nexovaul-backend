require('dotenv').config();
const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/auth.routes');
const usuariosRoutes = require('./routes/usuarios.routes');
const especialidadesRoutes = require('./routes/especialidades.routes');
const especialistasRoutes = require('./routes/especialistas.routes');
const citasRoutes = require('./routes/citas.routes');
const notificacionesRoutes = require('./routes/notificaciones.routes');

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ status: 'ok', proyecto: 'MY_DOCTOR / MyDoctor' }));

app.use('/api/auth', authRoutes);
app.use('/api/usuarios', usuariosRoutes);
app.use('/api/especialidades', especialidadesRoutes);
app.use('/api/especialistas', especialistasRoutes);
app.use('/api/citas', citasRoutes);
app.use('/api/notificaciones', notificacionesRoutes);

// 404
app.use((req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada.' });
});

// Manejador de errores centralizado (Express 5 reenvia rechazos async aqui automaticamente)
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || 'Error interno del servidor.' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor MY_DOCTOR/MyDoctor corriendo en el puerto ${PORT}`);
});

module.exports = app;
