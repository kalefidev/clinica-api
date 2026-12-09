const { createHash, timingSafeEqual } = require('node:crypto');
const { ErroApi } = require('../utils/erros');

const hash = (texto) => createHash('sha256').update(texto).digest();

// Sem API_KEY configurada, toda escrita é recusada.
function exigirApiKey(req, res, next) {
  const esperada = process.env.API_KEY;
  if (!esperada || !timingSafeEqual(hash(req.get('x-api-key') ?? ''), hash(esperada))) {
    throw new ErroApi(401, 'NAO_AUTORIZADO', 'Informe um x-api-key válido');
  }
  next();
}

module.exports = { exigirApiKey };
