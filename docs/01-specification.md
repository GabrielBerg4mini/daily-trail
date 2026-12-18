# 01 · Especificação — TrilhaDiária

> Detalhamento dos requisitos. Visão de produto em PRD.md; visão técnica em SPEC.md. Convenções comuns aos projetos: [`../CONVENTIONS.md`](../CONVENTIONS.md).

## 1. Visão

App para criar hábitos e marcar a conclusão diária. Mostra o progresso do dia, a visão semanal e estatísticas (sequências e taxa de conclusão).

**Público:** pessoa comum que quer constância em pequenas rotinas.
**Plataforma:** web responsiva, mobile first (uso principal no celular).
**Fora de escopo (v1):** notificações push, compartilhamento social, app nativo, hábitos com metas numéricas (ex.: "2 litros"), recuperação de senha, verificação de e-mail, login social, exclusão de conta (C-11), paginação da lista de hábitos, troca de fuso horário depois do cadastro e fila de sincronização offline (ADR-0011).
**HTTPS e implantação:** fora de escopo da v1 (C-08); desenvolvimento em HTTP local.

## 2. Personas e jornadas

**Marina (usuária):** abre o app de manhã, vê os hábitos de hoje, marca os feitos ao longo do dia e confere a sequência no fim da semana.

Jornadas principais:
1. Cadastrar → criar o primeiro hábito → marcar hoje.
2. Abrir diariamente → marcar → ver progresso.
3. Esqueceu ontem → marcar retroativamente (até 7 dias).
4. Cansou de um hábito → arquivar (mantém histórico).

## 3. Requisitos funcionais

### Autenticação
- **RF-01** Cadastro com nome, e-mail, senha e confirmação.
- **RF-02** Login com e-mail e senha; recebe token.
- **RF-03** Logout invalida o token atual.
- **RF-04** Rotas privadas redirecionam para login quando não autenticado; após login volta à rota pretendida.
- **RF-05** Usuário tem fuso horário (`timezone`, padrão detectado pelo navegador no cadastro); não é editável na v1 (ADR-0007).

### Hábitos
- **RF-06** Criar hábito: nome (2–60 caracteres), cor (paleta fixa de 6), ícone (lista fixa de 12), frequência (todos os dias ou dias específicos da semana, mínimo 1 dia).
- **RF-07** Editar hábito (mesmos campos).
- **RF-08** Arquivar e desarquivar hábito.
- **RF-09** Excluir hábito definitivamente (com confirmação; apaga os registros).
- **RF-10** Listar hábitos ativos e, em seção separada, arquivados.

### Marcação
- **RF-11** Na tela Hoje, listar só os hábitos **esperados hoje** (de acordo com a frequência) e ativos.
- **RF-12** Marcar/desmarcar um hábito em uma data (hoje ou até 7 dias atrás).
- **RF-13** Marcação é **otimista** no front: a UI muda na hora e reverte com aviso se a API falhar.
- **RF-14** Progresso do dia: "X de Y" e anel de progresso.

### Visões
- **RF-15** Tela Semana: grade com os 7 dias da semana atual (segunda a domingo) por hábito, com navegação para semanas anteriores (nunca futuras além da atual). Dias em que o hábito não é esperado aparecem neutros e não clicáveis.
- **RF-16** Clicar em uma célula da grade alterna a marcação (respeitando a janela de 7 dias).
- **RF-17** Tela Estatísticas: sequência atual e maior sequência por hábito, taxa de conclusão dos últimos 30 dias, total de marcações, melhor dia da semana.

### Preferências
- **RF-18** Tema claro/escuro, com escolha persistida e respeito ao `prefers-color-scheme` na primeira visita.

## 4. Requisitos não funcionais

- **RNF-01** Acessibilidade: navegação por teclado, foco visível, contraste mínimo AA (4.5:1 texto), `aria-live` para mudança de progresso, checkbox com `role`/label corretos.
- **RNF-02** Responsivo: 360 px até desktop. Breakpoints definidos no design system.
- **RNF-03** Desempenho: tela Hoje **utilizável = LCP < 2 s** no Lighthouse (perfil mobile, 4G simulada), em build local, com o seed do projeto (C-05); listas com `@for` e `track`. A latência p95 da API (orçamentos na SPEC seção 8) é medida localmente e não é SLO.
- **RNF-04** Segurança: senha com hash (bcrypt/argon2); limites de taxa (C-04): login 5/min por e-mail + IP, cadastro 5/min por IP, demais rotas autenticadas 60/min por usuário (429 `TOO_MANY_REQUESTS` com `Retry-After`); token Sanctum com expiração de 7 dias, guardado em `localStorage` com os riscos de XSS documentados (C-03); CORS restrito ao domínio do front; sem dados de outros usuários.
- **RNF-05** Erros da API seguem o formato padrão do contrato (ver OpenAPI).
- **RNF-06** Cobertura mínima: regra de streak e policies 100% testadas; fluxos de API com testes de feature (Pest no back; executor padrão do Angular CLI no front, C-02).
- **RNF-07** Observabilidade: logs estruturados em JSON no `stderr` com `request_id`, rota, status e duração; eventos de métrica como linhas com `event=<nome>`, sem dado pessoal além do id; retenção de 14 dias em dev (C-06).

## 5. Regras de negócio

