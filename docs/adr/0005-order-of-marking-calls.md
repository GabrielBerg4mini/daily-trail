# ADR-0005 · Ordem das chamadas de marcação: groupBy por hábito e data com concatMap

- **Status:** aprovado (aplicada em 2026-12-17 por IA)
- **Data:** 2026-12-17
- **Origem:** decisão em aberto: doc 04 seção 5 e diagrama 03, pergunta 2 (`concatMap` x `switchMap` x `exhaustMap`).

## Contexto

A pessoa pode tocar duas vezes no mesmo card (marcar e desmarcar). Se a resposta do primeiro PUT chegar depois do segundo toque, o estado final pode ficar errado.

## Opções consideradas

1. **`groupBy(habitId + date)` e `concatMap` em cada grupo.** Prós: as chamadas da mesma célula saem em ordem; células diferentes seguem em paralelo; a última intenção fica no servidor. Contras: um pouco mais de código no effect.
2. **`switchMap` global.** Prós: simples. Contras: cancela a chamada de outro hábito.
3. **`exhaustMap`.** Prós: evita duplo envio. Contras: ignora o segundo toque e a UI otimista diverge do servidor.

## Decisão

Escolhemos a opção 1 **porque** preserva a ordem por célula sem bloquear as demais.

## Consequências

- doc 04 seção 5, T-044 (aceite), diagrama 03 (pergunta 2) e tabela de decisões da SPEC. O teste de effect do T-044 deve cobrir toque duplo na mesma célula.
- Para reverter: troque o texto do doc 04 e do T-044 pelo operador escolhido.
- Sinal de revisão: aparecer estado errado em toque rápido.

## Como esta decisão foi tomada

Proposta e aplicada por IA a pedido do autor, escolhendo a opção mais simples e coerente com o restante da documentação.
