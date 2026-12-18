# 02 · Modelo de dados

Mostra tabelas, chaves e relações. Importa porque decisões como o índice único em `habit_logs` garantem a regra RN-01 mesmo se o código falhar.

```mermaid
erDiagram
    USERS ||--o{ HABITS : "possui"
    HABITS ||--o{ HABIT_LOGS : "registra"
    USERS ||--o{ PERSONAL_ACCESS_TOKENS : "autentica com"

    USERS {
        bigint id PK
        varchar name
        varchar email UK
        varchar password
        varchar timezone "padrão America/Sao_Paulo"
        timestamp created_at
        timestamp updated_at
    }

    HABITS {
        bigint id PK
        bigint user_id FK
        varchar name "2 a 60 caracteres"
        enum color "coral, mostarda, oliva, turquesa, azul, lilas"
        varchar icon "12 chaves fixas"
        json weekdays "ISO 1..7, 1 = segunda"
        timestamp archived_at "nulo = ativo"
        timestamp created_at
        timestamp updated_at
    }

    HABIT_LOGS {
        bigint id PK
        bigint habit_id FK
        date date "UK com habit_id"
        timestamp created_at
    }

    PERSONAL_ACCESS_TOKENS {
        bigint id PK
        bigint tokenable_id FK
        varchar token UK
        timestamp expires_at
    }
```

Restrições que o diagrama não mostra bem:
- `habit_logs`: **único** `(habit_id, date)`.
- `habits`: índice `(user_id, archived_at)`.
- `ON DELETE CASCADE` de `users → habits` e de `habits → habit_logs`.

## Perguntas para você validar
1. `weekdays` em JSON ou em tabela separada (`habit_weekdays`)? O que cada opção facilita ou dificulta em consultas e em índices? Vale um ADR.
   *Decisão registrada:* JSON, porque a consulta é sempre por hábito e o dia esperado é checado em memória (ADR-0006).
2. Para resolver D-01 (frequência mudando ao longo do tempo), como o modelo mudaria? Rascunhe a tabela `habit_schedules` (com vigência) aqui.
   *Decisão registrada:* D-01 está decidida para a v1 (reavalia o passado, RN-08); `habit_schedules` é o bônus opcional T-064 (ADR-0010).
3. `date` é do tipo `DATE` sem fuso. O que acontece quando a pessoa viaja e muda o `timezone`? (casos de borda, doc 01, seção 5)
   *Decisão registrada:* sem troca de fuso na v1; as datas gravadas nunca mudam (ADR-0007).
4. Excluir um hábito apaga os logs (cascata). Isso é desejável ou o certo seria só arquivar? Quem decide?
   *Decisão registrada:* excluir apaga os logs de propósito (RF-09), com diálogo de confirmação; arquivar é o caminho padrão (ADR-0011).
5. Falta algo para estatísticas rápidas (ex.: contagem materializada)? Ou a consulta em `habit_logs` basta no volume esperado?
   *Decisão registrada:* sem materialização na v1; o T-069 mede o p95 com 365 dias de histórico e, se estourar, reavalia (ADR-0006).
