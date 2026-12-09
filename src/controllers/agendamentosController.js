const Agendamento = require('../models/Agendamento');
const Paciente = require('../models/Paciente');
const Profissional = require('../models/Profissional');
const { slotValido, calcularFim } = require('../utils/agenda');
const { ErroApi } = require('../utils/erros');
const { intervaloDoDia } = require('../utils/tempo');

const relacionados = [
  { path: 'paciente', select: 'nome telefone' },
  { path: 'profissional', select: 'nome especialidade' },
];

const naoEncontrado = () => new ErroApi(404, 'NAO_ENCONTRADO', 'Agendamento não encontrado');

async function listar(req, res) {
  const { data, profissional, status } = req.validado.query;
  const filtro = {};
  if (data) filtro.inicio = intervaloDoDia(data);
  if (profissional) filtro.profissional = profissional;
  if (status) filtro.status = status;
  res.json(await Agendamento.find(filtro).sort({ inicio: 1 }).limit(100).populate(relacionados));
}

async function buscar(req, res) {
  const agendamento = await Agendamento.findById(req.validado.params.id).populate(relacionados);
  if (!agendamento) throw naoEncontrado();
  res.json(agendamento);
}

async function criar(req, res) {
  const { pacienteId, profissionalId, observacoes } = req.validado.body;
  const inicio = new Date(req.validado.body.inicio);

  const [paciente, profissional] = await Promise.all([
    Paciente.findById(pacienteId),
    Profissional.findById(profissionalId),
  ]);
  if (!paciente) throw new ErroApi(404, 'NAO_ENCONTRADO', 'Paciente não encontrado');
  if (!profissional) throw new ErroApi(404, 'NAO_ENCONTRADO', 'Profissional não encontrado');

  if (inicio <= new Date()) {
    throw new ErroApi(422, 'DATA_PASSADA', 'O início precisa ser no futuro');
  }
  if (!slotValido(profissional, inicio)) {
    throw new ErroApi(422, 'FORA_DA_AGENDA', 'Horário fora da agenda do profissional');
  }

  const fim = calcularFim(profissional, inicio);
  const sobreposto = await Agendamento.exists({
    profissional: profissional._id,
    ativo: true,
    inicio: { $lt: fim },
    fim: { $gt: inicio },
  });
  if (sobreposto) throw new ErroApi(409, 'CONFLITO_HORARIO', 'Horário já ocupado');

  // Se duas requisições passarem juntas pela checagem acima, o índice único recusa a segunda.
  // O índice cobre inícios iguais; na grade, horários diferentes não se sobrepõem.
  // Limite: uma agenda com faixas sobrepostas e desalinhadas ainda permitiria a corrida.
  const agendamento = await Agendamento.create({
    paciente: paciente._id,
    profissional: profissional._id,
    inicio,
    fim,
    observacoes,
  });
  res.status(201).json(await agendamento.populate(relacionados));
}

// O status entra no filtro: de dois cancelamentos simultâneos, só um altera.
async function cancelar(req, res) {
  const { id } = req.validado.params;
  const agendamento = await Agendamento.findOneAndUpdate(
    { _id: id, status: { $in: ['agendado', 'confirmado'] } },
    { status: 'cancelado', ativo: false },
    { returnDocument: 'after' }
  ).populate(relacionados);
  if (agendamento) return res.json(agendamento);
  if (!(await Agendamento.exists({ _id: id }))) throw naoEncontrado();
  throw new ErroApi(409, 'STATUS_INVALIDO', 'Só é possível cancelar um agendamento em aberto');
}

module.exports = { listar, buscar, criar, cancelar };
