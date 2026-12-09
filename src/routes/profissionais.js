const { Router } = require('express');
const controller = require('../controllers/profissionaisController');
const { exigirApiKey } = require('../middlewares/apiKey');
const validate = require('../middlewares/validate');
const schemas = require('../schemas');

const router = Router();

router.get('/', validate(schemas.profissionalListar, 'query'), controller.listar);
router.get('/:id', validate(schemas.idParam, 'params'), controller.buscar);
router.post('/', exigirApiKey, validate(schemas.profissionalCriar), controller.criar);

module.exports = router;
