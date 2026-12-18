# ADR-0012 · M4 (reversão otimista) medida no servidor, a partir dos logs

- **Status:** aprovada (aplicada em 2026-12-17 por IA)
- **Data:** 2026-12-17
- **Origem:** lacuna: o PRD dizia que os eventos `toggle_requested` e `toggle_reverted` estavam "a registrar" (endpoint de telemetria ou só em E2E).

## Contexto

M4 precisa de uma fonte. A convenção C-06 diz que eventos são linhas de log e que não há agregador na v1.

## Opções consideradas

1. **Medir no servidor: respostas não 2xx de `PUT`/`DELETE` de marcação ÷ total dessas requisições, usando os logs JSON (T-068, T-069).** Prós: sem endpoint novo e sem mudança no contrato. Contras: falhas de rede não chegam ao servidor e ficam fora da métrica.
2. **Endpoint de telemetria do front (`POST /events`).** Prós: mede também falhas de rede. Contras: novo endpoint, autenticação e limite de taxa; mais código só para uma métrica.

## Decisão

Escolhemos a opção 1 **porque** é mais simples; a reversão por rede é coberta por teste de effect (T-044) e E2E (T-063).

## Consequências

- PRD seção 8 (M4 e guardrails), SPEC seção 10, T-068 e T-069.
- Para reverter: acrescente `POST /events` ao OpenAPI, crie o ticket e volte a definição de M4 para `toggleReverted ÷ toggleRequested`.
- Sinal de revisão: suspeita de reversões por rede que a métrica não vê.

## Como esta decisão foi tomada

Proposta e aplicada por IA a pedido do autor, escolhendo a opção mais simples e coerente com o restante da documentação.
