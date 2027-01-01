# 05 · Arquitetura do Back (Laravel + MySQL + Docker)

> Convenções comuns aos projetos (versões, testes, token, limites de taxa, logs, CI): [`../CONVENTIONS.md`](../CONVENTIONS.md). Decisões deste projeto: [`adr/`](adr/).

## 1. Camadas

```
HTTP (routes/api.php)
  → Controller (fino: recebe, delega, responde)
     → FormRequest (validação e autorização básica)
     → Policy (posse do recurso)
     → Action/Service (regra de negócio)
         → Models/Eloquent (persistência)
     → API Resource (formato da resposta)
```

Pastas sugeridas:

```
app/
  Actions/Habits/        # CreateHabit, ToggleHabitLog...
  Services/Streak/       # StreakCalculator (puro, sem banco → fácil de testar)
  Http/Controllers/Api/
  Http/Requests/
  Http/Resources/
  Models/
  Policies/
  Support/ScheduleChecker  # "o hábito é esperado nesta data?"
```

Princípio: **regra de streak e "dia esperado" ficam em classes puras** (recebem arrays/coleções e datas, devolvem números) para testar sem banco.

## 2. Banco de dados (MySQL 8)

### `users`
Migration: T-020.

| Coluna | Tipo | Observação |
|---|---|---|
| id | bigint PK | |
| name | varchar(100) | |
| email | varchar(190) | único |
| password | varchar | hash |
| timezone | varchar(64) | padrão `America/Sao_Paulo` |
| timestamps | | |

### `habits`
Migration: T-030.

| Coluna | Tipo | Observação |
|---|---|---|
| id | bigint PK | |
| user_id | FK → users | `ON DELETE CASCADE`, índice |
| name | varchar(60) | |
| color | enum(`coral`,`mustard`,`olive`,`teal`,`blue`,`lilac`) | |
| icon | varchar(30) | uma das 12 chaves |
| weekdays | json | array de inteiros ISO 1..7 (1 = segunda). Todos os dias = `[1,2,3,4,5,6,7]` |
| archived_at | timestamp null | |
| timestamps | | |

Índice composto `(user_id, archived_at)`.

### `habit_logs`
Migration: T-042.

| Coluna | Tipo | Observação |
|---|---|---|
| id | bigint PK | |
| habit_id | FK → habits | `ON DELETE CASCADE` |
| date | date | |
| created_at | timestamp | |

**Único** `(habit_id, date)`. Índice `(habit_id, date)` já cobre consultas por intervalo.

### `personal_access_tokens`
Migration: T-003 (publicada pelo Sanctum). Token pessoal com `expires_at`: expiração configurada em `expiration` = 10080 min (**7 dias**, C-03); logout revoga o token atual.

## 3. Endpoints → classes

Limites de taxa (C-04): `login` 5/min por e-mail + IP; `register` 5/min por IP; demais rotas autenticadas 60/min por usuário (`throttle:api`). Excedido: 429 `TOO_MANY_REQUESTS` com cabeçalho `Retry-After`.

| Endpoint | Controller/Action | Limite | Observações |
|---|---|---|---|
| `POST /auth/register` | `AuthController@register` | `throttle:register` (5/min por IP) | cria usuário + token (válido por 7 dias) |
| `POST /auth/login` | `AuthController@login` | `throttle:login` (5/min por e-mail + IP) | credencial errada: 422 `INVALID_CREDENTIALS` |
| `POST /auth/logout` | `AuthController@logout` | 60/min | revoga token atual |
| `GET /auth/me` | `AuthController@me` | 60/min | |
| `GET /habits` | `HabitController@index` | 60/min | `?archived=true` |
| `POST /habits` | `HabitController@store` | 60/min | `HabitRequest` (o mesmo no `PUT`: dono checado antes da validação) |
| `PUT /habits/{habit}` | `HabitController@update` | 60/min | Policy `update`; última escrita vence (C-09) |
| `PATCH /habits/{habit}/archive` | `HabitController@archive` | 60/min | Policy `update` |
| `PATCH /habits/{habit}/unarchive` | `HabitController@unarchive` | 60/min | Policy `update` |
| `DELETE /habits/{habit}` | `HabitController@destroy` | 60/min | Policy `delete`; apaga os registros (cascata) |
| `PUT /habits/{habit}/logs/{date}` | `HabitLogController@mark` | 60/min | idempotente (`firstOrCreate`) |
| `DELETE /habits/{habit}/logs/{date}` | `HabitLogController@unmark` | 60/min | idempotente |
| `GET /today?date=` | `TodayController` | 60/min | hábitos esperados + `done` + streak |
| `GET /week?start=` | `WeekController` | 60/min | grade 7 dias; `start` deve ser segunda-feira e não posterior à semana atual (422 `VALIDATION_ERROR`) |
| `GET /stats` | `StatsController` | 60/min | |

Regras no `HabitLogController` (via Action `MarkHabitLog`):
1. Policy: o hábito é do usuário? Senão 404.
2. Formato da data (`YYYY-MM-DD`) válido? Senão 422 `INVALID_DATE`.
3. Data não é futura no fuso do usuário? Senão 422 `DATE_IN_FUTURE` (RN-02).
4. Data dentro de `[hoje−7, hoje]` no fuso do usuário? Senão 422 `DATE_OUT_OF_RANGE` (RN-03).
5. Hábito ativo? Senão 422 `HABIT_ARCHIVED` (RN-05).
6. Dia esperado? Senão 422 `DAY_NOT_EXPECTED` (RN-04).
7. `PUT`: `firstOrCreate` (RN-01). `DELETE`: apaga se existir.

