# ADR-0009 · Plano de sprints: T-063 no sprint 5, T-016 no sprint 4, sprint 6 e tickets T-067 a T-069

- **Status:** aprovada (aplicada em 2026-12-17 por IA)
- **Data:** 2026-12-17
- **Origem:** inconsistência 4: o roteiro somava 174 h e o texto dizia ~180 h (o T-063, P1, 5 h, ficava fora); convenções C-06 e C-07.

## Contexto

O backlog tinha 202 h (179 h P0/P1), o roteiro por sprints somava 174 h e o texto dizia "~180 h". O sprint 2 tinha 45 h.

## Opções consideradas

1. **T-063 no sprint 5; T-016 do sprint 2 para o 4; sprint 6 com T-068 e T-069; T-067 (CI) no sprint 1.** Prós: todos os P0/P1 cobertos; sprints entre 30 e 40 h, exceto o último (8 h). Contras: T-016 chega mais tarde (primeiro uso no sprint 5).
2. **Só acrescentar o T-063 e deixar o sprint 2 com 45 h.** Prós: menos mudança. Contras: sprint 2 acima da faixa.

## Decisão

Escolhemos a opção 1 **porque** o roteiro passa a cobrir 100% dos P0/P1 (190 h), com totais recalculados por script.

## Consequências

- Totais atuais: 44 tickets e 213 h; P0 37 tickets e 174 h; P1 4 tickets e 16 h; P2 3 tickets e 23 h; P0+P1 190 h; sprints 36, 39, 30, 40, 37 e 8 h. Doc 06 (roteiro e seção Totais), PRD seção 12 e README.
- Tickets novos (maior ID + 1, C-12): T-067 CI (P1, 3 h), T-068 logs e eventos (P1, 4 h), T-069 seed e medição (P1, 4 h). Com o T-063 são 4 tickets P1.
- Para reverter: apague T-067 a T-069, devolva o T-016 ao sprint 2, apague o sprint 6 e rode `python3 tools/audit_docs.py --totais` para refazer as tabelas.
- Sinal de revisão: estouro de horas reais no sprint 4 (40 h).

## Como esta decisão foi tomada

Proposta e aplicada por IA a pedido do autor, escolhendo a opção mais simples e coerente com o restante da documentação.
