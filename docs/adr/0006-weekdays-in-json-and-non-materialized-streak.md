# ADR-0006 · `weekdays` em JSON e streak calculado sem materialização

- **Status:** aprovada (aplicada em 2026-12-17 por IA)
- **Data:** 2026-12-17
- **Origem:** decisões em aberto nas perguntas 1 e 5 do diagrama 02.

## Contexto

`weekdays` está como JSON no doc 05; o streak lê o histórico do hábito a cada `/today`. Era preciso registrar se isso era decisão ou acaso.

## Opções consideradas

1. **Manter JSON e calcular o streak em memória a partir dos logs.** Prós: simples; a consulta é sempre por hábito; `ScheduleChecker` checa em memória. Contras: não dá para filtrar por dia da semana no SQL; o custo cresce com o histórico.
2. **Tabela `habit_weekdays` e contagem materializada.** Prós: consultas por dia no SQL; leitura rápida. Contras: mais tabelas, mais escrita, mais risco de divergência.

## Decisão

Escolhemos a opção 1 **porque** o volume é pequeno e o T-069 mede o p95 com 365 dias de histórico; só se estourar o orçamento (300 ms) se materializa.

## Consequências

- SPEC seções 4, 8 e 13; o doc 05 já usava JSON.
- Para reverter: crie a migration `habit_weekdays` e ajuste `ScheduleChecker`, T-030 e o diagrama 02.
- Sinal de revisão: p95 de `GET /today` acima do orçamento no T-069.

## Como esta decisão foi tomada

Proposta e aplicada por IA a pedido do autor, escolhendo a opção mais simples e coerente com o restante da documentação.
