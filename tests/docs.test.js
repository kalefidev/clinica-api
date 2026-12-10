const fs = require('node:fs');
const path = require('node:path');
const request = require('supertest');
const yaml = require('yaml');
const app = require('../src/app');

test('GET /docs/ serve o Swagger UI', async () => {
  const res = await request(app).get('/docs/');
  expect(res.status).toBe(200);
  expect(res.text).toContain('swagger-ui');
  // Na Vercel o express.static é ignorado: os arquivos precisam vir do CDN.
  expect(res.text).toMatch(/cdn\.jsdelivr\.net\/npm\/swagger-ui-dist@[\d.]+\/swagger-ui\.css/);
  expect(res.text).toMatch(/cdn\.jsdelivr\.net\/npm\/swagger-ui-dist@[\d.]+\/swagger-ui-bundle\.js/);
});

test('o openapi.yaml cobre todas as rotas', () => {
  const doc = yaml.parse(fs.readFileSync(path.join(__dirname, '../docs/openapi.yaml'), 'utf8'));
  expect(Object.keys(doc.paths).sort()).toEqual(
    [
      '/health',
      '/pacientes',
      '/pacientes/{id}',
      '/profissionais',
      '/profissionais/{id}',
      '/agendamentos',
      '/agendamentos/{id}',
      '/agendamentos/{id}/cancelar',
      '/disponibilidade',
    ].sort()
  );
});
