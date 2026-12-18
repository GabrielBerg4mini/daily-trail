# Convenções comuns dos projetos de treino

Decisões que valem para os **cinco projetos**, para eles não divergirem entre si. Cada projeto referencia este arquivo e só registra em ADR o que for diferente ou específico.

**Status:** proposta (aplicada em 2026-12-17 por IA; aguardando revisão do autor). Para discordar de uma convenção, altere aqui e depois nos projetos (cada projeto tem um ADR "Adoção das convenções comuns" com a lista de arquivos tocados).

| ID | Assunto | Decisão | Por quê / como reverter |
|---|---|---|---|
| C-01 | Versões | Usar a **última versão estável** de Angular, Laravel, PHP compatível com o Laravel, Node LTS e MySQL 8.x (LTS mais recente) **na data de início do projeto**. As versões exatas são registradas no README do código e travadas por lockfiles (`package-lock.json`, `composer.lock`) e por tags de imagem Docker (sem `latest`). | Evita número de versão desatualizado na documentação. O ticket de fundação de cada projeto registra as versões. |
| C-02 | Testes | **Back:** Pest (sobre PHPUnit). **Front:** o executor de testes padrão do Angular CLI da versão instalada; escolha registrada no ticket de fundação do front. **E2E:** Playwright (opcional, P1). | Reduz decisão e configuração. Trocar o executor não muda a estratégia de testes. |
| C-03 | Token de acesso | Laravel Sanctum, token pessoal (Bearer), **expiração de 7 dias** (`expiration` = 10080 min), revogado no logout. Guardado no navegador em `localStorage` (para sobreviver ao recarregar). Risco de XSS **documentado**: proibido `innerHTML` com dado do usuário e `bypassSecurityTrust*`, e CSP básico no nginx. Alternativa (cookie com Sanctum SPA) fica como bônus P2 e vira ADR se adotada. | `localStorage` é o caminho mais simples para estudar o fluxo de token; o risco fica explícito. |
| C-04 | Limites de taxa | `login`: 5/min por e-mail + IP. `register`: 5/min por IP. Demais rotas autenticadas: 60/min por usuário. Limites específicos dos projetos (ex.: checkout 10/min, aceite de convite 10/min) continuam valendo. Resposta 429 com `code: TOO_MANY_REQUESTS` e cabeçalho `Retry-After`. | Um padrão único, simples de testar. |
| C-05 | Desempenho ("utilizável") | "Tela utilizável em X s" significa **LCP < X s** medido no Lighthouse (perfil mobile, 4G simulada) em build local, com o conjunto de dados de seed do projeto. Para telas com muitas imagens (catálogo do BalcãoLocal) o limite é **2,5 s**; nas demais, **2 s**. Latência de API (p95) é **orçamento de desenvolvimento** medido localmente com o seed, não SLO de produção. | Dá uma medição única e verificável aos RNF. |
| C-06 | Observabilidade | Logs estruturados em JSON no `stderr`, com `request_id`, rota, status e duração. Eventos de métricas do PRD são linhas de log com `event=<nome>` e campos mínimos (sem dados pessoais além do id). Em dev: rotação diária, retenção de **14 dias**. Sem agregador de logs na v1. | Permite calcular as métricas do PRD sem infraestrutura extra. |
| C-07 | CI | GitHub Actions mínimo: lint, testes do back (com serviço MySQL), testes do front, `redocly lint` no `openapi.yaml` e build do front. Ticket de fundação **P1, 3 h**, em todos os projetos. | Garante que o contrato e os testes não quebrem em silêncio. |
| C-08 | HTTPS e implantação | **Fora de escopo da v1.** Desenvolvimento em HTTP local. Para produção, assume-se TLS terminado em proxy reverso; hospedagem, domínio e HSTS não são especificados. | Não é o foco do treino. |
| C-09 | Concorrência de edição | Padrão: **última escrita vence** (sem ETag/versionamento), com `updated_at` mantido. Exceções são as regras de concorrência que cada projeto já define (lock de agendamento, estoque e cupom, pagamentos, índices únicos). | Simplicidade. Lock otimista fica como bônus. |
| C-10 | Busca e ordenação de texto | Collation `utf8mb4_0900_ai_ci` (padrão do MySQL 8): comparação **insensível a acento e a maiúsculas**. A busca "joao" encontra "João". Documentar nos requisitos de busca. | Evita código extra e comportamento inesperado. |
| C-11 | Exclusão de conta | **Fora de escopo da v1.** Chaves estrangeiras seguem o que cada projeto define. Se vier no futuro, será por anonimização. | Evita decisão de retenção e de LGPD agora. |
| C-12 | IDs estáveis | IDs de tickets, requisitos, regras, decisões e ADRs **nunca são renumerados**. Pode haver lacunas. Um novo item usa o maior ID existente + 1. | Preserva referências cruzadas entre documentos. |
| C-13 | Dinheiro e datas | Dinheiro em **centavos inteiros**. Datas de calendário `YYYY-MM-DD` no fuso do usuário ou do estabelecimento; instantes em UTC (ISO 8601). | Evita erros clássicos de ponto flutuante e de fuso. |
| C-14 | Contrato da API | `api/openapi.yaml` é a fonte da verdade. Todo erro segue `{ message, code, errors? }`. Todo `code` usado em exemplo ou texto existe no enum `ErrorCode`. | Front e back concordam por construção. |

## Como cada projeto aplica
- Cita `CONVENTIONS.md` no README, no PRD (premissas) e na SPEC (seções de segurança, desempenho, observabilidade e ambiente).
- Ajusta os RNF e as regras que conflitarem com a tabela (ex.: RNF de limite de taxa, de desempenho, de logs).
- Inclui no backlog os tickets que a convenção exige (C-07 CI, C-06 eventos de log), se ainda não existirem, atualizando totais de horas e sprints.
- Cria um ADR "Adoção das convenções comuns" com o que mudou.
