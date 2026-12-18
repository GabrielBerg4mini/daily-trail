# 04 · Arquitetura do Front (Angular)

> Convenções comuns aos projetos (versões, testes, token, limites de taxa): [`../CONVENTIONS.md`](../CONVENTIONS.md). Decisões deste projeto: [`adr/`](adr/).

## 1. Princípios

- **Standalone** em tudo (sem NgModules), `provideRouter` com rotas lazy (`loadComponent`/`loadChildren`).
- **Signals** para estado local de componente e derivados (`computed`), `input()`/`output()`/`model()` na API dos componentes.
- **RxJS** para fluxos assíncronos: HTTP, debounce, eventos, composição (`switchMap`, `exhaustMap`, `catchError`).
- **NgRx** para estado de domínio compartilhado (auth, hábitos, marcações). Use `@ngrx/store` + `@ngrx/effects` + selectors (e `selectSignal` nos componentes).
- `ChangeDetectionStrategy.OnPush` em todos os componentes; `@for` com `track`; `@if`/`@defer` quando fizer sentido.
- Zoneless se a versão instalada estabilizar; senão, mantenha zone.js e Signals normalmente.

### Quando usar o quê (regra de bolso)

| Situação | Ferramenta |
|---|---|
| Valor só dentro de um componente (menu aberto, aba ativa) | `signal()` |
| Valor derivado de outros | `computed()` |
| Dado do servidor compartilhado entre telas (hábitos, hoje, usuário) | NgRx Store + Effects |
| Fluxo temporal (busca com debounce, retry) | RxJS |
| Formulários | Reactive Forms tipados |
| Estado de UI global simples (tema) | serviço com `signal` + `localStorage` |

> Exercício extra depois: refaça o slice de "hábitos" com **NgRx SignalStore** para comparar.

## 2. Estrutura de pastas (por feature)

```
src/app/
  core/                 # singletons: interceptors, guards, config, api clients
    auth/               # AuthService (token), authGuard, guestGuard
    http/               # authInterceptor, errorInterceptor, apiBaseUrl token
    layout/             # shell (nav, outlet)
    theme/              # ThemeService
  shared/
    ui/                 # design system (componentes BEM + stories)
    pipes/ utils/ models/
  features/
    auth/               # login, registro
      pages/ store/ data-access/
    habits/             # lista, formulário
      pages/ components/ store/ data-access/
    today/              # tela Hoje
    week/               # tela Semana
    stats/              # estatísticas
  app.routes.ts
  app.config.ts
```

Dentro de cada feature: `data-access/` (serviços HTTP tipados), `store/` (actions, reducer, effects, selectors), `pages/` (componentes de rota, "smart"), `components/` (apresentacionais, "dumb", só `input`/`output`).

## 3. Rotas

| Rota | Guard | Página |
|---|---|---|
| `/entrar` | guest | Login |
| `/cadastrar` | guest | Cadastro |
| `/` → `/hoje` | auth | redireciona |
| `/hoje` | auth | Hoje |
| `/semana` | auth | Semana (`?inicio=YYYY-MM-DD`) |
| `/habitos` | auth | Lista (ativos/arquivados) |
| `/habitos/novo`, `/habitos/:id/editar` | auth | Formulário |
| `/estatisticas` | auth | Estatísticas |
| `**` | — | Não encontrada |

Query param da semana mantém a navegação reproduzível (recarregar mantém a semana).

## 4. HTTP

- `authInterceptor` (funcional, `HttpInterceptorFn`): anexa `Authorization: Bearer`.
- `errorInterceptor`: em 401 (token ausente, revogado ou expirado após 7 dias) limpa a sessão e redireciona para `/entrar`; em 422 repassa os erros de campo; em 429 mostra toast com a espera indicada por `Retry-After`; em 5xx dispara toast.
- Tipos TypeScript dos DTOs **derivados do OpenAPI** (gere com `openapi-typescript` e revise). Não escreva tipos de API "de cabeça".
- URL base por `InjectionToken` e `environment`.
- Decisões de UI por `code` do enum `ErrorCode` do OpenAPI, nunca pela `message`.

