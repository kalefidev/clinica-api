const request = require('supertest');
const app = require('../src/app');

const ana = {
  nome: 'Dra. Ana Souza',
  especialidade: 'Clínica Geral',
  agenda: [{ diaSemana: 1, inicio: '08:00', fim: '12:00' }],
};
const criar = (corpo = ana) =>
  request(app).post('/profissionais').set('x-api-key', 'chave-de-teste').send(corpo);

test('POST cria com consulta de 30 minutos por padrão', async () => {
  const res = await criar();
  expect(res.status).toBe(201);
  expect(res.body.duracaoConsultaMin).toBe(30);
});

test('POST recusa agenda vazia e faixa invertida', async () => {
  expect((await criar({ ...ana, agenda: [] })).status).toBe(400);
  const invertida = [{ diaSemana: 1, inicio: '12:00', fim: '08:00' }];
  expect((await criar({ ...ana, agenda: invertida })).status).toBe(400);
});

test('GET filtra por especialidade exata, sem diferenciar caixa', async () => {
  await criar();
  const achou = await request(app).get('/profissionais').query({ especialidade: 'clínica geral' });
  expect(achou.body[0].nome).toBe('Dra. Ana Souza');
  const parcial = await request(app).get('/profissionais').query({ especialidade: 'Clínica' });
  expect(parcial.body).toEqual([]);
});

test('GET por id: existente → 200, inexistente → 404', async () => {
  const { body } = await criar();
  expect((await request(app).get(`/profissionais/${body.id}`)).status).toBe(200);
  expect((await request(app).get('/profissionais/0123456789abcdef01234567')).status).toBe(404);
});
