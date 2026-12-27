const express = require('express');

const controller =
    require('../controllers/auth.controller');

const {
    verificarToken
} = require('../middlewares/auth.middleware');

const router = express.Router();

router.post('/login', controller.iniciarSesion);

router.get(
    '/perfil',
    verificarToken,
    controller.obtenerPerfil
);

module.exports = router;