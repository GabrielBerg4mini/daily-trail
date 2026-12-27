# SPEC · TrilhaDiária

- **Status:** rascunho (documentação corrigida por IA em 2026-12-17, aguardando revisão do autor; ver [CORRECTIONS.md](CORRECTIONS.md))
- **Autor:** Gabriel · **Data:** 2026-12-17 · **Versão:** 0.2
- **Convenções comuns:** [CONVENTIONS.md](../CONVENTIONS.md) (C-01 a C-14)
- **PRD:** [PRD.md](PRD.md) · **Contrato da API:** [../api/openapi.yaml](../api/openapi.yaml)

> A SPEC responde **como** construir. Resume e aponta: o detalhe vive em [01-specification.md](01-specification.md), [04-frontend-architecture.md](04-frontend-architecture.md), [05-backend-architecture.md](05-backend-architecture.md), nos [diagramas](diagrams/README.md) e nos ADRs.

## 1. Resumo técnico
SPA Angular (standalone, Signals, NgRx para estado de domínio, Tailwind + SCSS/BEM, Storybook) conversa por JSON e token Bearer com uma API Laravel (Sanctum) atrás do nginx, persistindo em MySQL 8, tudo em Docker Compose sem Sail. A API é a fonte da verdade das regras: valida marcações (RN-01 a RN-06), calcula sequência e taxas; o front só exibe e aplica atualização otimista (RF-13). Duas decisões pesam mais: (1) regras de data e sequência em classes puras (`ScheduleChecker`, `StreakCalculator`) testadas sem banco; (2) o índice único `(habit_id, date)` garante RN-01 mesmo se o código falhar. O contrato OpenAPI é escrito primeiro e os tipos do front são gerados dele.

## 2. Escopo técnico
**Dentro:** autenticação por token, CRUD de hábitos com arquivamento, marcação idempotente com janela de 7 dias, visões Hoje, Semana e Estatísticas, tema claro/escuro, design system com Storybook, Docker Compose, testes e E2E do fluxo principal.
**Fora (nesta versão):** push, compartilhamento, app nativo, metas numéricas, fila offline (doc 01 seção 1 e 6); recuperação de senha, verificação de e-mail, exclusão de conta (C-11), paginação e troca de fuso depois do cadastro (ADR-0011); HTTPS, domínio e hospedagem (C-08); versionamento de frequência (T-064, P2, bônus opcional de D-01).
**Premissas e restrições:** convenções C-01 a C-14 (ADR-0001); versões estáveis mais recentes de Angular, Laravel, PHP compatível, Node LTS e MySQL 8.x na data de início, registradas no README do código e travadas por lockfiles e tags de imagem (C-01); MySQL 8 também nos testes (não SQLite, doc 05 seção 6); edição simultânea: a última escrita vence (C-09); datas `YYYY-MM-DD` no fuso do usuário e instantes em UTC (C-13); busca de texto não existe na v1 (C-10); portas sugeridas API 8000, front 4200, MySQL 3307 (doc 05 seção 5); uso de IA com revisão linha a linha (DoD do [backlog](06-backlog.md)).

## 3. Arquitetura
Diagramas: [contexto e containers](diagrams/01-context-and-containers.md), [sequências](diagrams/03-sequences.md). Mapas de fluxo renderizados em `docs/architecture/flows/` (gerados por [flows.py](architecture/flows.py)):
[1-mark-habit.png](architecture/flows/1-mark-habit.png), [2-load-today.png](architecture/flows/2-load-today.png), [3-login-and-session.png](architecture/flows/3-login-and-session.png).
| Componente | Responsabilidade | Tecnologia |
|---|---|---|
| Front (SPA) | UI, formulários, estado, atualização otimista, interceptors | Angular, Signals, NgRx (Store + Effects), Tailwind, SCSS/BEM |
| Design system | Componentes reutilizáveis com stories e a11y | Storybook ([02-design-system.md](02-design-system.md)) |
| `web` | Proxy HTTP para o PHP-FPM | nginx:alpine |
| `app` (API) | Controllers finos, FormRequests, Policies, Actions, Resources | Laravel, Sanctum, PHP-FPM |
| Classes puras | `ScheduleChecker` (dia esperado), `StreakCalculator` (sequência) | PHP sem dependência de banco |
| `db` | Persistência e restrições (único, FK) | MySQL 8 |
Camadas do back e pastas: doc 05 seção 1. Estrutura do front, rotas e slices: doc 04 seções 2, 3 e 5. O front não calcula sequência (doc 04 seção 9).

