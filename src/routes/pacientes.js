const { Router } = require('express');
const controller = require('../controllers/pacientesController');
const { exigirApiKey } = require('../middlewares/apiKey');
const validate = require('../middlewares/validate');
const schemas = require('../schemas');

const router = Router();
const id = validate(schemas.idParam, 'params');

router.get('/', validate(schemas.pacienteListar, 'query'), controller.listar);
router.get('/:id', id, controller.buscar);
router.post('/', exigirApiKey, validate(schemas.pacienteCriar), controller.criar);
router.patch('/:id', exigirApiKey, id, validate(schemas.pacienteAtualizar), controller.atualizar);

module.exports = router;
