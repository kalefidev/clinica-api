const { Router } = require('express');
const controller = require('../controllers/disponibilidadeController');
const validate = require('../middlewares/validate');
const schemas = require('../schemas');

const router = Router();

router.get('/', validate(schemas.disponibilidadeQuery, 'query'), controller.consultar);

module.exports = router;