## 4. Modelo de dados
Detalhe e DER em [02-data-model](diagrams/02-data-model.md) e doc 05 seção 2.
- `users` (email único, `timezone` padrão `America/Sao_Paulo`), `habits` (cor enum de 6, ícone de 12 chaves, `weekdays` JSON ISO 1..7, `archived_at` nulo = ativo), `habit_logs` (`date` tipo DATE, `created_at`), `personal_access_tokens` (Sanctum).
- Restrições: único `(habit_id, date)` (RN-01); índice `(user_id, archived_at)`; `ON DELETE CASCADE` de users para habits e de habits para habit_logs (RF-09).
- Datas de calendário são `DATE` sem hora, já no fuso do usuário (RN-07).
- Evolução prevista: `habit_schedules` com vigência (T-064, D-01).

## 5. Contrato da API
Fonte da verdade: [openapi.yaml](../api/openapi.yaml), 15 operações em 4 tags (Auth, Habits, Logs, Views).
| Grupo | Endpoints |
|---|---|
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` |
| Habits | `GET/POST /habits`, `PUT/DELETE /habits/{habitId}`, `PATCH /habits/{habitId}/archive`, `PATCH /habits/{habitId}/unarchive` |
| Logs | `PUT` e `DELETE /habits/{habitId}/logs/{date}` (idempotentes) |
| Views | `GET /today?date=`, `GET /week?start=`, `GET /stats` |
Convenções: Bearer (Sanctum, token de 7 dias); datas `YYYY-MM-DD` no fuso do usuário; dias ISO 1..7; erro no schema `Error` `{message, code, errors?}` e o front decide pelo `code` (RNF-05).
Códigos relevantes: 401 `UNAUTHENTICATED`; 404 `NOT_FOUND` (inclusive recurso de outro usuário, RN-06); 422 `VALIDATION_ERROR`, `INVALID_CREDENTIALS`, `DATE_OUT_OF_RANGE`, `DATE_IN_FUTURE`, `HABIT_ARCHIVED`, `DAY_NOT_EXPECTED`, `INVALID_DATE`; 429 `TOO_MANY_REQUESTS` com `Retry-After`. Todos os códigos estão no enum `ErrorCode` do OpenAPI (C-14, ADR-0003). Limites de taxa (C-04, ADR-0002): login 5/min por e-mail + IP, cadastro 5/min por IP, demais rotas 60/min por usuário; 429 documentado em todas as operações. Não há paginação de `/habits` na v1 (ADR-0011).

## 6. Regras críticas e algoritmos
Fluxogramas em [04-rules-and-algorithms](diagrams/04-rules-and-algorithms.md). Ordem de validação ao marcar: posse (404), formato de data, futuro, janela de 7 dias, arquivado, dia esperado, depois `firstOrCreate` (doc 05 seção 3).
| Regra | Onde vive (classe/camada) | Testes |
|---|---|---|
| RN-01 unicidade e idempotência do log | índice único + Action `MarkHabitLog` (`firstOrCreate`) | Feature: marcar duas vezes; concorrência simulada (T-042) |
| RN-02/RN-03 sem futuro, janela de 7 dias, no fuso do usuário | Action `MarkHabitLog` usando `timezone` | Feature com `Carbon::setTestNow()` nas bordas (hoje, hoje-7, hoje-8) |
| RN-04 dia esperado | `ScheduleChecker` | Unitário em tabela (T-040) |
| RN-05 arquivado | `MarkHabitLog`, filtro de `/today` | Feature (T-042, T-043) |
| RN-06 posse, 404 | Policy `update` e escopo por `$request->user()` | Feature "outro usuário retorna 404" (T-031); 100% (RNF-06) |
| Sequência atual e maior | `StreakCalculator` | Unitário: 6 casos de borda do doc 01 seção 5 (T-041); 100% (RNF-06) |
| Taxa de conclusão 30 dias | cálculo de `/stats`, limitado à data de criação; sem dias esperados retorna `null` | Feature `/stats` (T-052) |
| RN-07 "hoje" no fuso do usuário | utilitário de data no back; `shared/utils/date.ts` no front | Unitário no back e no front (doc 04 seção 8) |
Bordas decididas (testar): mudança de fuso do usuário não é suportada na v1 e as datas gravadas nunca mudam (caso 6 do doc 01, ADR-0007); RN-08 (D-01) reavalia o passado com a frequência atual (ADR-0010).

## 7. Segurança e privacidade
Checklist em doc 05 seção 7; requisito em RNF-04.
- Senha com hash padrão do Laravel; `fillable` explícito; `user_id` sempre de `$request->user()`.
- Limites de taxa (C-04): `throttle:login` 5/min por e-mail + IP, `throttle:register` 5/min por IP, `throttle:api` 60/min por usuário; 429 com `Retry-After`.
- Token Sanctum com expiração de 7 dias (`expiration` = 10080); logout revoga o token atual (RF-03). No front fica em `localStorage` (C-03, doc 04 seção 5). **Risco:** XSS lê o token. Mitigações: proibido `innerHTML` com dado do usuário e `bypassSecurityTrust*` (lint, T-004), CSP básico no nginx (T-002) e expiração curta. Alternativa (cookie com Sanctum SPA) é bônus P2 e viraria ADR.
- HTTPS e HSTS: fora da v1 (C-08); em produção, TLS terminado em proxy reverso.
- CORS restrito à origem do front (`http://localhost:4200` em dev); `APP_DEBUG=false` em produção.
- 404 em vez de 403 para recurso alheio, para não revelar existência (RN-06). Mensagem genérica para credenciais erradas (doc 01 seção 7).
- OWASP relevantes: A01 (controle de acesso, Policies), A02/A07 (senhas e autenticação), A05 (configuração, debug e CORS). Dados pessoais limitados a nome, e-mail e fuso.

