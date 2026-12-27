# Correções documentais · TrilhaDiária

Data: 2026-12-17. Aplicadas por IA, com autorização do autor do projeto, **aguardando revisão dele**. Cada escolha real tem um ADR em `docs/adr/` (status "proposta") com o passo a passo para reverter. O `docs/retrospective.md` não foi alterado: é um modelo para preencher durante o desenvolvimento.

Siglas: doc 01 = `docs/01-specification.md`; doc 04 = `docs/04-frontend-architecture.md`; doc 05 = `docs/05-backend-architecture.md`; doc 06 = `docs/06-backlog.md`; OpenAPI = `api/openapi.yaml`; wireframes = `docs/03-wireframes.html`; diagramas = `docs/diagrams/`; flows = `docs/architecture/flows.py`.

| # | Item | Resolução | Arquivos alterados | ADR |
|---|---|---|---|---|
| 1 | Doc 04 citava a rota antiga de hoje e a resposta do verbo errado (`PATCH`); o contrato tem `GET /today` e `PUT .../logs/{date}` | Confirmado só no doc 04 seção 5 (a SPEC apenas listava a inconsistência). Corrigido; a pergunta "usar a resposta ou recarregar" foi decidida: usar a resposta do `PUT`/`DELETE` | doc 04 (seção 5), SPEC (seções 12 e 14), diagrama 03, T-044 | 0004 |
| 2 | Limite de taxa: doc 05 no cadastro, RNF-04 só no login | C-04 aplicado: login 5/min (e-mail + IP), cadastro 5/min (IP), demais 60/min; 429 com `Retry-After` | doc 01 (RNF-04, aceites), doc 05 (seções 3, 4, 7), OpenAPI (429 e 401 em todas as rotas), T-003, T-021, wireframes, diagrama 03, flows (fluxo 3), SPEC, PRD | 0002 |
| 3 | OpenAPI sem enum `ErrorCode` e com um só exemplo de 422 de marcação | Enum com 10 códigos; `Error.code` usa o enum; resposta `MarkingRuleError` com um exemplo por código (5); ordem de validação descrita no `PUT` | OpenAPI, doc 05 (seções 3 e 4), SPEC (seção 5), `tools/audit_docs.py` | 0003 |
| 4 | Roteiro por sprints sem o T-063 (soma 174 h; total P0/P1 179 h) | T-063 no sprint 5; T-016 movido para o sprint 4; novo sprint 6; tickets T-067 a T-069; totais recalculados por script: 44 tickets e 213 h; P0+P1 190 h | doc 06 (tickets, roteiro, Totais, coberturas), PRD (seção 12), README | 0009 |
| 5 | `docs/diagrams/README.md` sem seção de inconsistências | Seção "Inconsistências encontradas e lacunas" criada no formato dos outros projetos | diagrams/README | n/a (documentação) |
| 6 | Sem `CORRECTIONS.md` nem ADRs | Criados: este arquivo e os ADRs 0001 a 0012 | docs/adr, este arquivo | 0001 a 0012 |
| 7 | D-01 | Decidida para a v1 (reavalia o passado, RN-08); T-064 é bônus opcional (P2, sem pendência); RN-08 reescrita sem ambiguidade | doc 01, PRD (seções 5, 9, 11), SPEC (seções 12 e 14), T-064, diagrama 04 | 0010 |
| 8 | Convenções C-01 a C-14 | Aplicadas: RNF-03 (LCP), RNF-04, novo RNF-07, token de 7 dias, Pest, executor do Angular CLI, CI, logs, HTTPS fora da v1, etc. | doc 01, 04, 05, 06, PRD, SPEC, README, OpenAPI | 0001 |

## Outras inconsistências e lacunas encontradas na varredura

