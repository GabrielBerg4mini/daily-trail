# PRD · TrilhaDiária

- **Status:** rascunho
- **Autor:** Gabriel · **Data:** 2026-12-17 · **Versão:** 0.2 (documentação corrigida por IA em 2026-12-17, aguardando revisão do autor; ver [CORRECTIONS.md](CORRECTIONS.md))
- **Convenções comuns:** [CONVENTIONS.md](../CONVENTIONS.md) (C-01 a C-14); decisões do projeto em [adr/](adr/)
- **Documentos relacionados:** SPEC ([SPEC.md](SPEC.md)), requisitos detalhados ([01-specification.md](01-specification.md)), wireframes ([03-wireframes.html](03-wireframes.html)), backlog ([06-backlog.md](06-backlog.md))

> O PRD responde **o que** construir e **por quê**. O **como** fica na SPEC.
> Regra: este documento resume e aponta. Requisitos (RF, RN, RNF) e critérios de aceite vivem só no doc 01.

## 1. Resumo
TrilhaDiária é um app web, mobile first, para criar hábitos e marcar a conclusão de cada dia. Mostra o progresso do dia, a visão da semana e estatísticas de constância (sequências e taxa de conclusão). O público é a pessoa comum que quer manter pequenas rotinas. O resultado esperado é que a pessoa volte todos os dias e consiga ver que está sendo constante. Este é também um **projeto de treino**: o objetivo do dono é praticar o papel de engenheiro (Angular + Laravel, documentação, medição), com IA sob supervisão (ver README).

## 2. Problema e contexto
- **Dor (hipótese):** quem tenta criar rotina perde o fio por falta de um lembrete visual simples e de um retorno claro de progresso. Hábitos "de dias específicos" (ex.: seg/qua/sex) complicam o controle em papel ou notas.
- **Alternativas atuais (hipótese):** papel, planilhas, notas no celular e apps de hábitos genéricos.
- **Diferencial pretendido:** marcação em um toque, sequência que respeita os dias esperados do hábito e tolera o dia corrente ainda aberto (ver "Cálculo de sequência" no doc 01).
- **Por que agora:** é o primeiro projeto da trilha de treino; o escopo é pequeno, mas exercita autenticação, CRUD, regras de data/fuso e atualização otimista.
- **Evidências:** nenhuma. Não houve entrevistas nem dados de usuários; tudo acima é **hipótese**.

## 3. Público e personas
| Persona | Contexto | Necessidade principal | Frustração atual |
|---|---|---|---|
| Marina (usuária, doc 01 seção 2) | Abre o app de manhã no celular e confere ao longo do dia | Marcar o que fez em segundos e ver a sequência | Perder a conta de dias e desanimar quando "quebra" a sequência |
| Dono do projeto (aprendiz) | Dev front-end praticando o ciclo completo de engenharia | Um escopo claro, rastreável e medível para aprender | Projetos sem documento nem métrica não ensinam a decidir |

## 4. Objetivos
1. **Constância:** a usuária marca hábitos em vários dias da semana (métrica principal, seção 8).
2. **Ativação rápida:** quem se cadastra cria um hábito e marca o primeiro dia logo na primeira sessão (M1).
3. **Confiança nos números:** sequência e taxa de conclusão corretas, inclusive nos casos de borda (M5, SPEC seção 6).
4. **Marcação sem atrito:** a UI responde na hora e a reversão por erro é rara (M4).
5. **Aprendizado (objetivo do dono):** entregar o escopo P0/P1 com documentação coerente e as métricas definidas, medidas ao menos por seed/script.

## 5. Não-objetivos
Declarados fora de escopo no doc 01 (seção 1) e no backlog:
- Notificações push, compartilhamento social, app nativo.
- Hábitos com metas numéricas (ex.: "2 litros").
- Fila de sincronização offline (v1 mostra só uma mensagem simples; doc 01 seção 6).

Decididos na revisão documental (ADR-0010 e ADR-0011; o autor pode reverter):
- Preservar o histórico quando a frequência muda: **D-01 decidida para a v1**, que reavalia o passado (RN-08); versionar é o ticket T-064 (P2, bônus opcional, sem pendência aberta).
- Recuperação de senha, verificação de e-mail, login social, exclusão de conta (C-11), paginação da lista de hábitos e troca de fuso depois do cadastro: fora da v1.
- HTTPS, domínio e hospedagem: fora da v1 (C-08).
- Marcação além de 7 dias atrás (RN-03) e em datas futuras (RN-02): decisão de regra, não limitação técnica.
- Dados reais de usuários: o projeto roda em ambiente local/Docker (doc 05 seção 5).
- Edição simultânea: a última escrita vence (C-09).

## 6. Jornadas principais
Detalhes e diagramas em [05-fluxos-de-usuário](diagrams/05-user-flows.md); critérios de aceite no doc 01 seção 7.
1. **Primeiro uso:** cadastrar, criar o primeiro hábito, marcar hoje.
2. **Uso diário:** abrir Hoje, marcar, ver "X de Y" e o anel de progresso (RF-14).
3. **Esqueci ontem:** marcar retroativamente pela Semana, dentro de 7 dias (RN-03).
4. **Revisar constância:** Semana e Estatísticas (RF-15, RF-17).
5. **Cansei do hábito:** arquivar mantendo histórico, ou excluir com confirmação (RF-08, RF-09).

