const Paciente = require('../models/Paciente');
const { ErroApi } = require('../utils/erros');
const { escaparRegex } = require('../utils/regex');

function exigir(paciente) {
  if (!paciente) throw new ErroApi(404, 'NAO_ENCONTRADO', 'Paciente não encontrado');
  return paciente;
}

async function listar(req, res) {
  const { nome, telefone, pagina, limite } = req.validado.query;
  const filtro = {};
  if (nome) filtro.nome = new RegExp(escaparRegex(nome), 'i');
  if (telefone !== undefined) filtro.telefone = telefone;
  const [dados, total] = await Promise.all([
    Paciente.find(filtro).sort({ nome: 1 }).skip((pagina - 1) * limite).limit(limite),
    Paciente.countDocuments(filtro),
  ]);
  res.json({ dados, pagina, limite, total });
}

async function buscar(req, res) {
  res.json(exigir(await Paciente.findById(req.validado.params.id)));
}

async function criar(req, res) {
  res.status(201).json(await Paciente.create(req.validado.body));
}

async function atualizar(req, res) {
  const paciente = await Paciente.findByIdAndUpdate(req.validado.params.id, req.validado.body, {
    returnDocument: 'after',
    runValidators: true,
  });
  res.json(exigir(paciente));
}

module.exports = { listar, buscar, criar, atualizar };