| Item | Resolução | Arquivos | ADR |
|---|---|---|---|
| Tabela de endpoints do doc 05 juntava archive e unarchive em uma linha e não tinha limites | Uma linha por operação, com coluna "Limite"; auditoria compara com o OpenAPI (15 operações) | doc 05 | 0002 |
| Ordem de validação da marcação divergia entre doc 05 (4 passos) e SPEC/diagrama 04 (6 passos) | Doc 05 alinhado: posse, formato, futuro, janela, arquivado, esperado | doc 05 seção 3, OpenAPI | 0003 |
| 401 ausente em `/week`, `/stats`, archive, unarchive e marcações; 429 ausente nas rotas autenticadas; 422 ausente em `/today` | Acrescentados | OpenAPI | 0002 e 0003 |
| Tabela `personal_access_tokens` sem ticket de migration | Citada no T-003; cada tabela do doc 05 aponta o ticket de migration | doc 05, doc 06 | n/a |
| Faltava tabela RF -> ticket e RNF -> ticket | Criadas no doc 06 (RNF-07 incluído) | doc 06 | n/a |
| Tickets P1 e P2 do Épico 6 sem dependências; Épico 0 sem coluna de prioridade | Colunas `Prio` e `Dep.` acrescentadas; regra "Épicos 1 a 5 são P0" explícita | doc 06 | 0009 |
| T-020, T-030 e T-042 não nomeavam explicitamente a migration | Nomes explícitos e aceites | doc 06 | n/a |
| Caso de borda 6 (fuso) "ao menos documentar" | Comportamento documentado: fuso fixo e datas gravadas imutáveis | doc 01, doc 04 | 0007 |
| Sessão expirada na marcação otimista, página não encontrada: sem tratamento nos wireframes | Ramo 401 no diagrama 03; estados globais nos wireframes | diagrama 03, wireframes, doc 01, doc 04 | 0008 |
| Operador RxJS do effect de marcação em aberto (`concatMap` x `switchMap` x `exhaustMap`) | `groupBy(habitId + date)` com `concatMap` por grupo | doc 04 (seção 5), T-044, diagrama 03 | 0005 |
| `weekdays` em JSON, streak sem materialização, paginação, retenção, exclusão de hábito | Decisões registradas e "Decisão registrada" nas perguntas dos diagramas | diagramas 01 a 05, SPEC | 0006 e 0011 |
| M4 sem fonte de dados | Medida no servidor (logs JSON), ticket T-068; seed e script no T-069 | PRD, SPEC, doc 06 | 0012 |
| Front sem regra escrita para snake_case ↔ camelCase e para tipagem forte | DTO gerado + mappers para modelos camelCase; `strict`, `noUncheckedIndexedAccess`, `strictTemplates` e lint com tipos | doc 04, `tsconfig.json`, ESLint | 0014 |
| Falhas de login como 401, mensagem ou tempo diferentes para e-mail inexistente, limiters ainda não definidos, enumeração de e-mail no cadastro sem decisão | 422 `INVALID_CREDENTIALS` sempre, verificação de senha com hash falso, limiters `login` e `register`, enumeração no cadastro aceita e mitigada (ADR) | `AuthController`, `AppServiceProvider`, `AuthTest` | 0016 |
| Mistura de português e inglês no código | Padronizado em inglês (código, contrato, mensagens da API e interface); prosa dos docs fica para depois | código, `api/openapi.yaml`, docs 02/04/05, SPEC | 0013 |
| HTML do Angular sem política de segurança (token em `localStorage` exposto a XSS) | CSP estrita para scripts e cabeçalhos no nginx que serve o build de produção; E2E antes | `docker/nginx/spa*.conf`, `docker/spa`, compose, `e2e/tests/security`, `angular.json` | 0015 |
| Seção "Questões em aberto" da SPEC listava inconsistências "sem corrigir aqui" | Reescrita: nenhuma questão em aberto; lacunas antigas com a resposta | SPEC | todos |

## Fluxos (mapas) com texto alterado

