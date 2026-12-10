# Arquitetura

```mermaid
flowchart LR
    C[Cliente HTTP] -->|HTTPS + JSON| V

    subgraph V[Vercel Function]
        direction LR
        R[routes] --> M[middlewares<br/>x-api-key e validação] --> CT[controllers] --> MD[models Mongoose]
        CT --> U[utils<br/>regras de agenda]
    end

    MD --> DB[(MongoDB Atlas)]
```

## Decisões

### MongoDB com Mongoose
A agenda de um profissional é uma lista de faixas de horário que vive dentro do próprio documento, sem tabela de junção.
Pacientes, profissionais e agendamentos são três coleções; o agendamento guarda referências para os outros dois.
O Mongoose define os formatos e os índices no código, e os testes rodam contra um MongoDB em memória.

### Express 5 em camadas
Cada recurso tem uma rota, um controller e um model.
No Express 5, o erro lançado dentro de uma função assíncrona chega sozinho ao tratador de erros, sem `try/catch` em cada controller.
Um único tratador central transforma qualquer erro no mesmo formato de resposta (`{ erro: { codigo, mensagem } }`).
As regras de agenda são funções puras em `src/utils/`, testadas sem banco e sem HTTP.

### Validação com Zod
Corpo, query e id passam por um schema antes de chegar ao controller.
A falha vira `400 VALIDACAO` com a lista dos campos errados.
Um id malformado é recusado ali, em vez de estourar como erro `500` na consulta ao banco.

### Fuso fixo em UTC−03:00
Servidores na nuvem e o CI rodam em UTC, então o código nunca usa o fuso da máquina.
A conversão fica concentrada em `src/utils/tempo.js`, com o fuso America/Sao_Paulo como deslocamento fixo (o Brasil não tem horário de verão desde 2019).
Se o horário de verão voltar, esse é o ponto a trocar por uma biblioteca de fusos.

### Grade de horários e proteção contra reserva dupla
Uma consulta só pode começar em `início da faixa + n × duração` e precisa terminar dentro da faixa.
Conferir no código se o horário está livre não basta: duas requisições simultâneas passariam pela conferência.
Por isso o banco tem um índice único parcial em `{ profissional, inicio }` para agendamentos ativos; a segunda gravação falha e vira `409 CONFLITO_HORARIO`.
Cancelar marca o agendamento como inativo e libera o horário, sem apagar o histórico.

Limite conhecido: o índice compara o horário de início. Um profissional cadastrado com faixas sobrepostas e desalinhadas poderia receber duas consultas que se cruzam, se as requisições chegassem ao mesmo tempo.

### Vercel em vez de um servidor que hiberna
Planos gratuitos como o do Render desligam o serviço parado, e a primeira visita depois disso demora.
Na Vercel a aplicação roda como função sob demanda, com inicialização bem mais curta.
A conexão com o banco é guardada entre chamadas para não reconectar a cada requisição.

### Chave de API só nas escritas
As leituras são abertas para a demonstração ser testada no navegador; todo o conteúdo é fictício.
`POST` e `PATCH` exigem o header `x-api-key`, e sem a variável `API_KEY` configurada nenhuma escrita é aceita.
Um sistema real com dados de pacientes precisaria de autenticação por usuário, inclusive nas leituras.