## 5. Estado NgRx (slices)

**auth:** `user`, `token`, `status` (`idle|loading|error`), `error`.
Actions: `login`, `loginSuccess`, `loginFailure`, `logout`, `restoreSession`.

**habits:** entidades (`@ngrx/entity`), `status`, `error`, filtro de arquivados.
Actions: `load`, `loadSuccess/Failure`, `create`, `update`, `archive`, `unarchive`, `delete` (+ sucessos/falhas).

**logs / today:** mapa `{ [habitId]: { [date]: boolean } }` mais `todayView` (hábitos esperados + progresso).
Actions: `toggleRequested({habitId, date, done})` → reducer aplica **otimista**; effect chama API com `groupBy(habitId + date)` e `concatMap` dentro de cada grupo (ADR-0005) → `toggleConfirmed` ou `toggleReverted` (+ toast).

Selectors-chave: `selectTodayHabits`, `selectTodayProgress` (feitos/total), `selectWeekGrid(weekStart)`.

Decisões tomadas (registradas em ADR; reveja se discordar):
- **Token em `localStorage`** (C-03, ADR-0001): sobrevive ao recarregar. Risco: qualquer XSS lê o token. Mitigações obrigatórias: proibido `innerHTML` com dado do usuário e `bypassSecurityTrust*` (regra de lint, T-004), CSP básico no nginx (T-002) e token com expiração de 7 dias. Alternativa (cookie com Sanctum SPA) é bônus P2.
- **Depois de marcar, usar a resposta do `PUT`/`DELETE`** (`done` e `current_streak`) e **não** recarregar `GET /today` (ADR-0004). Se a resposta divergir do estado otimista, vale a resposta do servidor.
- **Ordem das chamadas** (ADR-0005): o effect agrupa por `habitId + date` (`groupBy`) e processa cada grupo com `concatMap`; assim as chamadas da mesma célula saem em ordem e a última intenção da pessoa é a que fica no servidor.
- **Erro na marcação** (ADR-0008): qualquer falha (422, 401, 429, 5xx, rede) dispara `toggleReverted` e o toast; no 401 o `errorInterceptor` também limpa a sessão e leva a `/entrar`.

## 6. Formulários

- Reactive Forms **tipados** (`FormGroup<{ nome: FormControl<string> ... }>`).
- Validadores customizados: `minDiasSelecionados`, `senhasIguais` (nível do grupo).
- Erros de servidor (422) mapeados nos controles via `setErrors({ server: msg })`.

## 7. Testes

- Unitários com o **executor padrão do Angular CLI** da versão instalada (C-02; a escolha fica registrada no README, ticket T-004) para: reducers, selectors, effects (marble tests), pipes/utils de data.
- Componentes do DS cobertos pelo Storybook (interaction tests + a11y).
- E2E (Playwright, T-063, P1): login → criar hábito → marcar → ver na semana. Roda localmente e no CI (T-067).

## 8. Datas

Centralize utilitários (`startOfWeek`, `isWithinLast7Days`, `toISODate`) em `shared/utils/date.ts`, com testes. **Evite** `new Date("YYYY-MM-DD")` para datas locais (interpreta como UTC); parseie manualmente ou use `date-fns`. A "data de hoje" enviada à API é calculada no **fuso do perfil** (`user.timezone`), não no do dispositivo (ADR-0007); o back valida de novo.

## 9. Armadilhas comuns (para revisar o que a IA gerar)

- Assinatura de `Observable` sem `takeUntilDestroyed`/async pipe/`toSignal` (vazamento).
- `any` em respostas HTTP.
- Efeitos NgRx sem tratar erro (`catchError` dentro do `switchMap`, não fora).
- Lógica de negócio (streak) duplicada no front: **a fonte da verdade é o back**; o front só exibe.

## 10. Segurança do front (C-03)

- Nunca usar `innerHTML` com dado do usuário nem `bypassSecurityTrust*`; o lint do T-004 bloqueia.
- Token só no `localStorage`; nunca em URL, log ou estado persistido além da chave do token.
- CSP básico servido pelo nginx (T-002): `default-src 'self'`, `connect-src` com a origem da API.
