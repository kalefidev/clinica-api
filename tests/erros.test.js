const request = require('supertest');
const app = require('../src/app');
const Paciente = require('../src/models/Paciente');

test('rota inexistente → 404 NAO_ENCONTRADO', async () => {
  const res = await request(app).get('/rota-inexistente');
  expect(res.status).toBe(404);
  expect(res.body.erro.codigo).toBe('NAO_ENCONTRADO');
});

test('corpo que não é JSON → 400 JSON_INVALIDO', async () => {
  const res = await request(app)
    .post('/pacientes')
    .set('Content-Type', 'application/json')
    .send('{nome:');
  expect(res.status).toBe(400);
  expect(res.body.erro.codigo).toBe('JSON_INVALIDO');
});

test('erro inesperado → 500 INTERNO sem stack', async () => {
  jest.spyOn(console, 'error').mockImplementationOnce(() => {});
  jest.spyOn(Paciente, 'find').mockImplementationOnce(() => {
    throw new Error('boom');
  });
  const res = await request(app).get('/pacientes');
  expect(res.status).toBe(500);
  expect(res.body.erro.codigo).toBe('INTERNO');
  expect(JSON.stringify(res.body)).not.toMatch(/boom|stack/);
});
