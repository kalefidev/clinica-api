const { Router } = require('express');
const controller = require('../controllers/agendamentosController');
const { exigirApiKey } = require('../middlewares/apiKey');
const validate = require('../middlewares/validate');
const schemas = require('../schemas');

const router = Router();

router.post('/', exigirApiKey, validate(schemas.agendamentoCriar), controller.criar);

module.exports = router;
