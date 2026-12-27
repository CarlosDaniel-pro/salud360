const express = require('express');
const controller =
    require('../controllers/especialidades.controller');

const router = express.Router();

router.get('/', controller.obtenerEspecialidades);

module.exports = router;