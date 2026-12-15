# clinica-api

[![CI](https://github.com/kalefidev/clinica-api/actions/workflows/ci.yml/badge.svg)](https://github.com/kalefidev/clinica-api/actions/workflows/ci.yml)

API REST de agendamentos para clínicas, feita com Node.js, Express e MongoDB.

É um **projeto de demonstração**: a Clínica Aurora não existe e todos os dados são fictícios.

**No ar:** https://clinica-api-theta.vercel.app · **Documentação interativa:** https://clinica-api-theta.vercel.app/docs

![Documentação interativa da API no Swagger UI](docs/swagger.png)

## O problema

Uma clínica que marca consultas por telefone e planilha perde o controle da agenda: o mesmo horário é dado a dois pacientes, uma consulta cai fora do expediente do profissional e um cancelamento não libera o horário para outra pessoa.

## A solução

Uma API que concentra pacientes, profissionais e agendamentos e aplica as regras da agenda no servidor:

- Cadastro e busca de pacientes e profissionais
- Marcação e cancelamento de consultas, respeitando a agenda de cada profissional
- Consulta dos horários livres em um dia
- Bloqueio de reserva dupla, inclusive em requisições simultâneas
- Validação de entrada e erros em um formato único

## Stack

- Node.js 22 ou superior e Express 5
- MongoDB com Mongoose
- Zod para validação
- Swagger UI com especificação OpenAPI 3
- Jest, Supertest e mongodb-memory-server
- GitHub Actions, Vercel e MongoDB Atlas

## Como rodar

Precisa de Node.js 22+ e Docker (ou um MongoDB já instalado).

```bash
git clone https://github.com/kalefidev/clinica-api.git
cd clinica-api
cp .env.example .env     # ajuste a API_KEY
npm install
docker run -d --name clinica-mongo -p 27017:27017 mongo:8
npm run seed             # 3 profissionais e 3 pacientes fictícios
npm run dev
```

A API sobe em `http://localhost:3000` e a documentação em `http://localhost:3000/docs`.

| Variável | Para que serve |
|---|---|
| `MONGODB_URI` | Endereço do banco |
| `API_KEY` | Chave exigida nas escritas |
| `PORT` | Porta local (padrão 3000) |

## Testes

```bash
npm test
```

Os testes usam um MongoDB em memória, então não precisam de banco instalado (na primeira execução o binário é baixado).

## Endpoints

Leituras são abertas. Rotas marcadas com 🔑 exigem o header `x-api-key`.

| Método | Rota | O que faz |
|---|---|---|
| GET | `/health` | Verifica se a API está no ar |
| GET | `/pacientes` | Lista pacientes (`nome`, `telefone`, `pagina`, `limite`) |
| GET | `/pacientes/:id` | Busca um paciente |
| POST 🔑 | `/pacientes` | Cadastra um paciente |
| PATCH 🔑 | `/pacientes/:id` | Atualiza um paciente |
| GET | `/profissionais` | Lista profissionais (`especialidade`) |
| GET | `/profissionais/:id` | Busca um profissional |
| POST 🔑 | `/profissionais` | Cadastra um profissional |
| GET | `/agendamentos` | Lista agendamentos (`data`, `profissional`, `status`) |
| GET | `/agendamentos/:id` | Busca um agendamento |
| POST 🔑 | `/agendamentos` | Marca uma consulta |
| PATCH 🔑 | `/agendamentos/:id/cancelar` | Cancela e libera o horário |
| GET | `/disponibilidade` | Horários livres (`data`, `especialidade`, `profissional`) |

### Exemplos

Horários livres de um dermatologista:

```bash
curl "https://clinica-api-theta.vercel.app/disponibilidade?data=2027-03-15&especialidade=Dermatologia"
```

Buscar um paciente pelo telefone:

```bash
curl "https://clinica-api-theta.vercel.app/pacientes?telefone=11900000001"
```

Marcar uma consulta (os ids vêm das buscas acima; use uma data futura):

```bash
curl -X POST https://clinica-api-theta.vercel.app/agendamentos \
  -H "x-api-key: <SUA_API_KEY>" \
  -H "Content-Type: application/json" \
  -d '{"pacienteId":"<ID_DO_PACIENTE>","profissionalId":"<ID_DO_PROFISSIONAL>","inicio":"2027-03-15T08:00:00-03:00"}'
```

A chave da demonstração pública não é divulgada. Para testar as escritas, rode o projeto localmente com a sua própria chave.

### Erros

Todos os erros seguem o mesmo formato:

```json
{ "erro": { "codigo": "CONFLITO_HORARIO", "mensagem": "Horário já ocupado" } }
```

| HTTP | Código | Quando |
|---|---|---|
| 400 | `VALIDACAO` | Corpo, query ou id inválido |
| 400 | `JSON_INVALIDO` | Corpo não é um JSON válido |
| 401 | `NAO_AUTORIZADO` | Escrita sem a chave correta |
| 404 | `NAO_ENCONTRADO` | Recurso ou rota inexistente |
| 409 | `DUPLICADO` | Telefone já cadastrado |
| 409 | `CONFLITO_HORARIO` | Horário já ocupado |
| 409 | `STATUS_INVALIDO` | Cancelar consulta já cancelada ou concluída |
| 422 | `FORA_DA_AGENDA` | Fora da agenda do profissional |
| 422 | `DATA_PASSADA` | Início no passado |
| 500 | `INTERNO` | Erro inesperado |

## Arquitetura

Express em camadas (rotas → controllers → models), com as regras de agenda isoladas em funções puras. Um índice único parcial no MongoDB impede duas consultas ativas no mesmo horário.

O diagrama e o porquê de cada decisão estão em [docs/arquitetura.md](docs/arquitetura.md).

## Decisões e trade-offs

- **Reserva dupla resolvida no banco, não só no código:** conferir se o horário está livre não basta quando duas requisições chegam juntas. Um índice único parcial em `{ profissional, inicio }` faz a segunda gravação falhar e virar `409 CONFLITO_HORARIO`. Limite conhecido: o índice compara só o início, então faixas sobrepostas e desalinhadas na agenda de um profissional ainda poderiam gerar consultas que se cruzam.
- **Fuso fixo em UTC−03:00:** a nuvem e o CI rodam em UTC, então o código nunca usa o fuso da máquina. A conversão fica num único arquivo (`src/utils/tempo.js`), que é o ponto a trocar se o horário de verão voltar.
- **Vercel em vez de um servidor que hiberna:** a API roda como função sob demanda e a conexão com o banco é reaproveitada entre chamadas.
- **Chave só nas escritas:** as leituras ficam abertas para a demonstração ser testada no navegador, com dados fictícios. Com dados reais, toda rota precisaria de autenticação por usuário.

## O que eu faria a seguir

- Autenticação por usuário (recepção, profissional, admin) no lugar da chave única, inclusive nas leituras.
- Reagendamento numa única operação, em vez de cancelar e marcar de novo.
- Lembrete automático da consulta por e-mail ou WhatsApp no dia anterior.
- Validar na criação do profissional que as faixas da agenda não se sobrepõem, fechando o limite do índice de horário.

## Licença

[MIT](LICENSE)
