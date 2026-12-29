<p align="center"><img src="frontend/public/logo.svg" alt="Daily Trail" height="56"></p>

# 01 · Daily Trail — rastreador de hábitos

Projeto de treino fullstack. Objetivo: praticar Angular moderno (standalone, Signals, RxJS, NgRx, Storybook, Tailwind + SCSS/BEM) e Laravel (API REST, Sanctum, MySQL, Docker sem Sail), atuando como engenheiro e usando a IA como apoio sob supervisão.

## Stack

| Camada | Tecnologia |
|---|---|
| Front | Angular (última versão estável na data de início, C-01), standalone components, Signals, RxJS, NgRx (Store + Effects), Tailwind, SCSS com BEM, Storybook |
| Back | Laravel (última versão estável na data de início, C-01), Sanctum (token de 7 dias), Form Requests, Policies, API Resources, Pest (sobre PHPUnit) |
| Banco | MySQL 8.x (tag fixa) |
| Infra | Docker Compose (sem Sail): `nginx`, `php-fpm`, `mysql`, `node` (opcional) |

## Ambiente de desenvolvimento (Docker)

Tudo roda em containers, com versões fixas (C-01). Requisitos no seu computador: Docker e Docker Compose.

| Serviço | Imagem / versão | Porta no host |
|---|---|---|
| `db` | `mysql:8.4.13` | 3307 |
| `app` | build próprio sobre `php:8.4.29-fpm-bookworm` (Composer 2.9.8, pcov) | só rede interna (9000) |
| `web` | `nginx:1.30.9-alpine` | 8000 |
| `front` | `node:22.24.0-alpine` (profile `front`) | 4200 |

Primeiro uso:

```bash
cp .env.example .env        # depois troque as senhas
docker compose up -d db     # sobe o banco (cria também o banco de testes)
```

### Back-end (`backend/`)

Gerado dentro do container `app` (T-003, em andamento). Versões (travadas em `composer.lock`): Laravel 13.48.0, Sanctum (token com expiração de 7 dias), Pest 4.7.8 sobre PHPUnit 12.5.33. Os testes rodam em um MySQL real, no banco `trilha_test`.

```bash
docker compose up -d app web                      # API em http://localhost:8000/api/up
docker compose run --rm app composer <comando>    # Composer dentro do container
docker compose run --rm app php artisan <comando> # artisan dentro do container
docker compose run --rm app vendor/bin/pest       # testes (inclui a comparação do enum ErrorCode com o contrato)
docker compose run --rm app php -d pcov.enabled=1 vendor/bin/pest --coverage   # cobertura
```

`tests/TestCase.php` aborta qualquer teste cujo banco não termine em `_test`, porque o `RefreshDatabase` apaga todas as tabelas.

### Front-end (`frontend/`)

Gerado dentro do container `front` (T-004). Versões (travadas em `package-lock.json`): Angular 22.3.4 (standalone, **zoneless**, SCSS, `strict`), NgRx 22.0.1, Tailwind 4.3.5, TypeScript 6.0.3, angular-eslint 22.8.0. Testes: executor padrão do Angular CLI (C-02), que nesta versão é o **Vitest 5.1.2** com jsdom.

```bash
docker compose up -d front                       # http://localhost:4200 (ng serve, recarga automática)
docker compose run --rm front npx ng test --watch=false
docker compose run --rm front npx ng lint
docker compose run --rm front npx ng build
```

Tipos da API: gerados do contrato com `docker compose run --rm front npm run api:types` (arquivo `src/app/shared/models/api.generated.ts`, versionado; apelidos em `api.types.ts`). O gerador (`openapi-typescript@7.13.0`) roda isolado via `npx` com versão fixa, porque ele ainda declara compatibilidade só com TypeScript 5 e o projeto usa o 6. Sempre que o `api/openapi.yaml` mudar, regenere e rode os testes: `api-types.spec.ts` falha se um campo obrigatório deixar de ser obrigatório.

Cliente HTTP (`src/app/core/http/`): `authInterceptor` anexa o token Bearer só às chamadas da nossa API; `errorInterceptor` trata 401 (limpa a sessão e vai para `/login`), 429 (usa o `Retry-After`), 5xx e falta de conexão, sempre decidindo pelo `code` do contrato. As mensagens vão para o `NotificationService` (`core/notifications/`), que o toast do T-017 vai consumir.

O lint proíbe `innerHTML`, `outerHTML`, `insertAdjacentHTML` e `bypassSecurityTrust*` (C-03): um XSS poderia ler o token do `localStorage`. O Tailwind fica em `src/tailwind.css` e o SCSS global em `src/styles.scss`.

### Storybook e tokens do design system

Storybook 11.0.7 (`@storybook/angular`) com os addons `a11y`, `docs` e `themes`. Os tokens (cores claro/escuro, paleta de hábitos, raios, sombra, movimento) vivem em `src/tailwind.css` (tema do Tailwind v4 + diferenças do escuro) como CSS custom properties, lidas tanto pelos utilitários do Tailwind quanto pelo SCSS BEM; `src/styles/tokens.spec.ts` falha se algum par de cores perder o contraste WCAG AA; o tema é o atributo `data-theme` no `<html>` (`light`/`dark`), o mesmo que o app usará. As fontes Fraunces e Nunito vêm do `@fontsource` (locais, sem CDN, em `src/styles/_fonts.scss`).

```bash
docker compose --profile tools up -d storybook   # http://localhost:6006 (botão "Theme" na barra alterna claro/escuro)
docker compose run --rm front npm run build-storybook   # build estático em frontend/storybook-static (ignorado pelo git)
```