## 8. Desempenho e medições
Origem: RNF-03, RNF-06, doc 05 seção 8. "Utilizável" significa LCP (C-05). Latências p95 são **orçamentos de desenvolvimento**, medidos localmente com o seed, e não SLO de produção. Itens marcados *(sugestão)* são orçamentos para calibrar no T-069.
| Medição | Orçamento / meta | Como medir | Onde falha primeiro |
|---|---|---|---|
| Tela Hoje utilizável | **LCP < 2 s** no Lighthouse, mobile, 4G simulada, build local, com o seed (RNF-03, C-05) | Lighthouse (T-069) | Bundle inicial e cascata de chamadas (`/auth/me` depois `/today`) |
| Consultas de `GET /today` e `/week` | 2 queries por requisição, sem N+1 (doc 05 seção 8) | `DB::listen` ou Telescope em um teste que conta queries com N hábitos | Loop por hábito ao calcular streak ou montar células |
| Latência p95 de `GET /today` *(sugestão)* | < 300 ms local com seed de 20 hábitos e 365 dias | Script de carga simples (ex.: `ab`/`k6`) contra o Docker local | Janela de logs lida para o streak (cresce com o histórico) |
| Latência p95 de `PUT .../logs/{date}` *(sugestão)* | < 150 ms | Mesmo script; tempo registrado no log de acesso | Múltiplas consultas de validação e `firstOrCreate` |
| Bundle JS inicial *(sugestão)* | < 250 KB gzip | `ng build` com relatório de bundle | Bibliotecas de data e de ícones |
| Cobertura (RNF-06) | `StreakCalculator` e Policies 100% | Relatório de cobertura do Pest no CI (T-067) | Ramos de borda (virada de ano, fuso) |
| Acessibilidade (RNF-01) | 0 violações críticas | Addon a11y do Storybook + Lighthouse (T-061) | Contraste no tema escuro; foco em diálogos |
Dado de teste: seed com 20 hábitos de frequências variadas e 365 dias de histórico (T-069), reutilizável para as métricas do PRD. O streak lê o histórico do hábito sem materialização na v1; se o p95 estourar o orçamento, registrar na retrospectiva e reavaliar (ADR-0006).

