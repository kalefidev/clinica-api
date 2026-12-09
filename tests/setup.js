const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { conectar } = require('../src/config/db');

process.env.API_KEY = 'chave-de-teste';

let servidor;

beforeAll(async () => {
  servidor = await MongoMemoryServer.create();
  process.env.MONGODB_URI = servidor.getUri();
  await conectar();
}, 300000); // a primeira execução baixa o binário do MongoDB

afterEach(async () => {
  await Promise.all(
    Object.values(mongoose.connection.collections).map((colecao) => colecao.deleteMany({}))
  );
});

afterAll(async () => {
  await mongoose.disconnect();
  await servidor?.stop();
});