## 7. Requisitos por prioridade
Fonte: doc 01 seções 3 a 5 e prioridades P0/P1/P2 do [backlog](06-backlog.md).
| Prioridade | Requisitos (IDs) | Observação |
|---|---|---|
| Essencial (v1) | RF-01 a RF-04, RF-06 a RF-14, RF-18; RN-01 a RN-07 | Cadastro/login, CRUD de hábito, Hoje e marcação otimista, tema |
| Importante | RF-05, RF-15 a RF-17 | Fuso, Semana e Estatísticas (Épico 5); CI (T-067), E2E (T-063), logs e eventos (T-068) e seed e medição (T-069), todos P1 |
| Desejável / depois | RN-08 resolvida via T-064; T-065; T-066 | P2 no backlog: frequência versionada, SignalStore, meta semanal |

Requisitos não funcionais que mudam a experiência: RNF-01 (acessibilidade), RNF-02 (responsivo 360 px+), RNF-03 (Hoje utilizável = LCP < 2 s, 4G simulada), RNF-04 (senha com hash; login 5/min, cadastro 5/min, demais 60/min; token de 7 dias), RNF-07 (logs estruturados).

> Observação: a classificação de RF-05 e RF-15..17 como "Importante" é uma leitura de produto; no backlog todos os tickets dos Épicos 1 a 5 são P0 (só os Épicos 0 e 6 têm P1 e P2).

## 8. Métricas de sucesso (measurements)
> **Honestidade:** o projeto é de treino e não tem usuários reais nem baseline. **Todas as metas abaixo são hipóteses** para exercitar a definição e a coleta. Podem ser simuladas com dados de seed e scripts. As consultas são conceituais (nomes de tabela conforme [02-data-model](diagrams/02-data-model.md)).

**Métrica principal (north star): Dias de constância por usuária ativa na semana.**
Fórmula: para cada usuária com ao menos 1 hábito ativo, número de datas distintas na semana (seg a dom, fuso dela) com pelo menos 1 marcação; reportar a média entre usuárias ativas (as que têm ≥ 1 marcação na semana).
Por que esta: mede o comportamento que o produto promete (voltar e marcar), sem premiar hábitos fáceis nem depender do número de hábitos. **Meta (hipótese):** média ≥ 4 dias por semana.
Como medir: `SELECT user_id, COUNT(DISTINCT l.date) FROM habit_logs l JOIN habits h ON h.id = l.habit_id WHERE l.date BETWEEN :seg AND :dom GROUP BY user_id`, depois média. Revisar: toda segunda-feira.

| Métrica | Definição exata (fórmula) | Meta (hipótese) | Como medir | Quando revisar |
|---|---|---|---|---|
| M1 Ativação | cadastradas que criam ≥ 1 hábito **e** fazem ≥ 1 marcação em até 24 h do cadastro ÷ cadastradas | ≥ 60% | SQL: `users.created_at` x `habits.created_at` x `habit_logs.created_at` (sem evento novo; os eventos de log do T-068 servem de conferência) | Semanal |
| M2 Retenção semana 2 | cadastradas com ≥ 1 marcação entre os dias 7 e 13 após o cadastro ÷ cadastradas há ≥ 14 dias | ≥ 40% | SQL sobre `habit_logs.created_at` e `users.created_at` | Quinzenal |
| M3 Taxa de conclusão semanal | marcações na semana ÷ dias esperados na semana (somando hábitos ativos; mesma lógica da taxa de 30 dias, doc 01 seção 5) | ≥ 60% | Reusar o cálculo de `GET /stats` com janela de 7 dias, ou script sobre `habits.weekdays` e `habit_logs` | Semanal |
| M4 Reversão otimista (medida no servidor) | respostas não 2xx de `PUT`/`DELETE /habits/{id}/logs/{date}` ÷ total dessas requisições na janela. Falhas de rede não chegam ao servidor: ficam de fora (ADR-0012) | ≤ 2% | Linhas de log JSON da API com rota, status e `request_id` (C-06, ticket T-068); script do T-069 | Semanal |
| M5 Divergência de sequência | casos de borda do doc 01 seção 5 com resultado diferente do esperado ÷ casos (6 base, mais os que forem adicionados) | 0% | Suíte de testes do `StreakCalculator` (T-041) e teste de `GET /stats` (T-052) em CI | A cada mudança na regra |
| M6 Uso da marcação retroativa | marcações com `habit_logs.created_at` (data local) > `date` ÷ marcações | observar; sem meta | SQL: comparar `DATE(created_at)` convertido ao fuso com `date` | Mensal |

Observação: M6 informa se a janela de 7 dias (RN-03) faz sentido; não é meta a perseguir.

