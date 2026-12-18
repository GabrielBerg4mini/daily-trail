# ADR-0002 · Limites de taxa: login 5/min, cadastro 5/min e demais rotas 60/min

- **Status:** aprovada (aplicada em 2026-12-17 por IA)
- **Data:** 2026-12-17
- **Origem:** inconsistência 2: doc 05 seção 7 pedia limite no cadastro, RNF-04 só citava o login e o OpenAPI não mostrava 429 nas outras rotas.

## Contexto

O doc 05 listava rate limit no login e no cadastro, o RNF-04 apenas no login e o OpenAPI só tinha 429 no login e no cadastro. A convenção C-04 define login 5/min (e-mail + IP), cadastro 5/min (IP) e 60/min para as demais rotas autenticadas.

## Opções consideradas

1. **Aplicar C-04 completo (5/5/60) em RNF-04, doc 05, OpenAPI, aceites e tickets.** Prós: um padrão testável e contrato completo (429 em todas as rotas). Contras: 60/min pode incomodar em rajadas (improvável).
2. **Limite só no login.** Prós: menos código. Contras: cadastro aberto a abuso; contradiz o doc 05.

## Decisão

Escolhemos a opção 1 **porque** segue a convenção C-04 e fecha a divergência entre os documentos. 60/min por usuário é folgado para o uso real (alguns toques por minuto).

## Consequências

- RNF-04 e critérios de aceite (doc 01) com os três limites e o cenário de 6 cadastros; doc 05 seção 3 ganhou a coluna "Limite"; OpenAPI com 429 e `Retry-After` em todas as operações e 401 nas autenticadas; T-003 (limiter `api`) e T-021 (`login` e `register`); wireframe do login usa o `Retry-After`; fluxo 3 e diagrama 03 atualizados.
- Para reverter (só login): tire `register` e `api` do doc 05 seção 3, do RNF-04, do T-003 e do T-021; remova as respostas 429 (exceto login) do OpenAPI; ajuste a coluna "Limite" e os aceites do doc 01 seção 7.
- Sinal de revisão: o front passar a disparar rajadas legítimas (marcação em lote); reavalie o 60/min.

## Como esta decisão foi tomada

Proposta e aplicada por IA a pedido do autor, escolhendo a opção mais simples e coerente com o restante da documentação.
