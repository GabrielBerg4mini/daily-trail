# 04 · Arquitetura do Front (Angular)

> Convenções comuns aos projetos (versões, testes, token, limites de taxa): [`../CONVENTIONS.md`](../CONVENTIONS.md). Decisões deste projeto: [`adr/`](adr/).

## 1. Princípios

- **Standalone** em tudo (sem NgModules), `provideRouter` com rotas lazy (`loadComponent`/`loadChildren`).
- **Signals** para estado local de componente e derivados (`computed`), `input()`/`output()`/`model()` na API dos componentes.
- **RxJS** para fluxos assíncronos: HTTP, debounce, eventos, composição (`switchMap`, `exhaustMap`, `catchError`).
- **NgRx** para estado de domínio compartilhado (auth, hábitos, marcações). Use `@ngrx/store` + `@ngrx/effects` + selectors (e `selectSignal` nos componentes).
- `ChangeDetectionStrategy.OnPush` em todos os componentes; `@for` com `track`; `@if`/`@defer` quando fizer sentido.
- **Zoneless** (já configurado no projeto) com Signals; sem zone.js.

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
| `/login` | guest | Login |
| `/register` | guest | Cadastro |
| `/` → `/today` | auth | redireciona |
| `/today` | auth | Hoje |
| `/week` | auth | Semana (`?start=YYYY-MM-DD`) |
| `/habits` | auth | Lista (ativos/arquivados). **T-033 feito**: ativos numa lista e arquivados numa seção recolhida (só busca na API ao abrir, uma vez), com estados de carregando (skeleton + `aria-busy`), vazio (mesmo componente do Hoje, com "Create habit") e erro (alerta da página com "Try again"). O menu "⋯" de cada linha (editar, arquivar, excluir) vem com T-034/T-035. |
| `/habits/new`, `/habits/:id/edit` | auth | Formulário. **T-034 feito**: um componente só (`HabitFormPage`) para criar e editar. Nome (2–60, sem contar espaços nas pontas), cor e ícone (já vêm com coral/água, para o formulário ser válido só com o nome) e frequência ("Every day" ou "Specific days" com o seletor de dias, mínimo 1). O botão Salvar fica desabilitado enquanto o formulário é inválido e mostra o estado de carregando; os erros aparecem depois que a pessoa toca no campo. Um 422 volta do servidor por campo (nome e dias aparecem no lugar certo e somem ao editar; campo sem lugar no formulário vira um aviso geral). Ao salvar: toast ("Habit created."/"Habit saved.") e volta para `/habits`, **não para Hoje** como diz o doc 01, porque Hoje ainda é provisória (T-045); rever lá. Na edição o hábito vem do store; aberto pelo endereço, busca nos ativos e depois nos arquivados (dá para editar arquivado) antes de dizer "não existe"; um `:id` que não é número inteiro positivo nem chama a API. |
| `/stats` | auth | Estatísticas |
| `**` | — | Não encontrada |

Query param da semana mantém a navegação reproduzível (recarregar mantém a semana).

**Guards (T-023):** `authGuard` e `guestGuard` (em `core/auth/`) esperam o `sessionReady` do slice `auth`, então recarregar uma página privada não pisca a tela de login. Sem sessão, `authGuard` leva a `/login?returnUrl=<rota>`; depois de entrar (ou cadastrar), o effect `redirectAfterSignIn$` volta para essa rota (RF-04). O `returnUrl` vem da barra de endereço, então passa por `safeReturnUrl`: só caminho interno é aceito (nada de `https://...`, `//host`, `\\`, `javascript:` nem `/login`), senão vai para `/today`. Quando a sessão expira no meio do uso (401), o `errorInterceptor` também leva a `/login?returnUrl=<página onde a pessoa estava ou para onde ia>`, então depois de entrar de novo ela volta ao mesmo ponto; ele lê esse destino **antes** de avisar o store, porque o aviso faz o guard redirecionar e o router já estaria em `/login`. Rotas em inglês (`/login`, `/register`, ADR-0013): os wireframes ainda mostram `/entrar` e `/cadastrar`. Enquanto a página "não encontrada" não existe, `**` redireciona para `/today`. `/today` é uma página provisória (T-045 a substitui).

