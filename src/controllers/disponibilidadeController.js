const Agendamento = require('../models/Agendamento');
const Profissional = require('../models/Profissional');
const { horariosLivres } = require('../utils/agenda');
const { exatoSemCaixa } = require('../utils/regex');
const { intervaloDoDia } = require('../utils/tempo');

async function consultar(req, res) {
  const { data, especialidade, profissional } = req.validado.query;
  const filtro = {};
  if (especialidade) filtro.especialidade = exatoSemCaixa(especialidade);
  if (profissional) filtro._id = profissional;
  const profissionais = await Profissional.find(filtro).sort({ nome: 1 });

  // Uma consulta só para os agendamentos do dia de todos os profissionais.
  const ocupados = await Agendamento.find(
    {
      profissional: { $in: profissionais.map((p) => p._id) },
      ativo: true,
      inicio: intervaloDoDia(data),
    },
    'profissional inicio'
  );
  const porProfissional = Map.groupBy(ocupados, (a) => String(a.profissional));

  const agora = new Date();
  res.json({
    data,
    profissionais: profissionais.map((p) => ({
      id: p.id,
      nome: p.nome,
      especialidade: p.especialidade,
      horarios: horariosLivres(p, data, (porProfissional.get(p.id) ?? []).map((a) => a.inicio), agora),
    })),
  });
}

module.exports = { consultar };
