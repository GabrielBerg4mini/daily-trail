# 02 · Design System — Daily Trail

Direção: **caderno de bolso**. Fundo creme, cards brancos com cantos grandes, uma cor de destaque por hábito, números grandes e amigáveis. Tom caloroso, nada corporativo.

## 1. Tokens

Defina como **CSS custom properties** (fonte única). O Tailwind lê esses valores (no Tailwind v4 via `@theme`; no v3 via `theme.extend` apontando para `var(--...)`). O SCSS dos componentes BEM usa as mesmas variáveis.

### Cores — tema claro

| Token | Valor | Uso |
|---|---|---|
| `--color-bg` | `#FBF6EC` | fundo da página |
| `--color-surface` | `#FFFFFF` | cards |
| `--color-surface-alt` | `#F3ECDD` | áreas rebaixadas, células vazias |
| `--color-ink` | `#2B2A33` | texto principal |
| `--color-ink-muted` | `#6A6575` | texto secundário |
| `--color-border` | `#E7DFCF` | bordas |
| `--color-border-strong` | `#857F8F` | borda de campos de formulário (3:1, WCAG 1.4.11); no escuro `#857F92` |
| `--color-habit-ink` | `#FFFFFF` | check do `habit-card` sobre a cor forte do hábito (3:1 nas 6 cores, nos dois temas; testado em `tokens.spec.ts`) |
| `--color-primary` | `#D9482B` | botões principais, links |
| `--color-primary-ink` | `#FFFFFF` | texto sobre primary |
| `--color-success` | `#2F7D4F` | feedback positivo |
| `--color-danger` | `#B3261E` | erro, excluir |
| `--color-focus` | `#2D5BFF` | anel de foco |

### Cores — tema escuro

| Token | Valor |
|---|---|
| `--color-bg` | `#16151A` |
| `--color-surface` | `#211F27` |
| `--color-surface-alt` | `#2A2832` |
| `--color-ink` | `#F4EFE6` |
| `--color-ink-muted` | `#B1ABBD` |
| `--color-border` | `#38353F` |
| `--color-primary` | `#FF7A5C` |
| `--color-primary-ink` | `#1A0B07` |

> Valide os contrastes (texto AA 4.5:1, componentes 3:1) com uma ferramenta antes de fixar. Ajuste os hex se algum par falhar, e registre a decisão.

**Decisão registrada (T-010, 2026-12-21).** Os contrastes passaram a ser verificados por teste automático (`frontend/src/styles/tokens.spec.ts`, lê `src/tailwind.css`). Com os valores originais, 7 pares falharam e foram ajustados:

| Token | Tema | Antes | Depois | Motivo |
|---|---|---|---|---|
| `--color-primary` | claro | `#D9482B` | `#C93D20` | texto branco sobre o botão dava 4,28:1; agora 5,03:1 |
| `--color-success` | escuro | `#2F7D4F` | `#66BB8A` | 3,6:1 sobre o fundo; agora 7,8:1 |
| `--color-danger` | escuro | `#B3261E` | `#F2736A` | 2,8:1 sobre o fundo; agora 6,4:1 |
| `--color-habit-blue-strong` | escuro | `#3659C9` | `#5878DC` | 2,7:1 sobre a superfície escura; agora 4,0:1 |
| `--color-habit-lilac-strong` | escuro | `#7440B8` | `#9265D0` | 2,5:1 sobre a superfície escura; agora 3,9:1 |

Os tokens vivem em um só arquivo, `frontend/src/tailwind.css`: valores claros no bloco `@theme static` do Tailwind v4 e as diferenças do escuro em `[data-theme='dark']`. Utilitários (`bg-surface`, `text-ink`, `rounded-md`, `shadow-card`, `font-display`...) e o SCSS BEM leem as mesmas variáveis. A paleta padrão do Tailwind foi desligada (`--color-*: initial`), então só as cores do design system existem. Os nomes de hábito em inglês (coral, mustard, olive, teal, blue, lilac) seguem o ADR-0013.

### Paleta de hábitos (6 cores)

| Nome | Fundo suave | Cor forte |
|---|---|---|
| coral | `#FDE3DD` | `#E2553F` |
| mustard (mostarda) | `#FBEBC8` | `#B9791A` |
| olive (oliva) | `#E1ECD2` | `#4F7A2C` |
| teal (turquesa) | `#D4EEEB` | `#1F7F78` |
| blue (azul) | `#DCE5FB` | `#3659C9` |
| lilac (lilás) | `#E9DEF7` | `#7440B8` |

Cada hábito usa o par suave/forte (`--habit-soft`, `--habit-strong`) definido via classe modificadora BEM.

### Tipografia

- **Títulos e números grandes:** Fraunces (serifada suave), pesos 600/700.
- **Texto e UI:** Nunito, pesos 400/600/700.
- Carregue fontes localmente (`@fontsource`) para não depender de CDN.

