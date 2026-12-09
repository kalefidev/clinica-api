const request = require('supertest');
const app = require('../src/app');
const Agendamento = require('../src/models/Agendamento');
const { hojeLocal, paraDate, partesLocais } = require('../src/utils/tempo');
const { API_KEY, proximaData, iso, criarProfissional, criarPaciente } = require('./helpers');

const seg = proximaData(1);
let paciente;
let profissional;

// O índice único precisa existir antes do teste de concorrência.
beforeAll(() => Agendamento.init());
beforeEach(async () => {
  [paciente, profissional] = await Promise.all([criarPaciente(), criarProfissional()]);
});

const corpo = (over = {}) => ({
  pacienteId: paciente.id,
  profissionalId: profissional.id,
  inicio: iso(seg, '08:00'),
  ...over,
});
const criar = (over) => request(app).post('/agendamentos').set(API_KEY).send(corpo(over));

describe('POST /agendamentos', () => {
  test('cria com status agendado e fim = início + 30 min', async () => {
    const res = await criar();
    expect(res.status).toBe(201);
    expect(res.body.status).toBe('agendado');
    expect(Date.parse(res.body.fim) - Date.parse(res.body.inicio)).toBe(30 * 60000);
    expect(res.body.paciente.nome).toBe('Maria Oliveira');
    expect(res.body.profissional.nome).toBe('Dra. Ana Souza');
  });

  test('mesmo horário de novo → 409', async () => {
    await criar();
    const res = await criar();
    expect(res.status).toBe(409);
    expect(res.body.erro.codigo).toBe('CONFLITO_HORARIO');
  });

  test('sobreposição com início diferente → 409', async () => {
    // Consulta de 60 min já marcada às 08:00 ocupa também as 08:30.
    await Agendamento.create({
      paciente: paciente.id,
      profissional: profissional.id,
      inicio: new Date(iso(seg, '08:00')),
      fim: new Date(iso(seg, '09:00')),
    });
    const res = await criar({ inicio: iso(seg, '08:30') });
    expect(res.status).toBe(409);
    expect(res.body.erro.codigo).toBe('CONFLITO_HORARIO');
  });

  test('duas requisições simultâneas: só uma passa', async () => {
    const respostas = await Promise.all([criar(), criar()]);
    expect(respostas.map((r) => r.status).sort()).toEqual([201, 409]);
  });

  test.each([
    ['fora da grade', iso(seg, '08:15')],
    ['domingo', iso(proximaData(0), '08:00')],
  ])('%s → 422 FORA_DA_AGENDA', async (_caso, inicio) => {
    const res = await criar({ inicio });
    expect(res.status).toBe(422);
    expect(res.body.erro.codigo).toBe('FORA_DA_AGENDA');
  });

  test('início ontem → 422 DATA_PASSADA', async () => {
    const ontem = partesLocais(new Date(paraDate(hojeLocal(), '12:00') - 24 * 3600000)).data;
    const res = await criar({ inicio: iso(ontem, '08:00') });
    expect(res.status).toBe(422);
    expect(res.body.erro.codigo).toBe('DATA_PASSADA');
  });

  test.each([['pacienteId'], ['profissionalId']])('%s inexistente → 404', async (campo) => {
    const res = await criar({ [campo]: '0123456789abcdef01234567' });
    expect(res.status).toBe(404);
  });

  test('sem x-api-key → 401', async () => {
    const res = await request(app).post('/agendamentos').send(corpo());
    expect(res.status).toBe(401);
  });

  test('inicio sem offset → 400 VALIDACAO', async () => {
    const res = await criar({ inicio: `${seg}T08:00` });
    expect(res.status).toBe(400);
    expect(res.body.erro.codigo).toBe('VALIDACAO');
  });
});

describe('listar, detalhar e cancelar', () => {
  const cancelar = (id) => request(app).patch(`/agendamentos/${id}/cancelar`).set(API_KEY);

  test('GET filtra por data e profissional, ordenado por início', async () => {
    await criar({ inicio: iso(seg, '09:00') });
    await criar({ inicio: iso(seg, '08:00') });
    await criar({ inicio: iso(proximaData(3), '08:00') });
    const res = await request(app)
      .get('/agendamentos')
      .query({ data: seg, profissional: profissional.id });
    expect(res.status).toBe(200);
    expect(res.body.map((a) => a.inicio)).toEqual([
      new Date(iso(seg, '08:00')).toISOString(),
      new Date(iso(seg, '09:00')).toISOString(),
    ]);
    expect(res.body[0].paciente.nome).toBe('Maria Oliveira');
    expect(res.body[0].profissional.nome).toBe('Dra. Ana Souza');
  });

  test('GET filtra por status', async () => {
    const { body } = await criar();
    await criar({ inicio: iso(seg, '09:00') });
    await cancelar(body.id);
    const res = await request(app).get('/agendamentos?status=cancelado');
    expect(res.body.map((a) => a.id)).toEqual([body.id]);
  });

  test('GET por id → 200; inexistente → 404', async () => {
    const { body } = await criar();
    const achou = await request(app).get(`/agendamentos/${body.id}`);
    expect(achou.status).toBe(200);
    expect(achou.body.paciente.telefone).toBe('11900000001');
    expect((await request(app).get('/agendamentos/0123456789abcdef01234567')).status).toBe(404);
  });

  test('cancelar libera o horário; cancelar de novo → 409', async () => {
    const { body } = await criar();
    const primeira = await cancelar(body.id);
    expect(primeira.status).toBe(200);
    expect(primeira.body.status).toBe('cancelado');
    const segunda = await cancelar(body.id);
    expect(segunda.status).toBe(409);
    expect(segunda.body.erro.codigo).toBe('STATUS_INVALIDO');
    expect((await criar()).status).toBe(201);
  });

  test('cancelar: concluído → 409, inexistente → 404, sem chave → 401', async () => {
    const { body } = await criar();
    await Agendamento.findByIdAndUpdate(body.id, { status: 'concluido' });
    expect((await cancelar(body.id)).status).toBe(409);
    expect((await cancelar('0123456789abcdef01234567')).status).toBe(404);
    expect((await request(app).patch(`/agendamentos/${body.id}/cancelar`)).status).toBe(401);
  });
});
