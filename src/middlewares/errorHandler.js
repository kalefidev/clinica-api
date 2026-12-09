const mongoose = require('mongoose');
const { ErroApi } = require('../utils/erros');

function traduzir(err) {
  if (err instanceof ErroApi) return err;
  if (err.type === 'entity.parse.failed') {
    return new ErroApi(400, 'JSON_INVALIDO', 'O corpo não é um JSON válido');
  }
  if (err instanceof mongoose.Error.ValidationError || err instanceof mongoose.Error.CastError) {
    return new ErroApi(400, 'VALIDACAO', 'Dados inválidos');
  }
  if (err.code === 11000 && err.keyPattern?.telefone) {
    return new ErroApi(409, 'DUPLICADO', 'Telefone já cadastrado');
  }
  if (err.code === 11000 && err.keyPattern?.inicio) {
    return new ErroApi(409, 'CONFLITO_HORARIO', 'Horário já ocupado');
  }
  // Outros erros 4xx do parser de corpo (ex.: corpo grande demais).
  if (err.status >= 400 && err.status < 500) {
    return new ErroApi(err.status, 'VALIDACAO', 'Requisição inválida');
  }
  console.error(err);
  return new ErroApi(500, 'INTERNO', 'Erro inesperado');
}

// Os 4 parâmetros são obrigatórios para o Express reconhecer o handler de erro.
function errorHandler(err, req, res, _next) {
  const { status, codigo, message: mensagem, detalhes } = traduzir(err);
  res.status(status).json({ erro: { codigo, mensagem, detalhes } });
}

module.exports = errorHandler;