| Token | Tamanho / linha | Uso |
|---|---|---|
| `display` | 40/44 | número do streak |
| `h1` | 28/34 | título de página |
| `h2` | 22/28 | seção |
| `body` | 16/24 | texto |
| `small` | 14/20 | legendas |
| `caption` | 12/16 | rótulos mínimos |

### Espaçamento, raio, sombra, movimento

- Escala de espaçamento: 4, 8, 12, 16, 24, 32, 48 px (use as utilidades Tailwind correspondentes).
- Raios: `--radius-sm` 8, `--radius-md` 16, `--radius-lg` 24, `--radius-full` 999.
- Sombras: `--shadow-card` suave (`0 1px 2px` + `0 8px 24px` com 6–8 % de opacidade); sem sombras fortes.
- Movimento: 150 ms (microinteração), 250 ms (transições). Respeitar `prefers-reduced-motion` (desativar animação do anel e do "check").

### Breakpoints

| Nome | Largura | Layout |
|---|---|---|
| base | 0–639 | coluna única, navegação inferior |
| `md` | ≥ 768 | 2 colunas, navegação lateral compacta |
| `lg` | ≥ 1100 | sidebar fixa + conteúdo centralizado (máx. 960 px) |

## 2. Convenção BEM + Tailwind (regra do projeto)

Objetivo: usar cada ferramenta onde ela é melhor, sem misturar de forma confusa.

| Onde | Como estilizar |
|---|---|
| **Componentes do design system** (`shared/ui`: botão, card, chip, anel, toggle...) | **SCSS com BEM**, consumindo tokens (`var(--...)`). Variantes e estados viram modificadores. |
| **Páginas e composição** (layout, espaçamento entre blocos, grid, responsividade) | **Utilitários Tailwind** no template. |
| **Casos pontuais** | Tailwind dentro do componente só para layout interno simples. Nunca reescreva cor/borda/raio via Tailwind em componente do DS. |

Regras BEM:
- Bloco: `habit-card`. Elemento: `habit-card__title`. Modificador: `habit-card--done`, `habit-card--habit-coral`.
- Sem aninhar seletores além de 2 níveis no SCSS. Sem `@apply` em massa (no máximo em casos raros e comentados).
- Um arquivo `.scss` por componente (`encapsulation` padrão do Angular, `ViewEncapsulation.Emulated`).
- Exceção (T-017): `app-skeleton`, `app-empty-state`, `app-toast`, `app-confirm-dialog`, `app-bottom-nav` e `app-side-nav` também usam `ViewEncapsulation.None` (prefixos BEM `skeleton`, `empty-state`, `toast`, `dialog`, `bottom-nav`, `side-nav`). Decisões:
  - **Diálogo:** usa o `<dialog>` nativo com `showModal()`, que já dá foco preso, fundo inerte, camada superior e devolução do foco; não reimplementamos nada disso. É controlado (o pai manda em `open`); Esc e clique no fundo só *pedem* o fechamento (`cancelled`). O foco inicial vai para Cancelar (escolha segura numa ação destrutiva). Em `busy` Esc/fundo são ignorados. O jsdom não implementa `showModal`: o unit test só confere que o componente o chama na hora certa (stub); foco preso, Esc e retorno do foco são conferidos no Playwright.
  - **Toast:** apresentacional, só avisa `dismissed` (botão ou fim do tempo). Erro usa `role="alert"`, os demais `role="status"`. O timer pausa com mouse ou foco em cima (WCAG 2.2.1). Quem cria e empilha toasts (serviço/store) é outro ticket.
  - **Skeleton:** decorativo (`aria-hidden`); a página dona do carregamento anuncia `aria-busy`. Sem animação sob `prefers-reduced-motion`.
  - **Navegação:** o estado ativo vem do Router (`routerLinkActive` + `aria-current="page"`); além da cor, o ativo tem peso de fonte maior e uma barra. Elementos customizados são `inline` por padrão: os navs declaram `display: block`.
