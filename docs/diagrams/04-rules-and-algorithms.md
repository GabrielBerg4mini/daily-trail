# 04 · Regras e algoritmos

Mostra a lógica que mais importa e mais dá bug: validar uma marcação e calcular a sequência (streak). Importa porque essa lógica deve viver em classes puras e testáveis (`ScheduleChecker`, `StreakCalculator`).

## 1. Validação ao marcar/desmarcar uma data

```mermaid
flowchart TD
    A["Recebe habitId e date"] --> B{"Hábito existe e é do usuário?"}
    B -- não --> E404["404 NOT_FOUND"]
    B -- sim --> C{"Formato de date válido?"}
    C -- não --> E1["422 INVALID_DATE"]
    C -- sim --> D{"date maior que hoje<br/>no fuso do usuário?"}
    D -- sim --> E2["422 DATE_IN_FUTURE"]
    D -- não --> F{"date menor que hoje - 7 dias?"}
    F -- sim --> E3["422 DATE_OUT_OF_RANGE"]
    F -- não --> G{"Hábito arquivado?"}
    G -- sim --> E4["422 HABIT_ARCHIVED"]
    G -- não --> H{"Dia da semana de date<br/>está em weekdays?"}
    H -- não --> E5["422 DAY_NOT_EXPECTED"]
    H -- sim --> OK["PUT: firstOrCreate<br/>DELETE: apaga se existir<br/>200 com done e current_streak"]
```

## 2. Sequência atual (streak)

Considera apenas os dias **esperados** pela frequência.

```mermaid
flowchart TD
    S["Início: d = hoje"] --> T{"d é dia esperado?"}
    T -- não --> V["d = d - 1"] --> T
    T -- sim --> U{"d == hoje<br/>e não marcado?"}
    U -- sim --> W["não quebra: pula hoje<br/>d = d - 1"] --> T
    U -- não --> X{"d marcado?"}
    X -- sim --> Y["contador + 1<br/>d = d - 1"] --> T
    X -- não --> Z["fim: devolve contador"]
```

Observações:
- O laço também termina ao passar da data de criação do hábito (omitido para simplificar o desenho).
- Para a **maior sequência**, percorra todo o histórico esperado e guarde o máximo de dias esperados consecutivos marcados.

## 3. Exemplo: hábito seg/qua/sex, hoje é quinta

| Dia | Esperado | Marcado | Efeito |
|---|---|---|---|
| Sex (anterior) | sim | sim | conta 1 |
| Qui (hoje) | não | — | ignorado |
| Qua | sim | sim | conta 2 |
| Ter | não | — | ignorado |
| Seg | sim | sim | conta 3 |
| Sex anterior | sim | não | **para** |

Sequência atual = 3.

## Perguntas para você validar
1. No fluxo 2, "hoje esperado e não marcado" não quebra a sequência. Por quê? O que mudaria para o usuário se quebrasse? (doc 01, seção 5)
2. Escreva em papel 3 casos de teste extras que o diagrama não mostra (virada de ano, hábito criado hoje, só fins de semana) e preveja a resposta antes de rodar.
3. A ordem das validações no fluxo 1 importa para o usuário? Por que `INVALID_DATE` vem antes de `DATE_IN_FUTURE`?
4. Por que o 404 vem antes de qualquer 422? Que informação você vazaria se fosse o contrário? (RN-06)
5. Se a frequência do hábito mudar (D-01), qual parte deste algoritmo deixa de ser verdade? Como você evitaria reescrever o passado?
   *Decisão registrada:* D-01 está decidida para a v1: o algoritmo reavalia o passado com a frequência atual (ADR-0010); o bônus T-064 versiona a frequência.
