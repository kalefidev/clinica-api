const mongoose = require('mongoose');
const opcoesJson = require('./opcoesJson');

const hora = { type: String, required: true, match: /^\d{2}:\d{2}$/ };

const faixa = new mongoose.Schema(
  {
    diaSemana: { type: Number, required: true, min: 0, max: 6 },
    inicio: hora,
    fim: hora,
  },
  { _id: false }
);

const schema = new mongoose.Schema(
  {
    nome: { type: String, required: true, trim: true },
    especialidade: { type: String, required: true, trim: true },
    duracaoConsultaMin: { type: Number, default: 30, min: 10, max: 240 },
    agenda: {
      type: [faixa],
      validate: [(faixas) => faixas.length > 0, 'A agenda precisa de ao menos uma faixa'],
    },
  },
  {
    timestamps: { createdAt: 'criadoEm', updatedAt: 'atualizadoEm' },
    toJSON: opcoesJson,
  }
);

module.exports = mongoose.model('Profissional', schema);
