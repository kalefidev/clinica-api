const mongoose = require('mongoose');
const opcoesJson = require('./opcoesJson');

const schema = new mongoose.Schema(
  {
    nome: { type: String, required: true, trim: true },
    telefone: { type: String, required: true, unique: true, match: /^[1-9]{2}9?\d{8}$/ },
    email: { type: String, trim: true, lowercase: true },
    dataNascimento: Date,
  },
  {
    timestamps: { createdAt: 'criadoEm', updatedAt: 'atualizadoEm' },
    toJSON: opcoesJson,
  }
);

module.exports = mongoose.model('Paciente', schema);
