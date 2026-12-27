const express = require('express');
const controller =
    require('../controllers/medicos.controller');

const router = express.Router();

router.get('/', controller.obtenerMedicos);
router.get('/:id/horarios', controller.obtenerHorarios);

module.exports = router;