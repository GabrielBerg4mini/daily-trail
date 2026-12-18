# 06 · Backlog — TrilhaDiária

Estimativas em horas para quem está aprendendo (inclui ler, revisar o código da IA e testar). Prioridade: P0 essencial, P1 importante, P2 bônus.
Etiquetas: `BE` back, `FE` front, `INFRA`, `DS` design system, `DOC`.

Regras do backlog:
- **Prioridade:** os Épicos 0 e 6 têm coluna `Prio`; os Épicos 1 a 5 são todos **P0**.
- **IDs estáveis (C-12):** nenhum ID é renumerado. T-067 a T-069 foram acrescentados em 2026-12-17 (maior ID + 1) e ficam nos épicos a que pertencem, por isso a numeração dentro de uma tabela não é contínua.
- **Dependências:** nenhum ticket depende de ticket de sprint posterior nem de prioridade menor (verificado por `tools/audit_docs.py`).
- Convenções comuns (versões, testes, token, limites de taxa, logs, CI): [`../CONVENTIONS.md`](../CONVENTIONS.md); decisões deste projeto em [`adr/`](adr/) e [`CORRECTIONS.md`](CORRECTIONS.md).

## Definition of Done (vale para todo ticket)

- [ ] Critérios de aceite do ticket atendidos
- [ ] Segue o contrato `api/openapi.yaml` (ou o contrato foi atualizado antes)
- [ ] Testes escritos e passando (onde indicado; back com Pest, front com o executor padrão do Angular CLI, C-02)
- [ ] CI verde (a partir do T-067)
- [ ] Estados loading/vazio/erro tratados (FE)
- [ ] Acessível por teclado, sem erros no addon a11y do Storybook (FE/DS)
- [ ] Commit pequeno e descritivo, em branch própria
- [ ] Você explicaria cada linha gerada pela IA

---

## Épico 0 · Fundação

| ID | Ticket | Tipo | Est. | Prio | Dep. | Aceite |
|---|---|---|---|---|---|---|
| T-001 | Revisar e ajustar o contrato OpenAPI (rodar em um visualizador, corrigir inconsistências) | DOC | 2 | P0 | — | YAML válido; `redocly lint` sem erros; exemplos coerentes com a especificação; todo `code` usado nos docs existe no enum `ErrorCode` |
| T-002 | Docker Compose: `app`, `web`, `db` (+ `front` opcional) | INFRA | 6 | P0 | — | `docker compose up` sobe; `GET /api/up` responde; dados do MySQL persistem após recriar o container; imagens com tag fixa, sem `latest`, e versões registradas no README do código (C-01); nginx com cabeçalhos de segurança e CSP básico (C-03) |
| T-003 | Esqueleto Laravel: instalar, `.env`, Sanctum (expiração 10080 min, C-03; migration `personal_access_tokens`), Pest, formato de erro padrão, CORS, limiter `api` (60/min por usuário, C-04) | BE | 3 | P0 | T-002 | Resposta 404/422/401/429 no formato padrão (`{message, code, errors?}`); 429 com `Retry-After`; token expira em 7 dias |
| T-004 | Esqueleto Angular: standalone, Tailwind, SCSS, ESLint/Prettier, NgRx, estrutura de pastas | FE | 4 | P0 | — | `ng serve` abre; pastas conforme doc 04; executor de testes padrão do Angular CLI da versão instalada, registrado no README (C-02); regra de lint proíbe `innerHTML` com dado do usuário e `bypassSecurityTrust*` (C-03) |
| T-005 | Storybook configurado com tokens, fontes, tema claro/escuro e addon a11y | DS | 4 | P0 | T-004 | Toggle de tema funciona nas stories |
| T-006 | Gerar tipos TS do OpenAPI e cliente HTTP base (token, interceptors) | FE | 3 | P0 | T-001, T-004 | Tipos importáveis; interceptors com testes |
| T-067 | CI no GitHub Actions: lint, testes do back (serviço MySQL), testes do front, `redocly lint` do `openapi.yaml` e build do front (C-07) | INFRA | 3 | P1 | T-001, T-003, T-004 | Pipeline verde em um pull request; falha se o contrato ou um teste quebrar |