- Exceção: `app-week-grid`, `app-stat-card` e `app-streak-badge` também usam `ViewEncapsulation.None`. A grade é uma `<table>` de verdade (um `tbody` por hábito: nome em cima, 7 células embaixo, como no wireframe mobile). `done` e `pending` são `role="checkbox"`; `not_expected`, `locked` e `future` não são interativos, mas têm texto para leitor de tela e ícone próprio (cor nunca é o único sinal). Sem padding lateral nas células, para manter 44 px a 360 px. A lista de dias (`shared/ui/weekdays.ts`) é compartilhada com o `weekday-picker`.
- **Cuidado com os tokens `habit-*-soft`:** eles **não** mudam no tema escuro (continuam claros). Use-os só como fundo de ícone/decoração com a cor `strong` por cima; texto sobre eles quebra o contraste no escuro (o axe pegou no `streak-badge`). Para fundo com texto, use `surface`/`surface-alt` e `ink`.
- Exceção: `app-color-picker`, `app-icon-picker` e `app-weekday-picker` também usam `ViewEncapsulation.None` (prefixos BEM próprios). Os dois primeiros são `radiogroup` (escolha única) e herdam de `RadioGroupBase` (`shared/ui/keyboard/`): CVA, roving tabindex, setas movem foco **e** seleção, "touched" só quando o foco sai do grupo. O de dias aceita vários, então é um `group` de botões `aria-pressed`: setas só movem o foco, Espaço/Enter alternam; o erro "Select at least one day" aparece depois de sair do grupo vazio. O nome acessível do dia contém o texto visível ("Mon" + "day" escondido, WCAG 2.5.3); o trecho escondido usa `font-size: 0` e não `position: absolute`, porque um span bloqueado faz o nome virar "Mon day".
- Exceção: `app-progress-ring` também usa `ViewEncapsulation.None` (prefixo BEM `progress-ring`). O arco anima com `transition` em `stroke-dashoffset` usando `--motion-base`, que os tokens zeram sob `prefers-reduced-motion`; o E2E emula a preferência. Cores do arco (`primary`, `success`) têm teste de 3:1 em `tokens.spec.ts`.
- Exceção: `app-habit-card` também usa `ViewEncapsulation.None` (o prefixo BEM `habit-card` isola). A cor do hábito entra por modificador (`habit-card--habit-<cor>`) que define `--habit-soft`/`--habit-strong` a partir dos tokens.
- Exceção: componentes que são atributo de um elemento nativo (`button[app-button]` e `a[app-button]`, para um link com cara de botão; `button[app-icon-button]`) usam `ViewEncapsulation.None`, porque o host *é* o `<button>` e a encapsulação emulada só estiliza o que está dentro do template. O prefixo BEM (`btn`, `icon-btn`) é o que isola os estilos.
- Estados de interação por pseudo-classe/atributo (`:focus-visible`, `[aria-pressed="true"]`), não por classes extras quando possível.

Exemplo de nomenclatura (só ilustrativo):

```
habit-card
  habit-card__check
  habit-card__icon
  habit-card__title
  habit-card__meta
  habit-card--done
  habit-card--archived
  habit-card--habit-olive
```

## 3. Componentes e stories (Storybook)

Cada componente tem: story padrão, stories de variantes/estados, controles (`args`), documentação (autodocs) e teste de acessibilidade (addon a11y). Use *interaction tests* nos componentes interativos.

| Componente (BEM bloco) | Estados/variantes nas stories |
|---|---|
| `app-button` (`btn`) | primary, secondary, ghost, danger; sm/md; loading; disabled; só ícone |
| `app-icon-button` (`icon-btn`) | padrão, foco, desabilitado |
| `app-text-field` (`field`) | vazio, preenchido, erro, desabilitado, com ajuda; tipo senha com mostrar/ocultar |
| `app-checkbox-card`/`habit-card` | pendente, feito, arquivado, loading (salvando), erro; 6 cores |
| `app-progress-ring` (`ring`) | 0 %, parcial, 100 %; tamanhos; reduced-motion |
| `app-color-picker` (`color-picker`) | 6 opções, selecionado, foco por teclado |
| `app-icon-picker` (`icon-picker`) | grade de 12 ícones, selecionado |
| `app-weekday-picker` (`weekday-picker`) | todos, subconjunto, erro "nenhum dia" |
| `app-week-grid` (`week-grid`) | célula marcada, vazia, não esperada, bloqueada (fora de 7 dias), hoje |
| `app-stat-card` (`stat-card`) | com valor, sem dado ("—"), loading |
| `app-streak-badge` (`streak-badge`) | 0, 1, 7, 100+ |
| `app-toast` (`toast`) | sucesso, erro, info; auto-fechar |
| `app-empty-state` (`empty-state`) | com ilustração simples e ação |
| `app-skeleton` (`skeleton`) | linha, card |
| `app-bottom-nav` / `app-side-nav` (`nav`) | item ativo, foco |
| `app-theme-toggle` (`theme-toggle`) | claro, escuro |
| `app-confirm-dialog` (`dialog`) | confirmar exclusão; foco preso; Esc fecha |

Dica: desenvolva e aprove cada componente no Storybook **antes** de usá-lo nas páginas.

## 4. Ícones e ilustração

12 ícones de hábito sugeridos: água, livro, corrida, meditação, dormir, estudo, código, maçã, musica, dinheiro, caminhada, coração. Use um conjunto SVG consistente (ex.: Lucide, Phosphor) via componente `app-icon`.

## 5. Microinterações

- Marcar hábito: o círculo preenche com a cor forte em 150 ms e o "check" desenha (stroke) em 200 ms.
- Anel de progresso: anima de valor antigo para o novo em 250 ms.
- Ao completar 100 % do dia: mensagem curta ("Dia completo!") no lugar do subtítulo, sem confete obrigatório (bônus).
