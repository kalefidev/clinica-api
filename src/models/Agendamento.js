const mongoose = require('mongoose');
const opcoesJson = require('./opcoesJson');

const schema = new mongoose.Schema(
  {
    paciente: { type: mongoose.Schema.Types.ObjectId, ref: 'Paciente', required: true },
    profissional: { type: mongoose.Schema.Types.ObjectId, ref: 'Profissional', required: true },
    inicio: { type: Date, required: true },
    fim: { type: Date, required: true },
    status: {
      type: String,
      enum: ['agendado', 'confirmado', 'cancelado', 'concluido'],
      default: 'agendado',
    },
    // false quando cancelado: libera o horário no índice único abaixo.
    ativo: { type: Boolean, default: true },
    observacoes: { type: String, trim: true },
  },
  {
    timestamps: { createdAt: 'criadoEm', updatedAt: 'atualizadoEm' },
    toJSON: opcoesJson,
  }
);

// Impede reserva dupla mesmo com requisições simultâneas.
schema.index(
  { profissional: 1, inicio: 1 },
  { unique: true, partialFilterExpression: { ativo: true } }
);

module.exports = mongoose.model('Agendamento', schema);