## Épico 1 · Design System (antes das telas)

| ID | Ticket | Est. | Aceite |
|---|---|---|---|
| T-010 | Tokens (CSS vars + Tailwind) claro/escuro | 3 | Troca de tema altera todas as cores |
| T-011 | `app-button`, `app-icon-button` + stories | 4 | Todas as variantes/estados nas stories; foco visível |
| T-012 | `app-text-field` (com erro, senha) + stories | 4 | Funciona como `ControlValueAccessor` |
| T-013 | `habit-card` (checkbox acessível) + stories | 5 | `role="checkbox"`/`aria-checked`, teclas Espaço/Enter |
| T-014 | `app-progress-ring` + stories | 3 | Reduced motion respeitado |
| T-015 | `color-picker`, `icon-picker`, `weekday-picker` (CVA) | 6 | Navegação por setas; erro "nenhum dia" |
| T-016 | `week-grid`, `stat-card`, `streak-badge` | 6 | Estados da tabela do doc 02 |
| T-017 | `toast`, `empty-state`, `skeleton`, `confirm-dialog`, navegação | 7 | Dialog com foco preso e Esc |

## Épico 2 · Autenticação

| ID | Ticket | Tipo | Est. | Dep. | Aceite |
|---|---|---|---|---|---|
| T-020 | Migration `users` (timezone) + model | BE | 2 | T-003 | Migration roda e desfaz |
| T-021 | Register/Login/Logout/Me + limiters `login` (5/min por e-mail + IP) e `register` (5/min por IP) + testes | BE | 5 | T-020 | 429 `TOO_MANY_REQUESTS` com `Retry-After` na 6ª tentativa de login e no 6º cadastro do mesmo IP; token expira em 7 dias; testes de feature verdes |
| T-022 | Slice NgRx `auth`, `AuthService`, restore de sessão (token em `localStorage`, C-03) | FE | 5 | T-006 | Recarregar página mantém sessão; 401 limpa sessão e leva a `/entrar` |
| T-023 | Páginas Login e Cadastro + guards + redirecionamento pós-login | FE | 6 | T-012, T-022 | Critérios de aceite de auth do doc 01 |

## Épico 3 · Hábitos (CRUD)

| ID | Ticket | Tipo | Est. | Dep. | Aceite |
|---|---|---|---|---|---|
| T-030 | Migration `habits`, model, factory, enum de cores, json `weekdays` | BE | 3 | T-020 | Migration roda e desfaz; índice `(user_id, archived_at)` |
| T-031 | CRUD + archive/unarchive + FormRequests + Policy + testes (inclui "outro usuário → 404") | BE | 7 | T-030 | RN-06 coberta |
| T-032 | Slice NgRx `habits` (entity) + effects + testes de reducer/selector | FE | 6 | T-022 | |
| T-033 | Página Lista de hábitos (ativos/arquivados) | FE | 4 | T-032, T-017 | Vazio, loading, erro |
| T-034 | Formulário criar/editar com validações e erros 422 | FE | 7 | T-015, T-032 | Aceite "Criar hábito" do doc 01 |
| T-035 | Arquivar/excluir com diálogo de confirmação | FE | 3 | T-033 | |

## Épico 4 · Hoje e marcação (coração do app)