O serviço `storybook` não roda `npm ci` (reaproveita o `node_modules` do `front`, pois dois `npm ci` na mesma pasta se atrapalham): suba o `front` antes pelo menos uma vez. Novas stories ficam ao lado do componente (`*.stories.ts`); a regra `a11y: error` faz violação de acessibilidade reprovar a story.

## Estratégia de testes

Camadas, da mais rápida para a mais completa. Cada ticket nasce com testes escritos **antes** do código (ver o histórico dos commits).

| Camada | Ferramenta | O que prova | Comando |
|---|---|---|---|
| Back: unidade e API | Pest (MySQL real, banco `trilha_test`) | regras de negócio, formato de erro, CORS, limites | `docker compose run --rm app vendor/bin/pest` |
| Front: unidade | Vitest (executor do Angular CLI) | reducers, effects, interceptors, tipos do contrato | `docker compose run --rm front npx ng test --watch=false` |
| Ponta a ponta | Playwright (Chrome desktop e celular de 360 px) | o sistema inteiro, num navegador de verdade: CORS, cabeçalhos, erros, acessibilidade (axe) | `docker compose run --rm e2e` |
| Storybook (E2E) | Playwright sobre o Storybook | toggle de tema, fontes locais, acessibilidade (axe) das stories nos dois temas | `docker compose --profile tools --profile prod-like up -d --build` e depois `docker compose run --rm e2e` |
| Estilo e segurança | Pint, ESLint, auditoria dos docs | padrões, `innerHTML` proibido, docs coerentes | `vendor/bin/pint --test`, `ng lint`, `python3 tools/audit_docs.py` |

O Playwright roda em container (imagem oficial com os navegadores) na rede do host, para o navegador acessar `http://localhost:4200` e `:8000` como o seu. Suba o ambiente antes (`docker compose --profile tools --profile prod-like up -d --build`: inclui o Storybook e o `spa`, o build de produção atrás do nginx com a CSP, em `http://localhost:4300`). A versão do pacote em `e2e/package.json` precisa ser igual à da imagem em `docker-compose.yml`. Relatório de falhas (print e trace): `e2e/playwright-report` e `e2e/test-results`.

Regra do projeto: todo bug achado vira primeiro um teste que falha. Exemplo: o 401 sem `Accept: application/json` devolvia 500; o teste E2E pegou, o teste Pest foi escrito antes da correção.

## Convenções comuns

Este projeto segue as convenções C-01 a C-14 de [`CONVENTIONS.md`](CONVENTIONS.md) (versões, testes, token, limites de taxa, desempenho, logs, CI, HTTPS, concorrência, busca, exclusão de conta, IDs, dinheiro e datas, contrato). O que mudou aqui por causa delas está em [`docs/adr/0001-adoption-of-common-conventions.md`](docs/adr/0001-adoption-of-common-conventions.md). As versões exatas das ferramentas são registradas no README do código, nos tickets T-002 a T-004.

## Mapa da documentação

| Arquivo | Para quê |
|---|---|
| `docs/01-specification.md` | O que construir: requisitos, regras de negócio, critérios de aceite |
| `docs/PRD.md` | Visão de produto: problema, objetivos, métricas de sucesso, fases e marcos |
| `docs/SPEC.md` | Visão técnica: arquitetura, regras críticas, desempenho e medições, testes, riscos |
| `docs/02-design-system.md` | Tokens, tipografia, componentes, convenção BEM + Tailwind, lista do Storybook |
| `docs/03-wireframes.html` | Wireframes de todas as telas (abra no navegador) |
| `docs/04-frontend-architecture.md` | Pastas, estado (Signals x NgRx), rotas, interceptors |
| `docs/05-backend-architecture.md` | Camadas Laravel, banco, Docker, testes |
| `docs/06-backlog.md` | Tickets ordenados com estimativa, dependências e Definition of Done |
| `api/openapi.yaml` | Contrato da API (fonte da verdade entre front e back) |
| `docs/diagrams/` | Diagramas Mermaid e a tabela de inconsistências resolvidas |
| `docs/architecture/flows.py` | Texto dos mapas de fluxo (PNG/SVG em `docs/architecture/flows/`) |
| `docs/adr/` | Decisões (ADRs 0001 a 0016; 0001 a 0012, o 0015 e o 0016 com status "proposta", o 0013 e o 0014 "aceita", todos com como reverter) |
| `docs/CORRECTIONS.md` | Registro das correções documentais e da auditoria final |
| `docs/retrospective.md` | Modelo para preencher a cada sprint (horas reais, erros da IA) |
| `tools/audit_docs.py` | Auditoria cruzada dos documentos: `python3 tools/audit_docs.py` |

## Como usar com a IA (fluxo recomendado)

1. Leia o ticket no backlog e escreva, com suas palavras, o que vai fazer.
2. Peça à IA uma proposta (arquivos, classes, testes) **antes** de gerar código.
3. Revise a proposta contra a especificação e o contrato OpenAPI.
4. Gere o código, rode, leia o diff linha a linha e rode os testes.
5. Anote no ticket o que a IA errou ou o que você mudou. Isso vira seu aprendizado.

## Ordem sugerida de trabalho

Contrato (OpenAPI) → Docker + esqueleto Laravel/Angular → Design System no Storybook → Auth → Hábitos (CRUD) → Hoje + marcar → Semana → Estatísticas → Polimento.

## Tamanho do backlog

Total do backlog: 213 h em 44 tickets, das quais 190 h são P0/P1 (41 tickets, 6 sprints) e 23 h são bônus P2. Detalhe e recálculo em [`docs/06-backlog.md`](docs/06-backlog.md).
