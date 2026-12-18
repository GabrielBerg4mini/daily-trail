# ADR-0010 · D-01 decidida para a v1: reavaliar o passado; T-064 é bônus opcional

- **Status:** aprovada (aplicada em 2026-12-17 por IA)
- **Data:** 2026-12-17
- **Origem:** item 7 do pedido: deixar explícito que não há pendência sobre a frequência que muda.

## Contexto

Ao mudar a frequência, o que acontece com o histórico? O doc 01 chamava D-01 de "decisão em aberto/bônus".

## Opções consideradas

1. **Decidir que a v1 reavalia o histórico com a nova frequência (RN-08) e manter o versionamento como bônus opcional (T-064, P2).** Prós: simples; sem tabela extra; sem pendência. Contras: a taxa e a sequência passadas mudam depois de editar a frequência.
2. **Versionar a frequência já na v1 (`habit_schedules`).** Prós: preserva o passado. Contras: 10 h a mais e mais regras no streak e nos testes.

## Decisão

Escolhemos a opção 1 **porque** o projeto é de treino e o bônus existe para quem quiser praticar.

## Consequências

- doc 01 (RN-08 e D-01), PRD seções 5, 9 e 11, SPEC seções 12 e 14, diagrama 04 (pergunta 5), backlog (T-064).
- Para reverter: promova o T-064 a P1, ponha-o no sprint adequado e reescreva RN-08 e os casos de borda.
- Sinal de revisão: reclamação de estatística que muda depois de editar a frequência.

## Como esta decisão foi tomada

Proposta e aplicada por IA a pedido do autor, escolhendo a opção mais simples e coerente com o restante da documentação.
