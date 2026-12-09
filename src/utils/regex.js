// Termo vindo do usuário nunca vira padrão de regex.
const escaparRegex = (texto) => texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

module.exports = { escaparRegex };
