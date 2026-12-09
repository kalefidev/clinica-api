// Termo vindo do usuário nunca vira padrão de regex.
const escaparRegex = (texto) => texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Valor inteiro, sem diferenciar maiúsculas.
const exatoSemCaixa = (texto) => new RegExp(`^${escaparRegex(texto)}$`, 'i');

module.exports = { escaparRegex, exatoSemCaixa };