| ID | Ticket | Tipo | Est. | Dep. | Aceite |
|---|---|---|---|---|---|
| T-040 | `ScheduleChecker` puro + testes de tabela | BE | 3 | T-030 | |
| T-041 | `StreakCalculator` puro + testes dos 6 casos de borda | BE | 6 | T-040 | Todos os casos do doc 01 verdes |
| T-042 | Migration `habit_logs` (único `(habit_id, date)`) + `PUT/DELETE logs/{date}` + regras RN-01..05 + testes | BE | 6 | T-040 | Códigos de erro do OpenAPI na ordem do doc 05 seção 3 |
| T-043 | `GET /today` (fuso do usuário, 2 queries) + testes | BE | 5 | T-041, T-042 | |
| T-044 | Slice NgRx de marcação com atualização otimista e reversão + testes de effect | FE | 7 | T-032, T-042 | Falha de API (422, 401, rede) reverte e mostra toast; ordem por hábito e data (`groupBy` + `concatMap`); streak vem da resposta do PUT/DELETE |
| T-045 | Página Hoje (anel de progresso, lista, estados) | FE | 7 | T-013, T-014, T-043, T-044 | RF-11..14; data enviada no fuso do perfil (doc 04 seção 8) |

## Épico 5 · Semana e Estatísticas

| ID | Ticket | Tipo | Est. | Dep. | Aceite |
|---|---|---|---|---|---|
| T-050 | `GET /week?start=` + testes | BE | 4 | T-042 | |
| T-051 | Página Semana (navegação por query param, células interativas) | FE | 7 | T-016, T-050 | RF-15, RF-16 |
| T-052 | `GET /stats` (sequência atual/maior, taxa 30 dias, melhor dia) + testes | BE | 6 | T-041 | Bate com os casos de borda |
| T-053 | Página Estatísticas | FE | 5 | T-016, T-052 | Valor nulo exibe "—" |

## Épico 6 · Polimento e medição

| ID | Ticket | Tipo | Est. | Prio | Dep. | Aceite |
|---|---|---|---|---|---|---|
| T-060 | Tema claro/escuro persistido + `prefers-color-scheme` | FE | 3 | P0 | T-010 | RF-18 |
| T-061 | Revisão de acessibilidade (teclado, leitor de tela, contraste, 360 px) | FE | 4 | P0 | T-045, T-051, T-053 | Sem violações críticas; telas sem rolagem horizontal em 360 px (RNF-01, RNF-02) |
| T-062 | README final de cada repositório (como rodar, versões, decisões, o que a IA errou) | DOC | 3 | P0 | T-002, T-003, T-004 | Outra pessoa consegue rodar |
| T-063 | E2E (Playwright) do fluxo principal: login, criar hábito, marcar, ver na Semana | FE | 5 | P1 | T-023, T-034, T-045, T-051, T-067 | Fluxo verde localmente e no CI |
| T-064 | Versionar frequência do hábito (`habit_schedules`) — resolve D-01 (opcional, bônus) | BE+FE | 10 | P2 | T-030, T-041 | Mudar frequência não altera o passado |
| T-065 | Reescrever slice de hábitos com NgRx SignalStore e comparar | FE | 5 | P2 | T-032 | Nota comparativa no README |
| T-066 | Meta semanal e "lembrete" visual de hábito parado | BE+FE | 8 | P2 | T-045 | |
| T-068 | Logs estruturados em JSON e eventos de métrica (C-06): `request_id`, rota, status, duração; `event=user_registered`, `habit_created`, `habit_marked`, `habit_unmarked`; rotação diária, retenção 14 dias | BE | 4 | P1 | T-021, T-031, T-042 | Linha de log por requisição e por evento, sem dado pessoal além do id; M4 e guardrail de 5xx calculáveis dos logs (RNF-07) |
| T-069 | Seed de desenvolvimento e script de medição: métricas M1 a M6 do PRD, LCP no Lighthouse, p95 de `/today` e `PUT logs` | BE | 4 | P1 | T-043, T-052, T-068 | Seed (20 hábitos, 365 dias); LCP da tela Hoje < 2 s e p95 dentro do orçamento da SPEC seção 8, ou desvio registrado na retrospectiva |

## Roteiro por sprints (sugestão: 2 semanas, ~15–20 h/semana)

