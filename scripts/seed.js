// Dados fictícios de demonstração. Pode rodar várias vezes sem duplicar.
const mongoose = require('mongoose');
const { conectar } = require('../src/config/db');
const Paciente = require('../src/models/Paciente');
const Profissional = require('../src/models/Profissional');

const faixas = (dias, inicio, fim) => dias.map((diaSemana) => ({ diaSemana, inicio, fim }));
const semana = [1, 2, 3, 4, 5];

const profissionais = [
  {
    nome: 'Dra. Ana Souza',
    especialidade: 'Clínica Geral',
    duracaoConsultaMin: 30,
    agenda: [...faixas(semana, '08:00', '12:00'), ...faixas(semana, '14:00', '18:00')],
  },
  {
    nome: 'Dr. Bruno Lima',
    especialidade: 'Dermatologia',
    duracaoConsultaMin: 30,
    agenda: faixas([1, 3, 5], '08:00', '12:00'),
  },
  {
    nome: 'Dra. Carla Mendes',
    especialidade: 'Cardiologia',
    duracaoConsultaMin: 60,
    agenda: faixas([2, 4], '13:00', '18:00'),
  },
];

const pacientes = [
  { nome: 'Maria Oliveira', telefone: '11900000001' },
  { nome: 'João Pereira', telefone: '21900000002' },
  { nome: 'Lucas Almeida', telefone: '31900000003' },
];

async function semear(Model, chave, itens) {
  for (const item of itens) {
    const doc = await Model.findOneAndUpdate({ [chave]: item[chave] }, item, {
      upsert: true,
      returnDocument: 'after',
      runValidators: true,
    });
    console.log(`${Model.modelName}: ${doc.nome} (${doc.id})`);
  }
}

async function main() {
  await conectar();
  await semear(Profissional, 'nome', profissionais);
  await semear(Paciente, 'telefone', pacientes);
}

main()
  .catch((erro) => {
    console.error(erro.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
