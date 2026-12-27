require('dotenv').config();

const express = require('express');
const cors = require('cors');

const authRoutes =
    require('./routes/auth.routes');

const medicosRoutes =
    require('./routes/medicos.routes');

const especialidadesRoutes =
    require('./routes/especialidades.routes');

const citasRoutes =
    require('./routes/citas.routes');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
    res.json({
        mensaje: 'API Salud360 funcionando'
    });
});

app.use('/api/auth', authRoutes);
app.use('/api/medicos', medicosRoutes);
app.use(
    '/api/especialidades',
    especialidadesRoutes
);
app.use('/api/citas', citasRoutes);

const puerto = process.env.PORT || 3000;

app.listen(puerto, '0.0.0.0', () => {
    console.log(
        `Servidor ejecutándose en ` +
        `http://localhost:${puerto}`
    );
});