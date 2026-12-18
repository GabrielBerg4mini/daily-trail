# 05 · Fluxos de usuário

Mostram as jornadas do ponto de vista de quem usa. Importam porque revelam telas, estados e redirecionamentos que o backlog precisa cobrir.

## 1. Primeiro uso

```mermaid
flowchart TD
    A["Abre o app"] --> B{"Tem sessão válida?"}
    B -- sim --> H["/hoje"]
    B -- não --> C["/entrar"]
    C --> D{"Tem conta?"}
    D -- não --> E["/cadastrar"] --> F["Cria conta"] --> G["/hoje (vazio)"]
    D -- sim --> L["Login"] --> H
    G --> I["Toca em Criar hábito"] --> J["/habitos/novo"]
    J --> K{"Dados válidos?"}
    K -- não --> J
    K -- sim --> M["Salva"] --> N{"Esperado hoje?"}
    N -- sim --> O["/hoje com o hábito e toast"]
    N -- não --> P["/hoje: dia de descanso"]
```

## 2. Uso diário

```mermaid
flowchart TD
    A["Abre /hoje"] --> B["Vê progresso X de Y"]
    B --> C["Marca um hábito"]
    C --> D{"Salvou?"}
    D -- sim --> E["Anel e streak atualizam"]
    D -- não --> F["Reverte e mostra toast"]
    E --> G{"Dia completo?"}
    G -- sim --> H["Mensagem Dia completo"]
    G -- não --> C
    B --> I["Esqueceu ontem?"] --> J["/semana"] --> K{"Dentro de 7 dias<br/>e dia esperado?"}
    K -- sim --> L["Marca a célula"]
    K -- não --> M["Célula bloqueada"]
```

## 3. Gerenciar hábitos

```mermaid
flowchart TD
    A["/habitos"] --> B["Escolhe hábito"]
    B --> C{"Ação"}
    C -- Editar --> D["/habitos/:id/editar"] --> A
    C -- Arquivar --> E["Toast com Desfazer"] --> A
    C -- Excluir --> F["Diálogo de confirmação"] --> G{"Confirma?"}
    G -- sim --> H["Apaga hábito e registros"] --> A
    G -- não --> A
    A --> I["Seção Arquivados"] --> J["Desarquivar"] --> A
```

## Perguntas para você validar
1. Que telas ou estados aparecem aqui e **não** estão nos wireframes? Anote para criar tickets.
   *Resposta registrada:* os fluxos usam as 7 telas dos wireframes; página não encontrada (`**`) e aviso de sessão expirada foram acrescentados às notas dos wireframes (ADR-0008); não exigem ticket novo (T-023 e T-017).
2. Depois de salvar um hábito que não é esperado hoje, o que a pessoa deve ver? Está bom para a experiência?
3. Se a sessão expira no meio do fluxo 2, o que acontece com a marcação otimista? Onde isso é tratado (interceptor, effect)?
   *Decisão registrada:* o effect reverte e mostra o toast; o `errorInterceptor` limpa a sessão e leva a `/entrar` (ADR-0008).
4. Excluir é irreversível. Há como reduzir o risco sem atrapalhar quem realmente quer excluir?
5. Qual jornada você acha que será usada 90% do tempo? Ela está otimizada em toques/cliques?