Só o **texto** de `docs/architecture/flows.py` foi alterado; o arquivo **não foi executado** e os PNG/SVG **não foram tocados**:
- Fluxo 3 · Login e sessão: nota de erro agora "422 INVALID_CREDENTIALS · 429 (5/min por e-mail + IP)" e nota de restauração "Ao recarregar: GET /auth/me (token vale 7 dias)."
- Fluxos 1 e 2: sem mudança de texto (continuam corretos). Quando o kit for melhorado, regenere os três com `python3 docs/architecture/flows.py`.

## Como revisar

1. Leia os ADRs 0001 a 0012 (o 0013, inglês como idioma do projeto, e o 0014, camada de dados e tipagem do front, já foram decididos por você) e mude o status de cada um para `aceita`, `rejeitada` ou `substituída`.
2. Se rejeitar um, siga o item "Para reverter" do ADR e atualize os arquivos listados acima.
3. Regra do projeto: mudança de contrato (campo, código, limite) entra primeiro no `api/openapi.yaml`.
4. Depois de qualquer edição, rode `python3 tools/audit_docs.py` (e `python3 tools/audit_docs.py --totais` se mexer em tickets, horas ou sprints; cole as tabelas no doc 06 seção "Totais").

## Auditoria final

Rodado em 2026-12-17 com `python3 tools/audit_docs.py` (saída literal):

```text
OK     OpenAPI carrega como YAML
OK     OpenAPI: todo $ref resolve
OK     OpenAPI: enum ErrorCode existe e o schema Error o usa
OK     OpenAPI: todo `code` de exemplo está no enum
OK     OpenAPI: exemplos dos 422 de marcação cobrem os 5 códigos
OK     OpenAPI: 429 em todas as rotas e 401 nas autenticadas (C-04)
OK     OpenAPI: documenta expiração de 7 dias (C-03) e limites 5/5/60 (C-04)
OK     Endpoints do doc 05 == OpenAPI (método + path)
OK     SPEC cita a quantidade correta de operações do OpenAPI
OK     Todo `code` (palavra em caixa alta com sublinhado) usado nos arquivos existe no enum ErrorCode
OK     Convenções C-02 a C-06 aplicadas nos docs 01, 04 e 05
OK     README, PRD e SPEC citam CONVENTIONS.md
OK     Todo ID citado (RF/RN/RNF/T/D/ADR/C) existe
OK     Links relativos resolvem
OK     Mermaid: alt/opt/loop/par/subgraph fechados por end
OK     Backlog: todo ticket P0/P1 está em exatamente um sprint (P2 fora)
OK     Backlog: sem dependência de sprint posterior, de prioridade menor ou inexistente
OK     Backlog: sem ciclos de dependência
OK     Backlog: totais por épico, sprint e prioridade batem com o recálculo
OK     Horas no README, PRD e SPEC batem com o backlog
OK     Todo RF e todo RNF tem ticket na tabela de cobertura do doc 06
OK     Toda tabela do doc 05 (users, habits, habit_logs, personal_access_tokens) tem ticket que cria a migration
OK     Sem textos antigos (habits/today, PATCH/PUT, Jest/Karma, 'decisão em aberto' etc.)
OK     PATCH só aparece em archive/unarchive
OK     D-01 decidida para a v1 (T-064 opcional) nos docs 01, PRD e SPEC
OK     README: arquivos do mapa da documentação existem
OK     flows.py tem sintaxe válida (não é executado por esta auditoria)
OK     PNGs de fluxo citados na SPEC existem
OK     ADRs: status, alternativas, consequências e 'Para reverter' presentes
OK     CORRECTIONS.md existe, cita todos os ADRs e tem a seção Auditoria final
OK     docs/diagrams/README.md tem a seção de inconsistências e lacunas

31 OK, 0 FALHA(S) em 31 checagens
```

O que a auditoria **não** verifica (e não foi possível verificar aqui): renderização dos blocos Mermaid (só o fechamento por `end`); `redocly lint` do OpenAPI (a ferramenta não está instalada; foram verificados YAML, `$ref` e enum); o conteúdo visual dos PNG/SVG dos fluxos (não regenerados); links do wireframe HTML.