## 9. Estratégia de testes
- **Unitários sem banco:** `StreakCalculator`, `ScheduleChecker` (data providers, doc 05 seção 6); no front, com o executor padrão do Angular CLI da versão instalada (C-02), reducers, selectors, effects (marble) e utilitários de data (doc 04 seção 7).
- **Feature (Pest sobre PHPUnit, MySQL real, `RefreshDatabase`, factories):** auth, CRUD, policies, marcação (idempotência, datas inválidas, arquivado, dia não esperado), `/today` no fuso certo. Tempo congelado com `Carbon::setTestNow()`.
- **Componentes:** Storybook com interaction tests e a11y (T-005 em diante).
- **E2E (Playwright, T-063, P1):** login, criar hábito, marcar, ver na Semana.
- **CI (C-07, T-067):** GitHub Actions com lint, testes do back (serviço MySQL), testes do front, `redocly lint` do OpenAPI e build do front.
- **Obrigatório (RNF-06):** streak e Policies com 100%; fluxos de API com feature tests. Contrato: manter OpenAPI válido (T-001) e tipos do front gerados dele (T-006).

## 10. Observabilidade
Convenção C-06; ticket T-068 (logs e eventos) e T-069 (medição). Alimenta o [PRD](PRD.md) seção 8.
- **Log estruturado da API** (JSON no `stderr`, uma linha por requisição): `request_id`, rota, status e duração (mais `code` de erro quando houver). Alimenta o guardrail de 5xx, M4 e as latências da seção 8.
- **Eventos de domínio** (linhas de log com `event=<nome>`, sem dado pessoal além do id): `user_registered`, `habit_created`, `habit_marked` (com `date` e dias de atraso, para M6), `habit_unmarked`. Sem tabela `events` e sem agregador na v1.
- **M4 sem evento do front:** a reversão otimista é medida no servidor pelas respostas não 2xx de `PUT`/`DELETE` de marcação (ADR-0012). Falhas de rede não aparecem; a reversão por rede é coberta por teste de effect (T-044) e E2E (T-063).
- Em dev: rotação diária e retenção de **14 dias**. M1, M2, M3, M5, M6 e a north star saem de `users`, `habits`, `habit_logs` por SQL.

## 11. Ambiente, migração e implantação
Especificação em doc 05 seção 5 (sem escrever Dockerfile aqui).
- Serviços: `app` (PHP-FPM 8.x, extensões `pdo_mysql`, `mbstring`, `intl`, `bcmath`, usuário não-root com UID do host), `web` (nginx), `db` (MySQL 8 com volume nomeado e healthcheck), `front` e `phpmyadmin` opcionais.
- Variáveis: `DB_HOST=db`, `MYSQL_DATABASE/USER/PASSWORD`; `depends_on` com `service_healthy`.
- Migrations: `users` (T-020), `habits` (T-030), `habit_logs` (T-042) e `personal_access_tokens` (T-003); seed de desenvolvimento no T-069.
- Imagens com tag fixa, sem `latest`; versões registradas no README do código (C-01, T-002 a T-004).
- Aceite de infraestrutura (T-002): `docker compose up` sobe, `GET /api/up` responde e os dados persistem após recriar o container.
- HTTPS e implantação: fora da v1 (C-08); desenvolvimento em HTTP local.
- Rollout e rollback: não há ambiente de produção definido. Sugestão: rollback de migration (`migrate:rollback`) e tag por sprint; registrar em ADR se um dia houver deploy.

