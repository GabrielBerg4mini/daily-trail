# 03 · Diagramas de sequência

Mostram quem chama quem, em que ordem e onde cada coisa pode falhar. Importam porque a maioria dos bugs de integração mora nos "e se der errado?".

## 1. Login e restauração de sessão

```mermaid
sequenceDiagram
    actor U as Usuária
    participant FE as Angular (NgRx auth)
    participant API as Laravel API
    participant DB as MySQL

    U->>FE: preenche e-mail e senha
    FE->>API: POST /auth/login
    API->>DB: busca usuário por e-mail
    alt credenciais válidas
        API-->>FE: 200 { token, data: user }
        FE->>FE: guarda token e user (action loginSuccess)
        FE-->>U: redireciona para a rota pretendida (ou /hoje)
    else credenciais inválidas
        API-->>FE: 422 INVALID_CREDENTIALS
        FE-->>U: mensagem genérica
    else mais de 5 tentativas por minuto (e-mail + IP)
        API-->>FE: 429 TOO_MANY_REQUESTS com Retry-After
        FE-->>U: botão desabilitado com espera
    end

    Note over U,FE: Ao recarregar a página
    FE->>API: GET /auth/me (com Bearer)
    alt token válido
        API-->>FE: 200 user
    else token expirado ou revogado
        API-->>FE: 401 UNAUTHENTICATED
        FE-->>U: limpa sessão e vai para /entrar
    end
```

## 2. Marcar hábito (atualização otimista)

```mermaid
sequenceDiagram
    actor U as Usuária
    participant UI as Componente Hoje
    participant ST as Store NgRx
    participant EF as Effect
    participant API as Laravel API
    participant DB as MySQL

    U->>UI: toca no card do hábito
    UI->>ST: dispatch toggleRequested(habitId, date, done=true)
    ST->>ST: reducer aplica o estado otimista
    ST-->>UI: selector devolve done=true (UI muda na hora)
    ST->>EF: action chega ao effect
    EF->>API: PUT /habits/{id}/logs/{date}
    API->>API: Policy, janela de 7 dias, hábito ativo, dia esperado
    alt regra violada
        API-->>EF: 422 (INVALID_DATE, DATE_IN_FUTURE, DATE_OUT_OF_RANGE, HABIT_ARCHIVED, DAY_NOT_EXPECTED)
        EF->>ST: toggleReverted
        ST-->>UI: volta ao estado anterior
        UI-->>U: toast "Não foi possível salvar"
    else ok
        API->>DB: firstOrCreate (habit_id, date)
        DB-->>API: registro
        API-->>EF: 200 { done, current_streak }
        EF->>ST: toggleConfirmed (atualiza streak)
    else sessão expirada (401)
        API-->>EF: 401 UNAUTHENTICATED
        EF->>ST: toggleReverted
        UI-->>U: toast e redireciona para /entrar
    else falha de rede
        EF->>ST: toggleReverted
        UI-->>U: toast de erro com tentar de novo
    end
```

## 3. Carregar a tela Hoje

```mermaid
sequenceDiagram
    participant UI as Página Hoje
    participant ST as Store
    participant API as Laravel API
    participant DB as MySQL

    UI->>ST: dispatch loadToday(date local)
    ST->>API: GET /today?date=YYYY-MM-DD
    API->>DB: query 1 - hábitos ativos do usuário
    API->>DB: query 2 - logs do período necessário para o streak
    API->>API: filtra hábitos esperados e calcula streaks em memória
    API-->>ST: 200 { date, progress, items }
    ST-->>UI: selectTodayHabits e selectTodayProgress
```

## Perguntas para você validar
1. Duas abas abertas marcam o mesmo hábito ao mesmo tempo. O que garante que não haja duplicata? Onde, exatamente (código ou banco)? (RN-01)
2. Se a resposta do PUT chegar **depois** de o usuário ter desmarcado o card, qual estado ganha? Que operador RxJS (`concatMap`, `switchMap`, `exhaustMap`) resolve melhor, e por quê?
   *Decisão registrada:* `groupBy(habitId + date)` com `concatMap` em cada grupo: ordem preservada por célula e a última intenção vence (ADR-0005).
3. O que o front envia como `date`: a data do dispositivo ou do `timezone` do perfil? E se forem diferentes?
   *Decisão registrada:* vale o `timezone` do perfil, não o do dispositivo (ADR-0007).
4. Em `GET /today`, por que 2 queries e não 1 por hábito? Como você provaria que não há N+1? (doc 05, seção 8)
5. Após `toggleConfirmed`, o streak vem da resposta do PUT ou o front recarrega `/today`? Que decisão você tomou e qual o custo? (doc 04, seção 5)
   *Decisão registrada:* vem da resposta do PUT/DELETE; custo: se o servidor divergir do estado otimista, vale o servidor (ADR-0004).
