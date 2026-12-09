const { ErroApi } = require('../utils/erros');

// Express 5 não deixa sobrescrever req.query: o resultado vai para req.validado.
function validate(schema, origem = 'body') {
  return (req, res, next) => {
    const resultado = schema.safeParse(req[origem] ?? {});
    if (!resultado.success) {
      const detalhes = resultado.error.issues.map((i) => ({
        campo: i.path.join('.'),
        mensagem: i.message,
      }));
      throw new ErroApi(400, 'VALIDACAO', 'Dados inválidos', detalhes);
    }
    req.validado = { ...req.validado, [origem]: resultado.data };
    next();
  };
}

module.exports = validate;
