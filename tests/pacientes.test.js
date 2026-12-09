const request = require('supertest');
const app = require('../src/app');

const maria = { nome: 'Maria Oliveira', telefone: '(11) 90000-0001' };
const criar = (corpo = maria) =>
  request(app).post('/pacientes').set('x-api-key', 'chave-de-teste').send(corpo);
const atualizar = (id, corpo) =>
  request(app).patch(`/pacientes/${id}`).set('x-api-key', 'chave-de-teste').send(corpo);

test('POST sem x-api-key → 401', async () => {
  const res = await request(app).post('/pacientes').send(maria);
  expect(res.status).toBe(401);
  expect(res.body.erro.codigo).toBe('NAO_AUTORIZADO');
});

test('POST cria e normaliza o telefone', async () => {
  const res = await criar();
  expect(res.status).toBe(201);
  expect(res.body.telefone).toBe('11900000001');
  expect(res.body.id).toBeDefined();
  expect(res.body._id).toBeUndefined();
});

test('POST com nome vazio → 400 apontando o campo', async () => {
  const res = await criar({ nome: '', telefone: '11900000001' });
  expect(res.status).toBe(400);
  expect(res.body.erro.codigo).toBe('VALIDACAO');
  expect(res.body.erro.detalhes).toEqual(
    expect.arrayContaining([expect.objectContaining({ campo: 'nome' })])
  );
});

test('POST com telefone repetido → 409 DUPLICADO', async () => {
  await criar();
  const res = await criar();
  expect(res.status).toBe(409);
  expect(res.body.erro.codigo).toBe('DUPLICADO');
});

test('GET filtra por nome parcial e aceita caracteres de regex', async () => {
  await criar();
  const achou = await request(app).get('/pacientes?nome=mar');
  expect(achou.body.dados[0].nome).toBe('Maria Oliveira');
  const regex = await request(app).get('/pacientes?nome=(');
  expect(regex.status).toBe(200);
  expect(regex.body.dados).toEqual([]);
});

test('GET filtra por telefone com máscara', async () => {
  await criar();
  await criar({ nome: 'João Pereira', telefone: '21900000002' });
  const res = await request(app).get('/pacientes').query({ telefone: '(11) 90000-0001' });
  expect(res.body.dados).toHaveLength(1);
});

test('GET pagina os resultados', async () => {
  await criar();
  await criar({ nome: 'João Pereira', telefone: '21900000002' });
  await criar({ nome: 'Lucas Almeida', telefone: '31900000003' });
  const res = await request(app).get('/pacientes?limite=2&pagina=2');
  expect(res.body.dados).toHaveLength(1);
  expect(res.body.total).toBe(3);
});

test('GET por id: inexistente → 404, malformado → 400', async () => {
  const inexistente = await request(app).get('/pacientes/0123456789abcdef01234567');
  expect(inexistente.status).toBe(404);
  const malformado = await request(app).get('/pacientes/abc');
  expect(malformado.status).toBe(400);
  expect(malformado.body.erro.codigo).toBe('VALIDACAO');
});

test('PATCH atualiza; corpo vazio → 400', async () => {
  const { body } = await criar();
  const ok = await atualizar(body.id, { email: 'maria@exemplo.com' });
  expect(ok.status).toBe(200);
  expect(ok.body.email).toBe('maria@exemplo.com');
  expect((await atualizar(body.id, {})).status).toBe(400);
});
