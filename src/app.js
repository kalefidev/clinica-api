const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const swaggerUi = require('swagger-ui-express');
const yaml = require('yaml');
const { conectar } = require('./config/db');
const errorHandler = require('./middlewares/errorHandler');
const { ErroApi } = require('./utils/erros');

const app = express();
app.use(express.json({ limit: '100kb' }));

app.get('/health', (req, res) => res.json({ status: 'ok' }));

const openapi = yaml.parse(fs.readFileSync(path.join(__dirname, '../docs/openapi.yaml'), 'utf8'));
// A Vercel ignora o express.static, então o CSS e o JS do Swagger UI vêm do CDN.
const cdn = 'https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.36.0';
app.use(
  '/docs',
  swaggerUi.serve,
  swaggerUi.setup(openapi, {
    customCssUrl: `${cdn}/swagger-ui.css`,
    customJs: [`${cdn}/swagger-ui-bundle.js`, `${cdn}/swagger-ui-standalone-preset.js`],
  })
);

const comBanco = async (req, res, next) => {
  await conectar();
  next();
};
app.use('/pacientes', comBanco, require('./routes/pacientes'));
app.use('/profissionais', comBanco, require('./routes/profissionais'));
app.use('/agendamentos', comBanco, require('./routes/agendamentos'));
app.use('/disponibilidade', comBanco, require('./routes/disponibilidade'));

app.use(() => {
  throw new ErroApi(404, 'NAO_ENCONTRADO', 'Rota não encontrada');
});
app.use(errorHandler);

module.exports = app;

if (require.main === module) {
  const porta = process.env.PORT || 3000;
  app.listen(porta, () => console.log(`API ouvindo na porta ${porta}`));
}
