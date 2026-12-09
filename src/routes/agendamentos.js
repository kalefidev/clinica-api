const { Router } = require('express');
const controller = require('../controllers/agendamentosController');
const { exigirApiKey } = require('../middlewares/apiKey');
const validate = require('../middlewares/validate');
const schemas = require('../schemas');

const router = Router();
const id = validate(schemas.idParam, 'params');

router.get('/', validate(schemas.agendamentoListar, 'query'), controller.listar);
router.get('/:id', id, controller.buscar);

router.post('/', exigirApiKey, validate(schemas.agendamentoCriar), controller.criar);
router.patch('/:id/cancelar', exigirApiKey, id, controller.cancelar);

module.exports = router;
