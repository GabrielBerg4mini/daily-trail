# ADR-0013 · Adotar o inglês como idioma do código e do produto

- **Status:** aceita (decidida pelo autor em 2026-12-21)
- **Data:** 2026-12-21
- **Origem:** o autor notou funções e textos em português nos testes E2E e decidiu padronizar enquanto o projeto é pequeno.

## Contexto

Até aqui o código misturava os dois idiomas: nomes de pastas e arquivos já estavam em inglês, mas comentários, nomes de testes, variáveis, mensagens da API, valores do contrato (`mostarda`, `agua`), a rota `/entrar` e a query `?arquivados` estavam em português. Misturar idiomas dificulta a leitura, a busca e a colaboração, e o custo de corrigir cresce a cada ticket novo.

## Opções consideradas

1. **Tudo em inglês: código, comentários, testes, contrato, mensagens da API e textos da interface.** Prós: um só idioma, padrão de mercado, bom para portfólio. Contras: o produto deixa de falar português com o usuário final; é preciso ajustar os docs que citam os nomes antigos.
2. **Código em inglês e textos de interface em português (com i18n).** Prós: produto em português. Contras: mais complexidade (i18n) sem demanda na v1.
3. **Manter a mistura.** Prós: nenhum trabalho agora. Contras: a dívida cresce com cada ticket.

## Decisão

Escolhemos a opção 1 **porque** o autor não pretende usar português no projeto e este é o momento mais barato de padronizar. Regras:

- **Em inglês:** identificadores, comentários, nomes de testes, mensagens de commit, mensagens de erro da API, textos de notificação e de interface, valores de enum do contrato (`coral, mustard, olive, teal, blue, lilac`; `water, book, running, ...`), rotas do front (`/login`, `/today`, `/week`, `/habits`), parâmetros de query (`archived`, `start`), tags do OpenAPI (`Habits`, `Logs`, `Views`), nomes de tokens CSS e de stories.
- **Mensagens de erro canônicas:** `Unauthenticated.`, `Resource not found.`, `The given data is invalid.`, `Too many attempts. Please wait a minute.` O front decide pelo `code`, nunca pelo texto (C-14).
- **Idioma da interface:** `lang="en"`; sem i18n na v1.
- **Fica em português por enquanto:** a prosa dos documentos em `docs/` (PRD, SPEC, ADRs, backlog, wireframes) e o `CONVENTIONS.md`. Ver "Consequências".
- **Pergunta em aberto:** o nome do produto (agora **Daily Trail**, decidido em 2026-12-29; antes TrilhaDiária) e os nomes técnicos derivados dele (`trilha_test`, `DB_DATABASE=trilha`, `trilha.token` no `localStorage`, projeto Docker `trilha-diaria`, pacote `trilha-diaria`) não foram alterados.

## Consequências

- Feito junto com esta decisão: tradução de `backend/`, `frontend/`, `e2e/`, `docker/`, contrato `api/openapi.yaml` (tipos TypeScript regenerados) e referências técnicas nos docs.
- Fica mais fácil: ler, buscar e revisar o código; novos tickets já nascem no padrão.
- Dívida assumida: traduzir a prosa dos docs e os textos dos wireframes (`docs/03-wireframes.html`) para inglês. Enquanto isso, docs em português descrevem um produto cujo texto de interface é inglês.
- Para reverter: voltar o contrato e as mensagens e, se desejado, introduzir i18n (opção 2).
- Sinal de revisão: surgir público-alvo que exija interface em português.

## Como esta decisão foi tomada

O autor pediu o padrão em inglês para tudo. A IA levantou onde havia português (cerca de 40 arquivos de código, o contrato e os docs), traduziu e propôs deixar a prosa dos docs e o nome do produto como perguntas abertas, por serem decisões maiores.