## 12. Alternativas e decisões
ADRs em [adr/](adr/) (template em [0000-template.md](adr/0000-template.md)). Todos com status "proposta (aplicada em 2026-12-17 por IA; aguardando revisão do autor)": cada um diz como reverter.
| Decisão | Alternativas | Status | ADR |
|---|---|---|---|
| Convenções comuns (versões, testes, token, limites, logs, CI, HTTPS) | divergir por projeto | proposta | [0001](adr/0001-adoption-of-common-conventions.md) |
| Limite de taxa também no cadastro e padrão 60/min nas demais rotas | só no login | proposta | [0002](adr/0002-rate-limits-for-signup-and-other-routes.md) |
| Enum `ErrorCode` e exemplos dos 422 de marcação | `code` livre (string) | proposta | [0003](adr/0003-error-code-enum-and-422-examples.md) |
| Streak após marcar: usar a resposta do PUT/DELETE; correção da rota e do verbo citados no doc 04 | recarregar `/today` | proposta | [0004](adr/0004-streak-after-marking-uses-the-response.md) |
| Concorrência no effect de marcação | `concatMap` global, `switchMap`, `exhaustMap` | proposta | [0005](adr/0005-order-of-marking-calls.md) |
| `weekdays` em JSON; streak sem materialização | tabela `habit_weekdays`; contagem materializada | proposta | [0006](adr/0006-weekdays-in-json-and-non-materialized-streak.md) |
| Fuso: data enviada no fuso do perfil; `timezone` fixo na v1 | fuso do dispositivo; tela de troca de fuso | proposta | [0007](adr/0007-profile-timezone-and-fixed-timezone.md) |
| Sessão expirada no meio da marcação otimista | ignorar o erro; repetir a chamada após novo login | proposta | [0008](adr/0008-session-expired-during-marking.md) |
| Plano de sprints: T-063 no sprint 5, T-016 no sprint 4, sprint 6; tickets T-067 a T-069 | T-063 fora do roteiro | proposta | [0009](adr/0009-sprint-plan-and-new-tickets.md) |
| D-01 decidida para a v1 (reavalia o passado); T-064 opcional | versionar já na v1 | proposta | [0010](adr/0010-d-01-decided-for-v1.md) |
| Escopo fechado da v1 (sem recuperação de senha, paginação, exclusão de conta, troca de fuso) | incluir na v1 | proposta | [0011](adr/0011-closed-scope-for-v1.md) |
| M4 medida no servidor, a partir dos logs | endpoint de telemetria do front | proposta | [0012](adr/0012-m4-measured-on-the-server.md) |
| Inglês como idioma do código, contrato e interface | mistura português/inglês | aceita | [0013](adr/0013-english-as-the-project-language.md) |
| Auth: 422 genérico no login, cadastro revela e-mail repetido (mitigado por limite), limites por e-mail+IP e por IP | resposta idêntica com e-mail de confirmação; 401 no login | proposta | [0016](adr/0016-auth-api-credentials-enumeration-and-limits.md) |
| Front: DTO (snake_case) ↔ modelo (camelCase) com mappers e tipagem forte | conversor genérico em runtime; API em camelCase | aceita | [0014](adr/0014-frontend-data-layer-and-strong-typing.md) |
| CSP estrita para scripts e cabeçalhos no nginx que serve o build do Angular | CSP em `<meta>`; nonce por resposta; só no `ng serve` | proposta | [0015](adr/0015-csp-and-security-headers-for-the-spa.md) |
| Testes no MySQL e não SQLite | SQLite em memória | adotado (doc 05 seção 6) | convenção C-02 e doc 05 |
| Estado | NgRx x SignalStore | NgRx na v1; T-065 compara | doc 04 seção 1 |
Alternativa descartada: calcular streak no front (risco de divergência; diagrama 01, pergunta 1).

## 13. Riscos técnicos
| Risco | Impacto | Mitigação |
|---|---|---|
| Fuso e datas (`new Date("YYYY-MM-DD")` interpreta como UTC) | Marcação no dia errado, sequência quebrada | Utilitários centralizados com testes (doc 04 seção 8); `DATE` no banco |
| Corrida entre PUT e DELETE na marcação otimista | UI e servidor divergem | Operador de ordenação por hábito no effect; teste de effect |
| N+1 em `/today` e `/week` | Lentidão crescente | Teste que conta queries (seção 8) |
| Streak lê histórico inteiro | `/today` mais lento com o tempo | Medir p95 com seed longa; limitar janela ou materializar (diagrama 02, pergunta 5) |
| Mudar frequência reescreve o passado (D-01) | Estatísticas "mudam" | Documentar; T-064 |
| Código da IA divergente do contrato | Retrabalho | Tipos gerados do OpenAPI; revisão por diff; DoD |
| Excluir hábito apaga logs (cascata) | Perda irreversível | Diálogo de confirmação (T-035); arquivar como padrão |

