# ADR-0004 · Streak após marcar vem da resposta do PUT/DELETE (e correção de rota e verbo no doc 04)

- **Status:** aprovada (aplicada em 2026-12-17 por IA)
- **Data:** 2026-12-17
- **Origem:** inconsistência 1: o doc 04 seção 5 citava a rota antiga de hoje e a resposta do verbo errado; o contrato tem `GET /today` e `PUT .../logs/{date}`. Também era decisão em aberto (diagrama 03, pergunta 5).

## Contexto

Depois de marcar, a UI precisa mostrar a sequência atualizada. O OpenAPI já devolve `done` e `current_streak` no `PUT` e no `DELETE`. O doc 04 deixava em aberto entre confiar nessa resposta ou recarregar a tela Hoje, e citava a rota e o verbo errados.

## Opções consideradas

1. **Usar a resposta do `PUT`/`DELETE` e não recarregar `/today`.** Prós: uma chamada a menos, a UI continua fluida; a sequência vem do back (fonte da verdade). Contras: outros hábitos não são recarregados (não precisam: só o marcado muda).
2. **Recarregar `GET /today` depois de cada marcação.** Prós: sempre consistente com o servidor. Contras: duas chamadas por toque e latência extra na tela mais usada.

## Decisão

Escolhemos a opção 1 **porque** a resposta já traz o necessário e mantém a marcação rápida. Os nomes no doc 04 foram corrigidos para `GET /today` e `PUT`.

## Consequências

- doc 04 seção 5 (decisões) e T-044 (aceite). Nenhum outro arquivo citava a rota antiga (busca feita em docs, diagramas, PRD, SPEC e `flows.py`; a SPEC só a mencionava na lista de inconsistências, agora removida).
- Para reverter: no doc 04 seção 5 troque a decisão por "recarregar `GET /today`" e no T-044 remova "streak vem da resposta"; o contrato não muda.
- Sinal de revisão: a resposta divergir da tela com frequência (bugs de sequência); recarregue `/today`.

## Como esta decisão foi tomada

Proposta e aplicada por IA a pedido do autor, escolhendo a opção mais simples e coerente com o restante da documentação.
