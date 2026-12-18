# ADR-0011 · Escopo fechado da v1: sem recuperação de senha, paginação, exclusão de conta e troca de fuso

- **Status:** aprovado (aplicada em 2026-12-17 por IA)
- **Data:** 2026-12-17
- **Origem:** lacunas "sugestão, validar" no PRD e na SPEC; C-11.

## Contexto

O PRD e a SPEC listavam como sugestão a ausência de recuperação de senha e verificação de e-mail, e deixavam em aberto a paginação de `/habits` e a retenção de eventos.

## Opções consideradas

1. **Fechar como fora da v1: recuperação de senha, verificação de e-mail, login social, exclusão de conta (C-11), paginação de `/habits` e troca de fuso. Retenção dos logs em 14 dias (C-06).** Prós: escopo claro e testável; sem decisões de LGPD agora. Contras: o app não serve a uso real sem esses itens.
2. **Incluir alguns na v1.** Prós: mais completo. Contras: mais tickets e horas.

## Decisão

Escolhemos a opção 1 **porque** é coerente com o objetivo de treino.

## Consequências

- doc 01 (seção 1), PRD seção 5, SPEC seções 2 e 14. Excluir hábito continua apagando os logs (RF-09, confirmação no T-035).
- Para reverter: crie tickets e RF para o item desejado.
- Sinal de revisão: houver usuários reais.

## Como esta decisão foi tomada

Proposta e aplicada por IA a pedido do autor, escolhendo a opção mais simples e coerente com o restante da documentação.
