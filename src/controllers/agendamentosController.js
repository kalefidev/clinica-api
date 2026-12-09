const Agendamento = require('../models/Agendamento');
const Paciente = require('../models/Paciente');
const Profissional = require('../models/Profissional');
const { slotValido, calcularFim } = require('../utils/agenda');
const { ErroApi } = require('../utils/erros');

const relacionados = [
  { path: 'paciente', select: 'nome telefone' },
  { path: 'profissional', select: 'nome especialidade' },
];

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
  const agendamento = await Agendamento.create({
    paciente: paciente._id,
    profissional: profissional._id,
    inicio,
    fim,
    observacoes,
  });
  res.status(201).json(await agendamento.populate(relacionados));
}

module.exports = { criar };
