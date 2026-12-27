# ADR-0016 · API de autenticação: credenciais genéricas, enumeração no cadastro e limites

- **Status:** proposta (aplicada em 2026-12-25 por IA; aguardando revisão do autor)
- **Data:** 2026-12-25
- **Origem:** a primeira revisão de segurança (2026-12-22) pediu que o T-021 fechasse três pontos: falha de login sempre 422, limiters por e-mail + IP e por IP, e uma decisão registrada sobre revelar (ou não) se um e-mail já tem conta.

## Contexto

O doc 01 pede, no cadastro, "e-mail já usado → 422 e o campo e-mail exibe 'Este e-mail já está em uso'", e no login "mensagem genérica (não revelar qual campo)". Os dois jeitos de errar mais comuns numa API de login são: devolver 401 para senha errada (o front trataria como sessão expirada e limparia a sessão) e vazar a existência da conta por mensagem diferente ou por tempo de resposta diferente.

## Opções consideradas (enumeração de e-mail no cadastro)

1. **Aceitar a enumeração no cadastro:** 422 com erro no campo `email`, como o doc 01 especifica. Prós: boa experiência (a pessoa sabe que já tem conta); sem verificação de e-mail (fora de escopo, ADR-0011) não há alternativa que funcione sem enviar e-mail. Contras: quem testa endereços descobre quais têm conta.
2. **Resposta idêntica para e-mail novo e repetido** ("se o e-mail for válido, enviamos uma confirmação"). Prós: não revela nada. Contras: exige o fluxo de e-mail de confirmação, que está fora do escopo da v1.

## Decisão

Opção 1, **mitigada pelo limite de 5 cadastros por minuto por IP** (C-04), que torna a varredura lenta. No login não há enumeração:

- **Credencial errada, qualquer que seja o motivo, é `422 INVALID_CREDENTIALS`** com a mesma mensagem (`Invalid credentials.`) e o mesmo corpo para "e-mail não existe" e "senha errada". Nunca 401: o 401 é reservado a "sessão ausente, revogada ou expirada", que o front trata limpando a sessão.
- **Tempo igual:** para e-mail desconhecido o código ainda faz uma verificação de senha contra um hash falso (gerado uma vez por processo, com o custo configurado), para que o tempo não revele se a conta existe.
- **Limites** (`AppServiceProvider`): `login` 5/min por e-mail **em minúsculas** + IP (trocar a caixa não zera o contador; valor que não é texto conta como vazio) e `register` 5/min por IP. Tentativas válidas e inválidas contam. O 429 sai pelo contrato (`TOO_MANY_REQUESTS` com `Retry-After`).
- **E-mail em minúsculas** ao gravar e ao comparar (cadastro e login): `Ana@x.com` e `ana@x.com` são a mesma conta.
- **Token Sanctum de 7 dias** (`sanctum.expiration = 10080`); o teste confere 1 minuto antes (vale) e 1 minuto depois (401). **Logout apaga só o token usado**, não as outras sessões da pessoa.
- A resposta do usuário é uma lista explícita de campos (`UserResource`: `id`, `name`, `email`, `timezone`), para uma coluna nova nunca vazar sem querer.

## Consequências

- O front decide por `code`: `INVALID_CREDENTIALS` mostra "e-mail ou senha incorretos" no formulário; `UNAUTHENTICATED` (401) limpa a sessão e vai para `/login`.
- A varredura de e-mails no cadastro continua possível, só mais lenta (5/min por IP). Se um dia houver e-mail de confirmação, migrar para a opção 2.
- O bcrypt ignora tudo que passa de 72 bytes da senha. Por isso o contrato fixa `maxLength: 72` no cadastro e no login, e a regra `MaxBytes` conta **bytes**, não caracteres (37 "é" são 37 caracteres, mas 74 bytes). No login o limite também evita fazer hash de um corpo gigante.

## Como esta decisão foi tomada

A revisão de segurança listou os pontos; a IA propôs a opção 1 (única viável sem e-mail) e escreveu os testes (incluindo o de tempo e o de caixa do e-mail) antes do código.

- Para reverter: opção 2 exige o fluxo de e-mail de confirmação (novo ticket) e mudar o contrato do `POST /auth/register`; o resto (422 genérico, limites, minúsculas) não depende dela.
- Sinal de revisão: aparecerem varreduras de e-mail nos logs (muitos 422 `email` do mesmo IP) ou o escopo ganhar e-mail de confirmação.