## 14. Questões em aberto
**Nenhuma.** A auditoria de 2026-12-17 fechou todas as inconsistências e lacunas documentais (lista em [CORRECTIONS.md](CORRECTIONS.md) e na tabela de [diagrams/README.md](diagrams/README.md)). Restam apenas as **revisões do autor** sobre os ADRs 0001 a 0012 e o preenchimento da [retrospectiva](retrospective.md), que é um modelo para ser preenchido com horas reais durante o desenvolvimento (não é uma lacuna).
Decisões D-xx:
- **D-01:** decidida para a v1: reavalia o passado com a nova frequência (RN-08, ADR-0010); versionar é o T-064 (P2, bônus opcional, sem pendência).
Lacunas que existiam e como foram fechadas (as "Perguntas para você validar" dos diagramas continuam como exercício de estudo, mas todas já têm resposta registrada):
- Wireframes x fluxos (diagrama 05, pergunta 1): os fluxos usam as 7 telas dos wireframes; os estados extras (página não encontrada e sessão expirada) foram acrescentados às notas dos wireframes (ADR-0008).
- `date` enviada quando o fuso do dispositivo difere do perfil: vale o fuso do perfil (ADR-0007).
- Sessão expirada no meio de uma marcação otimista: reverte, toast e volta para `/login` (ADR-0008).
- Mudança de fuso do usuário e histórico: sem troca de fuso na v1; datas gravadas nunca mudam (ADR-0007; doc 01 caso 6).
- Excluir apaga logs: sim, é o RF-09, com confirmação (T-035); arquivar é o caminho padrão (ADR-0011).
- Paginação de `/habits`: não há na v1; retenção dos eventos: 14 dias (C-06, ADR-0011).
- Inconsistências entre documentos (todas resolvidas): rota de hoje e verbo da marcação citados errado no doc 04 (ADR-0004); limite no cadastro (ADR-0002); enum `ErrorCode` e exemplos dos 422 de marcação (ADR-0003); T-063 fora do roteiro (ADR-0009).

## 15. Rastreabilidade
Resumo; tabela completa no [backlog](06-backlog.md).
| Requisito | Componente | Épico / tickets | Teste |
|---|---|---|---|
| RF-01 a RF-05, RNF-04 | `AuthController`, slice `auth`, guards, interceptors, limiters | T-003, Épico 2: T-020..T-023 | Feature de auth e de 429; testes de interceptor (T-006) |
| RF-06 a RF-10, RN-06 | `HabitController`, Policy, slice `habits`, forms | Épico 3: T-030..T-035 | Feature de CRUD e policies |
| RF-11, RF-12, RN-01 a RN-05 | `MarkHabitLog`, `ScheduleChecker`, `TodayController` | Épico 4: T-040..T-043 | Unitários e feature |
| RF-13, RF-14 | Slice de marcação (effect), `habit-card`, `progress-ring` | T-044, T-045, T-013, T-014 | Testes de effect e reducer; stories |
| RF-15, RF-16 | `WeekController`, `week-grid` | T-050, T-051, T-016 | Feature `/week`; story |
| RF-17 | `StatsController`, `StreakCalculator` | T-052, T-053, T-041 | Unitário (6 bordas) e feature |
| RF-18, RNF-01 | `ThemeService`, tokens, revisão a11y | T-010, T-060, T-061 | Story com toggle; a11y |
| RNF-02, RNF-03 | Layout responsivo, `@for` com `track` | Transversal ao DS e telas; T-061, T-069 | Lighthouse (LCP, seção 8) |
| RNF-05, RNF-06 | Formato de erro, enum `ErrorCode`, cobertura | T-001, T-003, T-067 | `redocly lint` e cobertura no CI |
| RNF-07 | Logs JSON e eventos | T-068, T-069 | Linhas de log com `request_id` e `event=` |

Tabelas completas RF -> ticket e RNF -> ticket: [06-backlog.md](06-backlog.md). Auditoria cruzada: `python3 tools/audit_docs.py`.
