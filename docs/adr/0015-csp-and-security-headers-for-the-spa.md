# ADR-0015 · CSP e cabeçalhos de segurança do HTML que serve o Angular

- **Status:** proposta (aplicada em 2026-12-25 por IA; aguardando revisão do autor)
- **Data:** 2026-12-25
- **Origem:** a primeira revisão de segurança (2026-12-22) apontou que o nginx só protegia a API: o HTML do Angular, que é onde um script injetado roda, não tinha política nenhuma. O token Sanctum fica em `localStorage` (C-03, ADR-0001), então qualquer script que rode na página consegue lê-lo.

## Contexto

Com o token em `localStorage`, um XSS vira roubo de sessão. O Angular já escapa o que renderiza e o lint proíbe `innerHTML` e `bypassSecurityTrust*`, mas isso é defesa de código; a CSP é a defesa do navegador, que continua valendo se alguém errar. Hoje o único servidor do front é o `ng serve` (desenvolvimento), que não é o caminho de entrega.

## Opções consideradas

1. **CSP estrita para scripts, `unsafe-inline` só para estilos, num nginx que serve o build de produção.** Prós: bloqueia script inline, `eval`, handlers `onerror=` e qualquer host externo; simples de manter. Contras: estilos injetados continuam possíveis.
2. **CSP com nonce por resposta** (`ngCspNonce`) para scripts e estilos. Prós: sem `unsafe-inline` nenhum. Contras: o nginx teria de gerar e injetar um nonce por resposta (njs ou `sub_filter`), complexidade que a v1 não justifica.
3. **`<meta http-equiv>` no `index.html`** (ou `security.autoCsp` do Angular). Prós: não exige servidor. Contras: `frame-ancestors` não funciona em `<meta>`; o cabeçalho HTTP é o canal correto.
4. **Só no `ng serve`.** Contras: o servidor de desenvolvimento precisa de `eval` e WebSocket; testar nele não prova nada sobre produção.

## Decisão

Opção 1. O modelo `docker/nginx/spa-security-headers.conf.template` (o nginx o transforma em `/etc/nginx/snippets/spa-security-headers.conf` ao iniciar o container, e esse snippet é incluído em todos os `location`, porque no nginx um `add_header` local descarta os herdados) define:

- `script-src 'self'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'`, `default-src 'self'`.
- `connect-src 'self'` + a origem da API (vem de uma variável de ambiente do container; a mesma variável gera o `config.json` que o front lê, então os dois não divergem), `img-src 'self' data:`, `font-src 'self'` (as fontes são locais, `@fontsource`).
- `style-src 'self' 'unsafe-inline'`: o Angular injeta os estilos dos componentes como `<style>` em tempo de execução. É o único afrouxamento e está registrado como lacuna conhecida.
- `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Permissions-Policy`; `server_tokens off`.
- `index.html` com `Cache-Control: no-cache`; arquivos com hash no nome (`main-XXXXXXXX.js`) com `immutable`; arquivo inexistente devolve 404 de verdade (não o app); rotas do Angular caem no `index.html`; arquivos ocultos devolvem 404.

Para a CSP valer, o build de produção desliga o `inlineCritical` dos estilos (ele gera um `onload="..."` inline, que a política bloqueia): `optimization.styles.inlineCritical: false` no `angular.json`.

O serviço `spa` do compose (profile `prod-like`, `http://localhost:4300`) constrói e serve isso. A suíte `e2e/tests/security` confere os cabeçalhos **e** que o navegador de verdade bloqueia script inline injetado, `setTimeout` com string, handler `onerror=`, script de outra origem e `iframe`.

## Consequências

- O E2E passa a exigir o `spa` no ar (a espera do ambiente inclui `:4300`).
- A origem da API no `connect-src` é **dinâmica**: o container recebe a origem da API por variável de ambiente (veja o serviço `spa` em `docker-compose.yml` e o `.env.example`) e o nginx gera o cabeçalho ao iniciar. O valor é validado antes (`docker/nginx/19-validate-api-origin.sh`): precisa ser só esquema + host + porta opcional, sem caminho, espaço, aspas nem `;`. Valor ausente ou malformado **derruba o container** (falha fechada), em vez de enfraquecer a política em silêncio. `bash tools/check_spa_csp.sh` prova isso com valores válidos e inválidos.
- URL da API em tempo de execução: o container escreve `/config.json` (`{"apiUrl": "<origem>/api"}`) a partir da origem já validada, e o `main.ts` o lê antes de subir o Angular (`core/config/runtime-config.ts`). O conteúdo é tratado como não confiável (só `http(s)` com host e caminho simples; senão cai na URL do build, o caso do `ng serve`). O CSP continua barrando qualquer origem não permitida (defesa em profundidade). Um mesmo build serve qualquer ambiente.
- O CORS da API aceita `localhost:4200` e `localhost:4300` (variável de ambiente com lista separada por vírgula, ver `backend/config/cors.php`), e um teste E2E prova que o `spa` consegue ler a API. Estreitar `allowed_methods`/`allowed_headers` continua pendente.
- `ng serve` continua sem cabeçalhos: é só desenvolvimento.

## Como esta decisão foi tomada

A revisão de segurança (agente `security-reviewer`) apontou a lacuna; o autor pediu para resolver antes do épico de autenticação. A IA propôs a opção 1 e escreveu os testes E2E antes da configuração.

- Para reverter: remover o serviço `spa`, os dois arquivos `docker/nginx/spa*.conf`, `docker/spa/` e a suíte `e2e/tests/security`; voltar `inlineCritical` ao padrão.
- Sinal de revisão: hospedar o app onde gerar um nonce por resposta seja barato (aí remover o `unsafe-inline` dos estilos). Sem a CSP, a proteção do token volta a depender só do lint e do escape do Angular.
