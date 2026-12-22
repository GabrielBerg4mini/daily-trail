# ADR-0014 · Camada de dados do front: tipagem forte e DTO ↔ modelo (snake_case ↔ camelCase)

- **Status:** aceita (decidida pelo autor em 2026-12-22)
- **Data:** 2026-12-22
- **Origem:** o autor pediu para conferir se o front usa os recursos modernos do Angular 22, tipagem forte (também por segurança) e DTOs quando a API fala em snake_case e o front em camelCase.

## Contexto

O contrato (`api/openapi.yaml`) está em **snake_case**, o padrão do Laravel: `habit_id`, `current_streak`, `archived_at`, `completion_rate_30d`, `is_current_week`, `password_confirmation`. No TypeScript o padrão é **camelCase**. O arquivo gerado `api.generated.ts` espelha o contrato, então hoje os tipos do front estão em snake_case. Os princípios modernos (standalone, signals, NgRx e RxJS "quando precisar", OnPush, formulários tipados) já estão no doc 04; faltava registrar a conversão de nomes e as regras de tipagem na fronteira com a API.

## Opções consideradas

1. **DTO gerado (snake_case) + mapper explícito para um modelo de domínio (camelCase).** Prós: o compilador acusa qualquer mudança do contrato; nada de `any`; o front fica idiomático. Contras: uma função de mapeamento (e seu teste) por modelo cujos nomes diferem.
2. **Mudar a API para camelCase** (Resources do Laravel). Prós: sem mapper. Contras: foge do padrão do Laravel e do banco; refaz contrato, testes e docs já prontos; só adia a conversão para o back.
3. **Conversor genérico em runtime** (interceptor que troca as chaves de todo JSON). Prós: nenhum código por modelo. Contras: o tipo vira uma afirmação sem prova (cast); quebra chaves que são **dados** (`errors` por campo, mapas por data como `{ '2026-12-17': ... }`); esconde o contrato.

## Decisão

Escolhemos a opção 1 **porque** mantém o tipo verificável de ponta a ponta e deixa o compilador apontar o que mapear quando o contrato mudar. Regras:

**DTO e modelo**
- Os **DTOs** são só os tipos gerados do OpenAPI (`api.generated.ts`, apelidos em `api.types.ts`). Nunca são escritos nem editados à mão.
- Os **modelos de domínio** (camelCase) ficam em `models/` da feature (ou `shared/models/`). Store, componentes e templates usam só modelos; **nunca importam DTOs**.
- Os **mappers** são funções puras em `data-access/` (`toHabit(dto): Habit`, `toHabitInput(model): HabitInputDto`), cada um com teste unitário. O mapper converte também o nome dos campos dos erros 422 (`password_confirmation` → `passwordConfirmation`) para casar com os controles do formulário.
- **Exceção que você pediu:** quando o DTO já está em camelCase (todos os campos de uma palavra, como `LoginRequest` e `User`), **não se cria modelo nem mapper**: o modelo é um apelido do DTO. Se o contrato ganhar um campo com sublinhado, o apelido deixa de servir e o compilador aponta.

**Tipagem forte**
- `tsconfig.json` explícito: `strict`, `noUncheckedIndexedAccess` e `angularCompilerOptions.strictTemplates` (já eram o padrão implícito do TypeScript 6 e do Angular 22; agora estão escritos, e o índice de array/mapa passa a retornar `T | undefined`).
- ESLint com checagem de tipos (`recommendedTypeChecked`): `no-explicit-any` e a família `no-unsafe-*` impedem que um `any` vindo de JSON se espalhe. Dado de borda é `unknown` e se estreita (`parseApiError`).
- Valores do contrato são uniões de literais (`'coral' | 'mustard' | ...`), nunca `string` solta. Formulários são Reactive Forms tipados e não nulos.
- `HttpClient.get<Dto>()` é uma afirmação de tipo, sem validação em tempo de execução. Aceitamos na v1, porque o contrato é testado (enum de erros, `redocly lint`, E2E). Validar a resposta em runtime fica como evolução (P2) se aparecer necessidade.

**Consumo da API**
- Um serviço de API por feature em `data-access/` é o **único lugar com `HttpClient`** e URLs (pelo token de injeção da URL base); ele devolve modelos já mapeados.
- Erros decididos pelo `code` (`parseApiError`), nunca pela `message`; 401/429/5xx são tratados no `errorInterceptor`, o resto nos effects com `catchError` dentro do `switchMap`.
- Leituras com `switchMap` (cancela a anterior); escritas por célula com `groupBy` + `concatMap` (ADR-0005); nenhum `subscribe` solto (`takeUntilDestroyed`, `toSignal` ou effect).
- Resposta de marcação usada no estado, sem recarregar a tela (ADR-0004). O token só passa pelo interceptor, nunca por serviços ou estado.

## Consequências

- Mais fácil: mudar o contrato (regenera os tipos, o compilador mostra os mappers a ajustar); revisar o que a IA gera.
- Mais difícil: um mapper e um teste por modelo com nomes diferentes.
- Documentação e testes: doc 04 atualizado; o primeiro uso real vem com o slice de auth (T-022) e os hábitos (T-030 em diante).
- Para reverter: opção 2 (API em camelCase) exige mudar `openapi.yaml`, as Resources do Laravel e os testes do back.
- Sinal de revisão: mappers repetitivos demais (considerar gerar), ou resposta da API divergindo do contrato em produção (considerar validação em runtime).

## Como esta decisão foi tomada

O autor definiu a regra (DTO só quando a API for snake_case e o front camelCase; tipagem forte por segurança). A IA conferiu o estado real, achou os dois pontos implícitos (`strict` e `strictTemplates` só por padrão) e a ausência do lint com tipos, endureceu a configuração e registrou o mapeamento explícito no lugar do conversor genérico.
