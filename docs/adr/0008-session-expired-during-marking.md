# ADR-0008 · Sessão expirada no meio da marcação otimista

- **Status:** aprovado (aplicada em 2026-12-17 por IA)
- **Data:** 2026-12-17
- **Origem:** lacuna: diagrama 05 pergunta 3 e diagrama 03.

## Contexto

Com token de 7 dias, o 401 pode chegar em qualquer chamada, inclusive numa marcação otimista.

## Opções consideradas

1. **Reverter, mostrar o toast e levar a `/entrar` (o interceptor limpa a sessão).** Prós: previsível e simples; nada é salvo sem sessão. Contras: a pessoa precisa marcar de novo depois do login.
2. **Guardar a ação e repetir após novo login.** Prós: menos atrito. Contras: exige fila de sincronização, fora do escopo (offline).

## Decisão

Escolhemos a opção 1 **porque** não há fila de sincronização na v1.

## Consequências

- doc 01 (critérios de aceite), doc 04 seção 5, T-044 e T-022, diagrama 03 (novo ramo 401), wireframes (estados globais).
- Para reverter: remova o ramo do diagrama 03 e os aceites correspondentes.
- Sinal de revisão: reclamação de marcação perdida ao expirar a sessão.

## Como esta decisão foi tomada

Proposta e aplicada por IA a pedido do autor, escolhendo a opção mais simples e coerente com o restante da documentação.
