const Profissional = require('../models/Profissional');
const { ErroApi } = require('../utils/erros');
const { escaparRegex } = require('../utils/regex');

async function listar(req, res) {
  const { especialidade } = req.validado.query;
  const filtro = especialidade
    ? { especialidade: new RegExp(`^${escaparRegex(especialidade)}$`, 'i') }
    : {};
  res.json(await Profissional.find(filtro).sort({ nome: 1 }));
}

async function buscar(req, res) {
  const profissional = await Profissional.findById(req.validado.params.id);
  if (!profissional) throw new ErroApi(404, 'NAO_ENCONTRADO', 'Profissional não encontrado');
  res.json(profissional);
}

async function criar(req, res) {
  res.status(201).json(await Profissional.create(req.validado.body));
}

module.exports = { listar, buscar, criar };
