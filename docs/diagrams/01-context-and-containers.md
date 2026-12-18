# 01 · Contexto e containers

Mostra as peças do sistema e como se comunicam. Importa porque define fronteiras: o que é responsabilidade do front, da API e do banco, e onde a regra de negócio mora (no back).

## Contexto (nível 1)

```mermaid
flowchart LR
    U["Usuária<br/>(navegador, mobile first)"]
    S["TrilhaDiária<br/>(sistema)"]
    U -->|"usa para criar hábitos e marcar o dia"| S
```

## Containers (nível 2)

```mermaid
flowchart LR
    U["Usuária"]

    subgraph Docker["Docker Compose (desenvolvimento)"]
        FE["Front Angular<br/>:4200<br/>Signals, NgRx, Tailwind + SCSS"]
        WEB["nginx<br/>:8000"]
        APP["PHP-FPM + Laravel<br/>API REST + Sanctum"]
        DB[("MySQL 8<br/>:3307 no host")]
    end

    U -->|"HTTP em dev (HTTPS fora da v1)"| FE
    FE -->|"JSON + Bearer token"| WEB
    WEB -->|"FastCGI :9000"| APP
    APP -->|"SQL (PDO)"| DB
```

## Onde mora cada responsabilidade

| Responsabilidade                        | Front          | API                       | Banco                                         |
| --------------------------------------- | -------------- | ------------------------- | --------------------------------------------- |
| Validação de formulário (UX)         | sim            | —                        | —                                            |
| Validação de regra (fonte da verdade) | —             | **sim**             | restrições (único, FK)                     |
| Cálculo de sequência (streak)         | só exibe      | **calcula**         | —                                            |
| "Hoje" no fuso do usuário              | envia `date` | valida e usa `timezone` | guarda `DATE`                               |
| Unicidade de marcação                 | —             | `firstOrCreate`         | **índice único** `(habit_id, date)` |

## Perguntas para você validar

1. Por que o front não deve calcular o streak, mesmo sendo fácil? O que acontece se front e back calcularem diferente? (RN-01..08, doc 01)
2. O token Bearer fica em `localStorage` ou em memória + cookie? Qual o risco de cada um e o que você escolheria? (doc 04, seção 5)
   *Decisão registrada:* `localStorage`, token de 7 dias, risco de XSS mitigado por lint, CSP e expiração (C-03, ADR-0001). Confirme ou troque.
3. Se o MySQL cair, o que o usuário vê? Onde essa mensagem é produzida (interceptor, componente)?
4. Faz sentido o front ter container próprio no Docker em dev ou rodar `ng serve` na máquina? O que você ganha/perde?
5. CORS: qual origem exata a API precisa permitir em dev e em produção?
   *Decisão registrada:* em dev, `http://localhost:4200`; produção está fora da v1 (C-08), então a origem de produção será definida quando houver implantação.
