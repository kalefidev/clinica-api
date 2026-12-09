const { z } = require('zod');
const { hojeLocal, hhmmParaMinutos } = require('./utils/tempo');

const texto = z.string().trim().min(1).max(200);
const id = z.string().regex(/^[a-f\d]{24}$/i, 'Id inválido');
const data = z.iso.date();
const hora = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:MM');
const telefone = z
  .string()
  .transform((v) => v.replace(/\D/g, ''))
  .pipe(z.string().regex(/^[1-9]{2}9?\d{8}$/, 'Telefone com DDD, 10 ou 11 dígitos'));

const paciente = z.object({
  nome: texto,
  telefone,
  email: z.email().optional(),
  dataNascimento: data.refine((d) => d <= hojeLocal(), 'Não pode ser futura').optional(),
});

const faixa = z
  .object({ diaSemana: z.int().min(0).max(6), inicio: hora, fim: hora })
  .refine((f) => hhmmParaMinutos(f.inicio) < hhmmParaMinutos(f.fim), {
    error: 'O início deve ser antes do fim',
    path: ['fim'],
  });

module.exports = {
  pacienteCriar: paciente,
  pacienteAtualizar: paciente
    .partial()
    .refine((p) => Object.keys(p).length > 0, 'Informe ao menos um campo'),
  pacienteListar: z.object({
    nome: z.string().max(200).optional(),
    telefone: z.string().max(30).transform((v) => v.replace(/\D/g, '')).optional(),
    pagina: z.coerce.number().int().min(1).default(1),
    limite: z.coerce.number().int().min(1).max(100).default(20),
  }),
  profissionalCriar: z.object({
    nome: texto,
    especialidade: texto,
    duracaoConsultaMin: z.int().min(10).max(240).optional(),
    agenda: z.array(faixa).min(1),
  }),
  profissionalListar: z.object({ especialidade: z.string().max(200).optional() }),
  idParam: z.object({ id }),
  agendamentoCriar: z.object({
    pacienteId: id,
    profissionalId: id,
    inicio: z.iso.datetime({ offset: true }),
    observacoes: z.string().trim().max(500).optional(),
  }),
  agendamentoListar: z.object({
    data: data.optional(),
    profissional: id.optional(),
    status: z.enum(['agendado', 'confirmado', 'cancelado', 'concluido']).optional(),
  }),
  disponibilidadeQuery: z.object({
    data,
    especialidade: z.string().max(200).optional(),
    profissional: id.optional(),
  }),
};