**Métricas de proteção (guardrails):**
| Métrica | Limite aceitável | Como medir |
|---|---|---|
| Erros 5xx em endpoints de marcação e `/today` | < 0,5% das requisições | Logs JSON da API (SPEC seção 10, T-068) |
| Desempenho percebido da tela Hoje | LCP < 2 s no Lighthouse, mobile, 4G simulada, com o seed (RNF-03, C-05) | Lighthouse (SPEC seção 8, T-069) |
| Violações críticas de acessibilidade | 0 (RNF-01, T-061) | Addon a11y do Storybook e revisão manual |

**Medições técnicas** (saúde do sistema) ficam na SPEC, seção "Desempenho e medições".

## 9. Escopo e fases
| Fase | Entrega | Critério para considerar concluída |
|---|---|---|
| v1 | Tickets P0 e P1 dos Épicos 0 a 6 (CI, Auth, Hábitos, Hoje, Semana, Stats, tema, A11y, E2E, logs, seed e medição) | Aceites do doc 01 seção 7 atendidos; Definition of Done do backlog; testes de RNF-06 verdes |
| v1.1 / depois (opcionais) | T-064 (frequência versionada, bônus de D-01), T-065 (SignalStore), T-066 (meta semanal e lembrete) | Mudar frequência não altera o passado (aceite do T-064) |

## 10. Riscos e premissas
| Risco / premissa | Impacto | Probabilidade | Mitigação ou como validar |
|---|---|---|---|
| Premissa: as convenções comuns (CONVENTIONS.md) valem para este projeto: versões estáveis na data de início, token de 7 dias em `localStorage`, limites 5/5/60 por minuto, HTTPS fora do escopo | Baixo | Alta | ADR-0001 lista o que mudou; reverter no CONVENTIONS.md |
| Premissa: as metas da seção 8 fazem sentido para um app de hábitos | Baixo (projeto de treino) | Alta (são hipóteses) | Rotular como hipótese; calibrar com dados de seed |
| Reavaliar o passado ao mudar frequência (RN-08/D-01) confunde a usuária | Médio | Média | Documentar; T-064 resolve |
| Bugs de fuso/data quebram sequência (doc 01, caso de borda 6) | Alto | Média | Classes puras, tempo congelado, testes de borda |
| Estimativas otimistas (aprendizado + revisão da IA) | Médio | Média | Registrar horas reais em [retrospectiva](retrospective.md) |
| IA gerar código que diverge do contrato | Médio | Média | Revisar contra OpenAPI; DoD do backlog |

## 11. Dependências e decisões
Nenhuma decisão está pendente. As decisões abaixo foram tomadas na revisão documental de 2026-12-17 e aguardam a confirmação do autor (cada ADR diz como reverter):
- **D-01:** frequência reavalia o passado na v1; T-064 é bônus opcional (ADR-0010).
- **Token:** `localStorage`, 7 dias, riscos de XSS documentados (C-03, ADR-0001). **Streak após marcar:** vem da resposta do `PUT`/`DELETE` (ADR-0004).
- **M4:** medida no servidor, a partir dos logs (ADR-0012); sem endpoint de telemetria.
- **Escopo fechado da v1** (sem recuperação de senha, paginação, exclusão de conta, troca de fuso): ADR-0011.
- Dependência: Docker, Laravel e Angular em versão estável na data de início (C-01, README).

## 12. Marcos
Sprints sugeridos de 2 semanas, ~15 a 20 h por semana ([backlog](06-backlog.md), "Roteiro por sprints"). Horas abaixo são **estimadas** (soma dos tickets); o projeto ainda não tem horas reais, que irão para a [retrospectiva](retrospective.md).
| Sprint | Foco | Tickets | Horas estimadas | O que destrava |
|---|---|---|---|---|
| 1 | Fundação + DS básico + CI | T-001..T-006, T-010..T-012, T-067 | 36 | Ambiente, contrato, componentes base e pipeline |
| 2 | Auth + DS restante | T-013..T-015, T-017, T-020..T-023 | 39 | Usuária entra no app |
| 3 | CRUD de hábitos | T-030..T-035 | 30 | Criar e gerir hábitos (M1 parcial) |
| 4 | Hoje + marcação | T-016, T-040..T-045 | 40 | Coração do produto; north star mensurável |
| 5 | Semana + Stats + polimento + E2E | T-050..T-063 | 37 | Visões, tema, acessibilidade, README final, E2E |
| 6 | Observabilidade e medição | T-068, T-069 | 8 | Logs, eventos, seed e medição das métricas |
Total do backlog: 213 h em 44 tickets, das quais 190 h são P0/P1 e 23 h são bônus P2 (T-064 a T-066). O roteiro de sprints cobre as 190 h P0/P1, incluindo o T-063 (E2E, 5 h, P1). Recálculo em [06-backlog.md](06-backlog.md), seção "Totais".

## 13. Glossário
Esperado, registro (log) e arquivado: ver [doc 01 seção 8](01-specification.md). **Sequência (streak):** dias esperados consecutivos marcados. **North star:** a métrica que melhor resume o valor entregue. **Guardrail:** métrica que não pode piorar ao perseguir outra.
