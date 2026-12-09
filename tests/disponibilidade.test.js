const request = require('supertest');
const app = require('../src/app');
const Agendamento = require('../src/models/Agendamento');
const { proximaData, iso, criarProfissional, criarPaciente } = require('./helpers');

const seg = proximaData(1);
let paciente;
let ana;

beforeEach(async () => {
  [paciente, ana] = await Promise.all([criarPaciente(), criarProfissional()]);
});

const ocupar = (hora, over = {}) =>
  Agendamento.create({
    paciente: paciente.id,
    profissional: ana.id,
    inicio: new Date(iso(seg, hora)),
    fim: new Date(Date.parse(iso(seg, hora)) + 30 * 60000),
    ...over,
  });
const consultar = (query) => request(app).get('/disponibilidade').query(query);

test('desconta o horário ocupado', async () => {
  await ocupar('08:30');
  const res = await consultar({ data: seg });
  expect(res.status).toBe(200);
  expect(res.body.data).toBe(seg);
  expect(res.body.profissionais).toHaveLength(1);
  const [prof] = res.body.profissionais;
  expect(prof).toMatchObject({ id: ana.id, nome: 'Dra. Ana Souza', especialidade: 'Clínica Geral' });
  expect(prof.horarios).toHaveLength(15);
  expect(prof.horarios).not.toContain('08:30');
});

test('agendamento cancelado não ocupa horário', async () => {
  await ocupar('08:30', { status: 'cancelado', ativo: false });
  const res = await consultar({ data: seg });
  expect(res.body.profissionais[0].horarios).toHaveLength(16);
});

test('filtra por especialidade e por profissional', async () => {
  const bruno = await criarProfissional({ nome: 'Dr. Bruno Lima', especialidade: 'Dermatologia' });
  const porEspecialidade = await consultar({ data: seg, especialidade: 'dermatologia' });
  expect(porEspecialidade.body.profissionais.map((p) => p.id)).toEqual([bruno.id]);
  const porProfissional = await consultar({ data: seg, profissional: ana.id });
  expect(porProfissional.body.profissionais.map((p) => p.id)).toEqual([ana.id]);
});

test('sem data → 400', async () => {
  const res = await consultar({});
  expect(res.status).toBe(400);
  expect(res.body.erro.codigo).toBe('VALIDACAO');
});

test('domingo → profissional aparece sem horários', async () => {
  const res = await consultar({ data: proximaData(0) });
  expect(res.body.profissionais[0].horarios).toEqual([]);
});