**Telas de auth:** o 422 do servidor entra no campo certo (`password_confirmation` → `passwordConfirmation`) e some quando a pessoa edita o campo; login errado mostra uma mensagem genérica, escrita por nós por `code` (o `message` do servidor nunca é renderizado nessa mensagem); no 429 o botão fica desabilitado com contagem regressiva a partir do `Retry-After`. O `NotificationHost` (em `core/layout/`) desenha os toasts do `NotificationService`, que até o T-023 não apareciam em tela nenhuma (aviso de sessão expirada, erro de rede).

## 4. HTTP

- `authInterceptor` (funcional, `HttpInterceptorFn`): anexa `Authorization: Bearer`.
- `errorInterceptor`: em 401 (token ausente, revogado ou expirado após 7 dias) limpa a sessão e redireciona para `/login`; em 422 repassa os erros de campo; em 429 mostra toast com a espera indicada por `Retry-After`; em 5xx dispara toast.
- Tipos dos **DTOs derivados do OpenAPI** (`openapi-typescript`), em snake_case como o contrato. Não escreva tipos de API "de cabeça". Componentes, store e templates usam **modelos de domínio em camelCase**, ligados aos DTOs por **mappers** explícitos em `data-access/` (ADR-0014). Se o DTO já é camelCase, o modelo é só um apelido dele.
- `HttpClient` só aparece em `data-access/`, que devolve modelos já mapeados.
- URL base por `InjectionToken` e `environment`.
- Decisões de UI por `code` do enum `ErrorCode` do OpenAPI, nunca pela `message`.

## 5. Estado NgRx (slices)

**auth:** `user`, `token`, `status` (`idle|loading|error`), `error` (`AuthFailure`: `code`, `message`, `fieldErrors`) e `sessionReady`.
Actions: `login`, `register` (cada um com `Success`/`Failure`), `restoreSession` (`Success`/`Failure`), `logout`, `loggedOut`, `sessionExpired` (401 vindo do `errorInterceptor`), `clearError`.
`sessionReady` fica `false` até o app saber se o token guardado ainda vale; os guards (T-023) esperam por ele, para recarregar uma página privada não piscar a tela de login. O `restoreSession` roda na partida (`provideAppInitializer`); sem token não chama a API, e se a API estiver fora do ar o token é mantido para a próxima recarga tentar de novo. O `login`/`register` usam `exhaustMap` (clique duplo não gasta o limite de 5/min).

**habits (T-032):** entidades (`@ngrx/entity`, ordenadas por id), `status` (`idle|loading|error`), `error` (`ApiFailure`, o mesmo formato do auth: `code`, `message`, `fieldErrors`, `retryAfterSeconds`) e `showArchived` (qual lista a página mostra).
Actions: `load({archived})`, `create`, `update`, `archive`, `unarchive`, `delete` (cada uma com `Success`/`Failure`) e `clearError`.
- **Uma coleção só, duas listas:** ativos e arquivados ficam no mesmo `EntityState`; os selectors (`selectActiveHabits`, `selectArchivedHabits`, `selectVisibleHabits`) separam por `archivedAt`. Um `loadSuccess` troca só a lista que foi carregada (e remove o hábito que o servidor não devolveu mais), então recarregar os ativos não apaga os arquivados.
- **Concorrência:** `load` usa `switchMap` (só a última lista conta) com `takeUntil(loggedOut, sessionExpired)`, para uma resposta atrasada não encher o estado de quem já saiu; `create` usa `exhaustMap` (clique duplo não cria dois hábitos); `update`/`archive`/`unarchive`/`delete` usam `concatMap` (saem na ordem em que a pessoa fez).
- **Privacidade:** o slice volta ao estado inicial em `loggedOut`, `sessionExpired`, `loginSuccess` e `registerSuccess`. Sem isso, quem entrasse depois no mesmo navegador teria os hábitos do anterior na memória (e no Redux DevTools). Recarregar a página (`restoreSessionSuccess`) não limpa, porque é a mesma sessão.
- **Erros:** um 422 de `create`/`update` fica no `error.fieldErrors` para o formulário (T-034) mostrar. As demais falhas viram toast com texto nosso (nunca a `message` do servidor), **exceto** as que o `errorInterceptor` já avisou (sem conexão, 401, 429 e 5xx): o `ApiFailure` carrega o `status` HTTP justamente para o effect saber disso e não empilhar dois avisos do mesmo erro (foi um defeito real, achado no navegador: uma falha 500 mostrava três alertas). O tipo (`ApiFailure`) fica em `core/http/api-failure.ts` e o auth o reaproveita.
- **Sem otimismo por ora:** diferente de `logs`, aqui a tela espera a resposta do servidor antes de mudar (criar/editar/arquivar são raros e o 422 precisa voltar para o formulário).