| ID | Regra |
|---|---|
| RN-01 | Um hábito só pode ter **um registro por data** (único `habit_id + data`). Marcar de novo é idempotente. |
| RN-02 | Não é possível marcar data futura (considerando o fuso do usuário). |
| RN-03 | Só é possível marcar/desmarcar até **7 dias atrás** (hoje − 7 ≤ data ≤ hoje). |
| RN-04 | Só é possível marcar em datas em que o hábito era **esperado** pela frequência. |
| RN-05 | Hábito arquivado não aparece em Hoje nem aceita novas marcações; histórico e estatísticas continuam consultáveis. |
| RN-06 | Usuário só enxerga e altera os próprios hábitos (Policy). Acesso indevido retorna 404 (não revelar existência). |
| RN-07 | "Hoje" é sempre calculado no fuso do usuário. O servidor guarda datas como `DATE` (sem hora) já no fuso local do usuário. |
| RN-08 | Alterar a frequência **reavalia o histórico com a nova regra**: a sequência e a taxa passam a usar a frequência atual para todo o passado (decisão D-01, decidida para a v1; ver abaixo). |

### Cálculo de sequência (streak)

Considere apenas os dias em que o hábito é esperado (pela frequência).

- **Sequência atual:** percorrendo do dia mais recente esperado para trás, conta quantos dias esperados consecutivos estão marcados. **Se hoje ainda não foi marcado, não quebra a sequência** (a pessoa ainda tem o dia). Começa a contar a partir de ontem. Se o último dia esperado anterior a hoje não foi marcado, a sequência atual é 0.
- **Maior sequência:** maior série de dias esperados consecutivos marcados em todo o histórico.

Exemplo — hábito seg/qua/sex, hoje é quinta:

| Dia | Esperado | Marcado |
|---|---|---|
| Seg | sim | sim |
| Ter | não | — |
| Qua | sim | sim |
| Qui (hoje) | não | — |
| Sex (anterior) | sim | sim |

Sequência atual = 3 (terça e quinta não interferem).

Casos de borda para testar (mínimo):
1. Sequência atravessando virada de mês e de ano.
2. Hoje esperado e não marcado, ontem marcado → sequência continua (não zera).
3. Ontem esperado e não marcado → sequência atual 0.
4. Hábito criado hoje, sem registros → 0.
5. Hábito só em dias úteis, fim de semana no meio da série.
6. Mudança de fuso do usuário não deve duplicar nem perder dias. **Comportamento documentado:** na v1 o `timezone` é definido no cadastro e não há tela nem endpoint para alterá-lo; as datas já gravadas (`DATE`) nunca mudam. Se o fuso for alterado diretamente no banco, os registros antigos continuam nas mesmas datas e só o cálculo de "hoje" muda dali em diante (ADR-0007).

**D-01 (decidida para a v1):** ao mudar a frequência, o histórico antigo é **reavaliado com a nova regra** (RN-08). Não há pendência: o desafio de versionar a frequência (`habit_schedules` com vigência, para preservar a história) é o ticket **T-064**, **P2, opcional/bônus**, fora do roteiro de sprints. Se um dia for feito, ele substitui RN-08 e este texto (ADR-0010).

### Taxa de conclusão (30 dias)

`marcados nos últimos 30 dias ÷ dias esperados nos últimos 30 dias` (limitado ao período desde a criação do hábito). Sem dias esperados → `null` (exibir "—").

## 6. Estados de tela (obrigatórios em todas)

Loading (skeleton), vazio (com chamada para ação), erro (mensagem + tentar de novo), sucesso. Offline: mensagem simples, sem fila de sincronização na v1.

## 7. Critérios de aceite por funcionalidade

**Cadastro/Login**
- Dado e-mail já usado, quando cadastro, então 422 e o campo e-mail exibe "Este e-mail já está em uso".
- Dado credencial errada, quando login, então mensagem genérica (não revelar qual campo).
- Dado 6 tentativas de login em 1 min com o mesmo e-mail e IP, então 429 `TOO_MANY_REQUESTS` com `Retry-After` e mensagem de espera.
- Dado 6 cadastros em 1 min do mesmo IP, então 429 no sexto.
- Dado token com mais de 7 dias ou revogado, então 401 `UNAUTHENTICATED` e o front volta para `/entrar`.

**Criar hábito**
- Nome vazio ou com 1 caractere → botão salvar desabilitado e mensagem de erro após tocar no campo.
- Nenhum dia selecionado na frequência personalizada → erro.
- Sucesso → volta para Hoje (se esperado hoje) com o hábito visível e toast de confirmação.

**Marcar hábito**
- Tocar no card alterna o estado imediatamente; a API responde; em caso de erro volta ao estado anterior com toast "Não foi possível salvar".
- Marcar duas vezes o mesmo dia (duas abas) não cria duplicata.
- Data de 8 dias atrás → 422 `DATE_OUT_OF_RANGE` com mensagem; na UI a célula aparece bloqueada.
- Falha de rede ou sessão expirada (401) no meio da marcação otimista → a UI reverte e mostra o toast; no caso do 401 a pessoa também volta para `/entrar` (ADR-0008).

**Semana**
- Semana atual abre por padrão; seta "próxima" desabilitada na semana atual.
- Células de dias não esperados não são interativas e têm `aria-disabled`.

**Estatísticas**
- Valores batem com os testes de borda da seção 5.

## 8. Glossário

- **Esperado:** dia em que a frequência do hábito pede execução.
- **Registro (log):** marcação de conclusão em uma data.
- **Arquivado:** hábito pausado, sem excluir histórico.
