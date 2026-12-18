# ADR-0007 · Fuso: a data vem do fuso do perfil e o `timezone` é fixo na v1

- **Status:** aprovada (aplicada em 2026-12-17 por IA)
- **Data:** 2026-12-17
- **Origem:** lacunas: diagrama 03 pergunta 3, diagrama 02 pergunta 3 e caso de borda 6 do doc 01 ("ao menos documentar").

## Contexto

A pessoa pode viajar ou ter o dispositivo em outro fuso. O back valida a data no fuso do perfil (RN-07) e não existe tela nem endpoint para alterar o fuso.

## Opções consideradas

1. **O front calcula "hoje" no `timezone` do perfil; o fuso só é definido no cadastro.** Prós: comportamento previsível, sem duplicar nem perder dias. Contras: quem muda de país vê o "hoje" do fuso antigo.
2. **Usar o fuso do dispositivo.** Prós: intuitivo ao viajar. Contras: o back rejeita datas que, para ele, são futuras ou antigas (422).
3. **Criar tela de troca de fuso.** Prós: resolve a viagem. Contras: exige regra nova de histórico; fora do escopo do treino.

## Decisão

Escolhemos a opção 1 **porque** é coerente com RN-07 e com o contrato e registra o comportamento do caso de borda 6.

## Consequências

- RF-05 e doc 01 caso 6, doc 04 seção 8, SPEC seção 6.
- Para reverter: remova a frase do RF-05 e do caso 6 e decida a origem da data (dispositivo) no doc 04 seção 8.
- Sinal de revisão: surgir pedido real de troca de fuso.

## Como esta decisão foi tomada

Proposta e aplicada por IA a pedido do autor, escolhendo a opção mais simples e coerente com o restante da documentação.
