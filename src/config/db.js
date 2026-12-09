const os = require('node:os');
const mongoose = require('mongoose');

let conexao;

// Guarda a promessa para conectar uma vez só (local, testes e Vercel).
function conectar() {
  conexao ??= mongoose
    .connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
      // Sem isso o driver usa import('os'), que não funciona dentro do Jest.
      runtimeAdapters: { os },
    })
    .catch((erro) => {
      conexao = undefined; // permite tentar de novo na próxima chamada
      throw erro;
    });
  return conexao;
}

module.exports = { conectar };
