const mongoose = require('mongoose');
const Paciente = require('../src/models/Paciente');
const Profissional = require('../src/models/Profissional');
const Agendamento = require('../src/models/Agendamento');

const agenda = [{ diaSemana: 1, inicio: '08:00', fim: '12:00' }];

function dadosAgendamento(extra) {
  return {
    paciente: new mongoose.Types.ObjectId(),
    profissional: new mongoose.Types.ObjectId(),
    inicio: new Date('2026-12-14T11:00:00Z'),
    fim: new Date('2026-12-14T11:30:00Z'),
    ...extra,
  };
}

test('Paciente exige nome', async () => {
  await expect(Paciente.create({ telefone: '11900000001' })).rejects.toThrow(
    mongoose.Error.ValidationError
  );
});

test('Paciente valida o formato do telefone', async () => {
  await expect(
    new Paciente({ nome: 'Maria Oliveira', telefone: '11900000001' }).validate()
  ).resolves.toBeUndefined();
  await expect(
    new Paciente({ nome: 'Maria Oliveira', telefone: '900000001' }).validate()
  ).rejects.toThrow(mongoose.Error.ValidationError);
});

test('Profissional exige agenda não vazia', async () => {
  const prof = new Profissional({ nome: 'Dra. Ana Souza', especialidade: 'Clínica Geral', agenda: [] });

  await expect(prof.validate()).rejects.toThrow(mongoose.Error.ValidationError);
});

test('Profissional tem consulta de 30 minutos por padrão', () => {
  const prof = new Profissional({ nome: 'Dra. Ana Souza', especialidade: 'Clínica Geral', agenda });

  expect(prof.duracaoConsultaMin).toBe(30);
});

test('não permite dois agendamentos ativos no mesmo horário', async () => {
  await Agendamento.init();
  const dados = dadosAgendamento();
  await Agendamento.create(dados);

  await expect(Agendamento.create(dados)).rejects.toMatchObject({ code: 11000 });
});

test('agendamento inativo libera o horário', async () => {
  await Agendamento.init();
  const dados = dadosAgendamento();
  await Agendamento.create({ ...dados, status: 'cancelado', ativo: false });

  await expect(Agendamento.create(dados)).resolves.toMatchObject({
    status: 'agendado',
    ativo: true,
  });
});

test.each([
  ['Paciente', new Paciente({ nome: 'Maria Oliveira', telefone: '11900000001' })],
  ['Profissional', new Profissional({ nome: 'Dra. Ana Souza', especialidade: 'Clínica Geral', agenda })],
  ['Agendamento', new Agendamento(dadosAgendamento())],
])('toJSON de %s expõe id e esconde _id e __v', (_nome, doc) => {
  const json = doc.toJSON();

  expect(json.id).toBe(doc._id.toString());
  expect(json).not.toHaveProperty('_id');
  expect(json).not.toHaveProperty('__v');
});
