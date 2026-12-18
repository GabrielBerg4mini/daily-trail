# Diagramas · TrilhaDiária

Esboços em **Mermaid** para você pensar, validar e ajustar enquanto desenvolve. Não são a verdade final.

**Regra de ouro:** onde o diagrama divergir do código, decida qual dos dois está certo e atualize o outro. Anote o motivo em `../adr/` (use `0000-template.md`) e, ao fim de cada sprint, em `../retrospective.md`.

## Índice

| Arquivo | Conteúdo |
|---|---|
| `01-context-and-containers.md` | Quem usa o quê, e como front, API, banco e Docker se conectam |
| `02-data-model.md` | Diagrama ER (users, habits, habit_logs) |
| `03-sequences.md` | Login, marcar hábito (otimista) e `GET /today` |
| `04-rules-and-algorithms.md` | Cálculo de sequência (streak), validação de marcação e janela de 7 dias |
| `05-user-flows.md` | Jornadas principais |

> Versões visuais (PNG/SVG) dos fluxos críticos: [`../architecture/flows/`](../architecture/flows/) (texto em `../architecture/flows.py`). Os mapas serão regenerados depois que o kit de desenho for melhorado; o texto de `flows.py` já está atualizado.

## Como visualizar
- **GitHub/GitLab:** renderiza blocos ` ```mermaid ` automaticamente.
- **VS Code:** extensão *Markdown Preview Mermaid Support*, depois `Ctrl+Shift+V`.
- **Online:** cole o conteúdo do bloco em <https://mermaid.live>.

## Como usar (sugestão)
1. Leia o diagrama e responda por escrito as "Perguntas para você validar" (nem que seja em 1 linha cada).
2. Altere o diagrama onde você discordar. Isso já é uma decisão: vire ADR se for importante.
3. Antes de pedir código à IA para um ticket, abra o diagrama do fluxo e confira se o que ela propõe respeita o desenho.
4. Depois de implementar, volte e atualize o que mudou.

## Inconsistências encontradas e lacunas

Todas foram **resolvidas em 2026-12-17 por IA, com autorização do autor**, e **aguardam a sua revisão**: cada resolução é uma proposta reversível (ADR com status "proposta"; o passo a passo para reverter está dentro de cada ADR). O resumo, com os arquivos alterados por item, está em [`../CORRECTIONS.md`](../CORRECTIONS.md).

| # | Inconsistência ou lacuna | Situação | Decisão |
|---|---|---|---|
| 1 | Doc 04 citava a rota antiga de hoje e a resposta do verbo errado; o contrato tem `GET /today` e `PUT` | **Resolvida (ADR-0004 / CORRECTIONS.md)** | Nomes corrigidos; streak vem da resposta do `PUT`/`DELETE` |
| 2 | Limite de taxa: doc 05 pedia no cadastro, RNF-04 só no login, OpenAPI sem 429 nas demais | **Resolvida (ADR-0002 / CORRECTIONS.md)** | C-04: 5/min login, 5/min cadastro, 60/min demais |
| 3 | OpenAPI sem enum `ErrorCode` e com um só exemplo de 422 de marcação | **Resolvida (ADR-0003 / CORRECTIONS.md)** | Enum com 10 códigos e um exemplo por código de marcação |
| 4 | Roteiro por sprints sem o T-063; soma 174 h x total 179 h | **Resolvida (ADR-0009 / CORRECTIONS.md)** | T-063 no sprint 5; totais recalculados por script (190 h P0/P1, 213 h no total) |
| 5 | README dos diagramas sem seção de inconsistências | **Resolvida (esta seção)** | Criada |
| 6 | Sem `docs/CORRECTIONS.md` nem ADRs | **Resolvida (ADRs 0001 a 0012)** | Criados |
| 7 | D-01 descrita como "em aberto/bônus" | **Resolvida (ADR-0010 / CORRECTIONS.md)** | Decidida para a v1 (reavalia o passado); T-064 é bônus opcional |
| 8 | Token, `weekdays`, concorrência do effect, fuso, sessão expirada, exclusão e paginação sem decisão | **Resolvida (ADRs 0001, 0005 a 0008 e 0011)** | Decisões registradas; as perguntas dos diagramas ganharam "Decisão registrada" |
| 9 | M4 sem fonte de dados (`toggle_reverted` "a registrar") | **Resolvida (ADR-0012 / CORRECTIONS.md)** | Medida no servidor a partir dos logs |
| 10 | Sem CI, logs estruturados nem seed (convenções C-06 e C-07) | **Resolvida (ADR-0001 / CORRECTIONS.md)** | Tickets T-067, T-068 e T-069 |

**Continua em aberto:** nenhuma inconsistência documental conhecida. Permanecem apenas a **revisão dos ADRs pelo autor** e o preenchimento da `../retrospective.md` (modelo para uso durante o desenvolvimento). As "Perguntas para você validar" de cada diagrama seguem como exercício de estudo; todas têm agora a decisão registrada.

> Conferência automática: `python3 tools/audit_docs.py` (na raiz do projeto) verifica endpoints, enum de códigos, IDs, links, Mermaid, dependências, totais e cobertura RF/RNF.
