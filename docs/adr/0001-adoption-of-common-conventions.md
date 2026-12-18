# ADR-0001 · Adoção das convenções comuns (C-01 a C-14)

- **Status:** aprovada (aplicada em 2026-12-17 por IA)
- **Data:** 2026-12-17
- **Origem:** pedido do dono: alinhar os cinco projetos de treino; ver `../../CONVENTIONS.md`.

## Contexto

Os cinco projetos tinham decisões divergentes ou ausentes para versões, testes, token, limites de taxa, desempenho, logs, CI, HTTPS e IDs. O TrilhaDiária precisava refletir as convenções comuns nos requisitos, no contrato e no backlog.

## Opções consideradas

1. **Adotar as convenções C-01 a C-14 e registrar aqui só o que mudou.** Prós: um padrão único, menos decisões, tudo testável. Contras: o projeto perde a liberdade de divergir.
2. **Manter decisões próprias neste projeto.** Prós: liberdade local. Contras: os cinco projetos voltam a divergir e a documentação precisa ser revista de novo.

## Decisão

Escolhemos a opção 1 **porque** o dono pediu convenções comuns, e o projeto é de treino, onde um padrão único ensina mais do que cinco variações.

## Consequências

- C-01 (versões): sem número de versão nos docs; README e tickets T-002 a T-004 registram as versões e tags fixas (sem `latest`).
- C-02 (testes): Pest no back (doc 05 seção 6, README, SPEC); executor padrão do Angular CLI no front (doc 04 seção 7, T-004); E2E com Playwright P1 (T-063). Saem as menções a Jest/Karma e a "Pest ou PHPUnit".
- C-03 (token): expiração de 7 dias (`expiration` = 10080) no doc 05, no OpenAPI e no T-003; `localStorage` e riscos de XSS no doc 04 (seções 5 e 10), na SPEC seção 7 e em RNF-04; lint contra `innerHTML` e `bypassSecurityTrust*` (T-004); CSP básico no nginx (T-002).
- C-04 (limites de taxa): ver ADR-0002.
- C-05 (desempenho): RNF-03 passa a ser LCP < 2 s no Lighthouse (mobile, 4G simulada, seed); p95 é orçamento de desenvolvimento; PRD e SPEC seção 8 ajustados; medição no T-069.
- C-06 (observabilidade): novo RNF-07, ticket T-068 (logs JSON e eventos `event=`), SPEC seção 10 reescrita, doc 05 seção 9; ver também ADR-0012.
- C-07 (CI): novo ticket T-067 (P1, 3 h, sprint 1); a Definition of Done ganha "CI verde"; doc 05 seção 10.
- C-08 (HTTPS): fora da v1 no doc 01, na SPEC (seções 2, 7 e 11) e no PRD; o diagrama 01 diz "HTTP em dev".
- C-09 (concorrência): última escrita vence, citada na SPEC seção 2, no PRD (não-objetivos) e no doc 05 (`PUT /habits/{habit}`).
- C-10 (busca): não há busca na v1; registrado na SPEC seção 2.
- C-11 (exclusão de conta): fora da v1, no doc 01 e no PRD.
- C-12 (IDs estáveis): T-067 a T-069 usam maior ID + 1; RNF-07 idem; nenhum ID foi renumerado.
- C-13 (dinheiro e datas): não há dinheiro; datas `YYYY-MM-DD` no fuso do usuário e instantes em UTC, citado na SPEC seção 2.
- C-14 (contrato): enum `ErrorCode`; ver ADR-0003.
- Para reverter: altere a convenção em `CONVENTIONS.md` e desfaça, neste projeto, a linha correspondente da lista acima (cada item cita os arquivos). Para reverter só o T-067: apague o ticket, tire "CI verde" da Definition of Done e o doc 05 seção 10 e refaça os totais com `python3 tools/audit_docs.py --totais`.
- Sinal de revisão: uma convenção atrapalhar o aprendizado ou divergir do que o dono quer treinar.

## Como esta decisão foi tomada

Proposta e aplicada por IA a pedido do autor, escolhendo a opção mais simples e coerente com o restante da documentação.
