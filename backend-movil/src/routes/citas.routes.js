const express = require('express');

const controller =
    require('../controllers/citas.controller');

const {
    verificarToken,
    permitirRoles
} = require('../middlewares/auth.middleware');

const router = express.Router();

router.get(
    '/',
    verificarToken,
    permitirRoles(
        'MEDICO',
        'RECEPCIONISTA'
    ),
    controller.obtenerCitas
);

module.exports = router;