| Sprint | Foco | Tickets |
|---|---|---|
| 1 | Fundação + DS básico + CI | T-001..T-006, T-010..T-012, T-067 |
| 2 | Auth + DS restante | T-013..T-015, T-017, T-020..T-023 |
| 3 | CRUD de hábitos | T-030..T-035 |
| 4 | Hoje + marcação (+ `week-grid`, `stat-card`, `streak-badge`) | T-016, T-040..T-045 |
| 5 | Semana + Stats + polimento + E2E | T-050..T-063 |
| 6 | Observabilidade e medição | T-068, T-069 |

Tickets P2 (T-064, T-065, T-066) ficam fora do roteiro: são bônus opcionais, escolhidos depois do sprint 6.
O T-016 (6 h) foi movido do sprint 2 para o sprint 4 para deixar todos os sprints dentro de 30 a 40 h (o primeiro uso dele é no sprint 5); ver ADR-0009.

## Totais
Recalculados por `python3 tools/audit_docs.py --totais`; a auditoria compara estas tabelas com os tickets acima.

| Épico | Tickets | Horas | P0 (h) | P1 (h) | P2 (h) |
|---|---|---|---|---|---|
| Épico 0 · Fundação | 7 | 25 | 22 | 3 | 0 |
| Épico 1 · Design System | 8 | 38 | 38 | 0 | 0 |
| Épico 2 · Autenticação | 4 | 18 | 18 | 0 | 0 |
| Épico 3 · Hábitos (CRUD) | 6 | 30 | 30 | 0 | 0 |
| Épico 4 · Hoje e marcação | 6 | 34 | 34 | 0 | 0 |
| Épico 5 · Semana e Estatísticas | 4 | 22 | 22 | 0 | 0 |
| Épico 6 · Polimento e medição | 9 | 46 | 10 | 13 | 23 |

| Sprint | Tickets | Horas |
|---|---|---|
| Sprint 1 | 10 | 36 |
| Sprint 2 | 8 | 39 |
| Sprint 3 | 6 | 30 |
| Sprint 4 | 7 | 40 |
| Sprint 5 | 8 | 37 |
| Sprint 6 | 2 | 8 |
| Soma dos sprints | 41 | 190 |

| Prioridade | Tickets | Horas |
|---|---|---|
| P0 | 37 | 174 |
| P1 | 4 | 16 |
| P2 | 3 | 23 |
| P0 + P1 | 41 | 190 |
| Total | 44 | 213 |

## Cobertura RF -> ticket

| RF | Tickets |
|---|---|
| RF-01 | T-020, T-021, T-023 |
| RF-02 | T-021, T-022, T-023 |
| RF-03 | T-021, T-022 |
| RF-04 | T-023 |
| RF-05 | T-020, T-023 |
| RF-06 | T-030, T-031, T-034 |
| RF-07 | T-031, T-034 |
| RF-08 | T-031, T-035 |
| RF-09 | T-031, T-035 |
| RF-10 | T-031, T-033 |
| RF-11 | T-043, T-045 |
| RF-12 | T-042, T-044 |
| RF-13 | T-044, T-045 |
| RF-14 | T-014, T-045 |
| RF-15 | T-050, T-051 |
| RF-16 | T-051 |
| RF-17 | T-052, T-053 |
| RF-18 | T-005, T-060 |

## Cobertura RNF -> ticket

| RNF | Tickets (implementação e verificação) |
|---|---|
| RNF-01 | T-011, T-013, T-017, T-061 (verificação: addon a11y do Storybook e revisão manual) |
| RNF-02 | T-010, T-061 (verificação: viewport de 360 px sem rolagem horizontal) |
| RNF-03 | T-045, T-069 (verificação: Lighthouse, LCP da tela Hoje < 2 s com o seed) |
| RNF-04 | T-003, T-004, T-021, T-031 (verificação: testes de feature de 429, Policy e CORS) |
| RNF-05 | T-001, T-003, T-006 (verificação: `redocly lint` no CI, T-067) |
| RNF-06 | T-041, T-031, T-042, T-052, T-067 (verificação: relatório de cobertura do Pest no CI) |
| RNF-07 | T-068 (verificação: linhas de log JSON com `request_id` e `event=`) |