As mesmas regras, na mesma ordem, valem para o `DELETE`. A resposta traz `done` e `current_streak` (o front usa esse valor, sem recarregar `/today`).

> Os códigos de erro (`code`) estão no enum `ErrorCode` do OpenAPI (C-14). O front usa o `code`, nunca o texto, para decidir o comportamento.

## 4. Erros e padronização

Formato único (em `bootstrap/app.php`/exception handler):

```json
{ "message": "texto legível", "code": "VALIDATION_ERROR", "errors": { "campo": ["mensagem"] } }
```

Status e códigos (todos no enum `ErrorCode`): 401 `UNAUTHENTICATED` (sem token, token expirado ou revogado); 404 `NOT_FOUND` (inexistente ou de outro usuário); 422 `VALIDATION_ERROR`, `INVALID_CREDENTIALS` e, na marcação, `INVALID_DATE`, `DATE_IN_FUTURE`, `DATE_OUT_OF_RANGE`, `HABIT_ARCHIVED`, `DAY_NOT_EXPECTED`; 429 `TOO_MANY_REQUESTS` com `Retry-After`.

## 5. Docker (sem Sail)

Serviços do `docker-compose.yml` (você escreve os arquivos; esta é a especificação):

| Serviço | Imagem/Build | Detalhes |
|---|---|---|
| `app` | build próprio (PHP-FPM, versão compatível com o Laravel instalado, C-01) | extensões `pdo_mysql`, `mbstring`, `intl`, `bcmath`; Composer; usuário não-root com UID do host (evita arquivos de root) |
| `web` | `nginx` (tag fixa, `alpine`) | proxy para `app:9000`; `root` em `public/`; cabeçalhos de segurança e CSP básico (C-03) |
| `db` | `mysql` 8.x (tag fixa, C-01) | volume nomeado para dados; variáveis `MYSQL_DATABASE/USER/PASSWORD`; `healthcheck` |
| `front` (opcional) | `node` LTS (tag fixa) | roda `ng serve --host 0.0.0.0` em dev |
| `phpmyadmin` (opcional) | | só em dev |

Pontos de atenção:
- Sem `latest`: as tags das imagens e as versões de PHP, Laravel, Angular, Node e MySQL são registradas no README do código na fundação (T-002 a T-004) e travadas por lockfiles (C-01).
- `.env` do Laravel com `DB_HOST=db`.
- `depends_on` com `condition: service_healthy` para o banco.
- Volume do código montado (bind) em dev; sem bind em build de produção.
- CORS: permitir `http://localhost:4200` em dev.
- Portas sugeridas: API `8000`, front `4200`, MySQL `3307` no host (evita conflito com MySQL local).

Aprendizado esperado: escrever `Dockerfile` e `nginx.conf` entendendo cada linha (peça à IA para explicar, depois reescreva do seu jeito).

## 6. Testes (Pest)

- **Unitários (sem banco):** `StreakCalculator`, `ScheduleChecker` com tabela de casos (data provider).
- **Feature:** cadastro/login/logout, CRUD de hábito, policies (usuário B não acessa hábito de A → 404), marcação (idempotência, datas inválidas, arquivado, dia não esperado), `GET /today` no fuso certo.
- Use `RefreshDatabase` e *factories*. Congele o tempo com `Carbon::setTestNow()`.
- Pest sobre PHPUnit (C-02). E2E opcional com Playwright (T-063).
- Rodar contra um MySQL de teste (serviço `db_test` ou banco separado), não SQLite, para evitar divergência de comportamento com JSON/datas.

## 7. Segurança (checklist)

- [ ] Hash de senha padrão do Laravel.
- [ ] Rate limit: login 5/min (e-mail + IP), cadastro 5/min (IP), demais 60/min (C-04).
- [ ] Token com expiração de 7 dias (Sanctum `expiration` = 10080) e revogado no logout (C-03).
- [ ] `fillable` explícito; nunca `$guarded = []`.
- [ ] Sem `user_id` vindo do cliente: sempre `$request->user()`.
- [ ] CORS restrito; `APP_DEBUG=false` em produção.

## 8. Desempenho

- `GET /today` e `/week`: carregue hábitos e logs do intervalo em **duas queries** (nada de query por hábito/dia). Verifique com o Telescope ou `DB::listen`.
- Índices conforme seção 2.
- Desempenho "utilizável" significa **LCP < 2 s** no Lighthouse (mobile, 4G simulada) com o seed (C-05). A latência p95 é orçamento de desenvolvimento, medida localmente (T-069), não SLO.

## 9. Observabilidade (C-06)

- Logs estruturados em JSON no `stderr`: `request_id`, rota, status e duração por requisição.
- Eventos de métrica são linhas de log com `event=<nome>` (`user_registered`, `habit_created`, `habit_marked`, `habit_unmarked`) e só o id como dado pessoal.
- Rotação diária e retenção de 14 dias em dev; sem agregador na v1. Ticket: T-068.

## 10. CI (C-07)

GitHub Actions mínimo: lint, testes do back (serviço MySQL), testes do front, `redocly lint` no `api/openapi.yaml` e build do front. Ticket: T-067.