**logs / today:** mapa `{ [habitId]: { [date]: boolean } }` mais `todayView` (hábitos esperados + progresso).
Actions: `toggleRequested({habitId, date, done})` → reducer aplica **otimista**; effect chama API com `groupBy(habitId + date)` e `concatMap` dentro de cada grupo (ADR-0005) → `toggleConfirmed` ou `toggleReverted` (+ toast).

Selectors-chave: `selectTodayHabits`, `selectTodayProgress` (feitos/total), `selectWeekGrid(weekStart)`.

Decisões tomadas (registradas em ADR; reveja se discordar):
- **Token em `localStorage`** (C-03, ADR-0001): sobrevive ao recarregar. Risco: qualquer XSS lê o token. Mitigações obrigatórias: proibido `innerHTML` com dado do usuário e `bypassSecurityTrust*` (regra de lint, T-004), CSP básico no nginx (T-002) e token com expiração de 7 dias. Alternativa (cookie com Sanctum SPA) é bônus P2.
- **Depois de marcar, usar a resposta do `PUT`/`DELETE`** (`done` e `current_streak`) e **não** recarregar `GET /today` (ADR-0004). Se a resposta divergir do estado otimista, vale a resposta do servidor.
- **Ordem das chamadas** (ADR-0005): o effect agrupa por `habitId + date` (`groupBy`) e processa cada grupo com `concatMap`; assim as chamadas da mesma célula saem em ordem e a última intenção da pessoa é a que fica no servidor.
- **Erro na marcação** (ADR-0008): qualquer falha (422, 401, 429, 5xx, rede) dispara `toggleReverted` e o toast; no 401 o `errorInterceptor` também limpa a sessão e leva a `/login`.

## 6. Formulários

- Reactive Forms **tipados** e não nulos (`FormGroup<{ name: FormControl<string> ... }>`).
- Validadores customizados: `minSelectedWeekdays`, `passwordsMatch` (nível do grupo).
- Erros de servidor (422) mapeados nos controles via `setErrors({ server: msg })`; o mapper converte o nome do campo (`password_confirmation` → `passwordConfirmation`).

## 7. Testes

- Unitários com o **executor padrão do Angular CLI** da versão instalada (C-02; a escolha fica registrada no README, ticket T-004) para: reducers, selectors, effects (marble tests), pipes/utils de data.
- Componentes do DS cobertos pelo Storybook (interaction tests + a11y).
- E2E (Playwright, T-063, P1): login → criar hábito → marcar → ver na semana. Roda localmente e no CI (T-067).

## 8. Datas

Centralize utilitários (`startOfWeek`, `isWithinLast7Days`, `toISODate`) em `shared/utils/date.ts`, com testes. **Evite** `new Date("YYYY-MM-DD")` para datas locais (interpreta como UTC); parseie manualmente ou use `date-fns`. A "data de hoje" enviada à API é calculada no **fuso do perfil** (`user.timezone`), não no do dispositivo (ADR-0007); o back valida de novo.

## 9. Armadilhas comuns (para revisar o que a IA gerar)

- Assinatura de `Observable` sem `takeUntilDestroyed`/async pipe/`toSignal` (vazamento).
- `any` em respostas HTTP (o lint com checagem de tipos, `no-unsafe-*`, bloqueia; dado de borda é `unknown`).
- Efeitos NgRx sem tratar erro (`catchError` dentro do `switchMap`, não fora).
- Lógica de negócio (streak) duplicada no front: **a fonte da verdade é o back**; o front só exibe.

## 10. Tipagem forte (ADR-0014)

- `tsconfig.json`: `strict`, `noUncheckedIndexedAccess` e `strictTemplates` explícitos; índice de array/mapa devolve `T | undefined`.
- ESLint `recommendedTypeChecked`: `any` e `no-unsafe-*` são erro.
- Valores do contrato como uniões de literais; formulários tipados; nunca `as` para "fazer passar".
- `get<Dto>()` não valida em runtime (aceito na v1; validação de resposta é evolução P2).

## 11. Segurança do front (C-03)

- Nunca usar `innerHTML` com dado do usuário nem `bypassSecurityTrust*`; o lint do T-004 bloqueia.
- Token só no `localStorage`; nunca em URL, log ou estado persistido além da chave do token.
- CSP básico servido pelo nginx (T-002): `default-src 'self'`, `connect-src` com a origem da API.
