# ADR-0003 · Enum `ErrorCode` e exemplos dos 422 de marcação

- **Status:** aprovada (aplicada em 2026-12-17 por IA)
- **Data:** 2026-12-17
- **Origem:** inconsistência 3 e convenção C-14: o schema `Error` tinha `code` como string livre e só exemplificava `DATE_OUT_OF_RANGE`.

## Contexto

O OpenAPI listava cinco códigos 422 de marcação em texto, mas só um exemplo; o front decide pelo `code`, então precisa de um conjunto fechado. Também faltavam 401 e 429 em várias rotas e a ordem de validação estava só no doc 05.

## Opções consideradas

1. **Criar o enum `ErrorCode` (10 códigos), usá-lo no schema `Error` e acrescentar um exemplo por código de marcação numa resposta compartilhada `MarkingRuleError`.** Prós: contrato verificável por ferramenta; tipos TS fechados. Contras: um código novo exige alterar o enum.
2. **Manter `code` como string livre com descrição.** Prós: menos manutenção. Contras: o front pode tratar um código inexistente; contraria C-14.

## Decisão

Escolhemos a opção 1 **porque** é o que C-14 pede e dá tipos fechados ao front (T-006). A ordem de validação (posse, formato, futuro, janela, arquivado, esperado) foi escrita na descrição do `PUT` e no doc 05 para ser a mesma em todos os lugares.

## Consequências

- Enum: UNAUTHENTICATED, NOT_FOUND, VALIDATION_ERROR, INVALID_CREDENTIALS, TOO_MANY_REQUESTS, INVALID_DATE, DATE_IN_FUTURE, DATE_OUT_OF_RANGE, HABIT_ARCHIVED, DAY_NOT_EXPECTED.
- `GET /week` com `start` fora da regra (não é segunda-feira ou é semana futura) e `GET /today` com `date` inválida respondem 422 `VALIDATION_ERROR` (escolha desta revisão: o OpenAPI antigo só dizia "não pode ser posterior").
- Arquivos: `api/openapi.yaml`, doc 05 seções 3 e 4, SPEC seção 5, `tools/audit_docs.py` (verifica que todo código citado existe).
- Para reverter: volte `code` para `type: string`, apague `ErrorCode` e `MarkingRuleError` e restaure o 422 com um só exemplo; a regra de `start` ser segunda-feira pode sair do `GET /week` e do doc 05.
- Sinal de revisão: um código novo for necessário; acrescente ao enum antes de usar em texto.

## Como esta decisão foi tomada

Proposta e aplicada por IA a pedido do autor, escolhendo a opção mais simples e coerente com o restante da documentação.
