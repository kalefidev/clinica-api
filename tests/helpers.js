const Paciente = require('../src/models/Paciente');
const Profissional = require('../src/models/Profissional');
const { hojeLocal } = require('../src/utils/tempo');

const API_KEY = { 'x-api-key': 'chave-de-teste' };

// Próxima ocorrência do dia da semana (0 = domingo), sempre a partir de amanhã.
function proximaData(diaSemana) {
  const dia = new Date(`${hojeLocal()}T00:00:00Z`);
  do dia.setUTCDate(dia.getUTCDate() + 1);
  while (dia.getUTCDay() !== diaSemana);
  return dia.toISOString().slice(0, 10);
}

const iso = (data, hora) => `${data}T${hora}:00-03:00`;

const criarProfissional = (over = {}) =>
  Profissional.create({
    nome: 'Dra. Ana Souza',
    especialidade: 'Clínica Geral',
    duracaoConsultaMin: 30,
    agenda: [1, 2, 3, 4, 5].flatMap((diaSemana) => [
      { diaSemana, inicio: '08:00', fim: '12:00' },
      { diaSemana, inicio: '14:00', fim: '18:00' },
    ]),
    ...over,
  });

const criarPaciente = (over = {}) =>
  Paciente.create({ nome: 'Maria Oliveira', telefone: '11900000001', ...over });

module.exports = { API_KEY, proximaData, iso, criarProfissional, criarPaciente };
