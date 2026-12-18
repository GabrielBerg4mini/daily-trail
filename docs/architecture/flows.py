#!/usr/bin/env python3
"""Gera os mapas de fluxo do TrilhaDiária (SVG + PNG) nesta pasta.

Uso:  python3 docs/architecture/flows.py
Edite as caixas e setas abaixo e rode de novo. O kit fica em ../../../_diagramas/.
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "..", "..", "_diagramas"))
from draw_kit import Flow, GREEN, RED  # noqa: E402

OUT = os.path.join(HERE, "flows")


def fluxo_1_marcar():
    f = Flow("Fluxo 1 · Marcar hábito",
             "Atualização otimista: a tela muda na hora e só reverte se a API recusar (RN-01 a RN-05).",
             width=1600, height=740)
    f.group(510, 190, 850, 170, "Angular · estado otimista")
    f.node("user", "actor", 50, 220, "Usuária", "toca no card do hábito", "user", w=230)
    f.node("ui", "front", 540, 220, "Tela Hoje", "habit-card", "monitor")
    f.node("store", "state", 1030, 220, "Store NgRx", "reducer + effect", "layers", w=290)
    f.node("api", "api", 1030, 500, "API Laravel", "HabitLogController", "server", w=290)
    f.node("db", "db", 500, 500, "MySQL", "habit_logs · único (habit_id, date)", "database")
    f.edge("user", "ui", "1. toca no card")
    f.edge("ui", "store", "2. dispatch")
    f.edge("store", "api", "3. PUT /habits/{id}/logs/{date}", route="v", dx=-120, ly=-8)
    f.edge("api", "db", "4. firstOrCreate", route="hr")
    f.edge("api", "store", "5. 200 {done, streak}", route="v", dx=90, ly=44, color=GREEN)
    f.edge("store", "ui", "6. erro → toggleReverted + toast", route="n", depth=55, color=RED)
    f.text(1030, 640, "Policy → 7 dias → hábito ativo → dia esperado", 17)
    f.text(500, 640, "Índice único garante a RN-01 (duas abas).", 17)
    f.save(os.path.join(OUT, "1-mark-habit"))


def fluxo_2_hoje():
    f = Flow("Fluxo 2 · Carregar a tela Hoje",
             "A API calcula as sequências (streak); o front só exibe o que vem pronto.",
             width=1600, height=920)
    f.group(510, 190, 850, 170, "Angular · selectors derivam a tela")
    f.node("user", "actor", 50, 220, "Usuária", "abre /hoje", "user", w=230)
    f.node("page", "front", 540, 220, "Página Hoje", "anel + lista", "monitor")
    f.node("store", "state", 1030, 220, "Store NgRx", "loadToday", "layers", w=290)
    f.node("api", "api", 1030, 500, "API Laravel", "TodayController", "server", w=290)
    f.node("db", "db", 500, 500, "MySQL", "habits + habit_logs", "database")
    f.node("calc", "logic", 1030, 700, "StreakCalculator", "classe pura, sem banco", "cpu", w=290)
    f.edge("user", "page", "1. abre /hoje")
    f.edge("page", "store", "2. dispatch")
    f.edge("store", "api", "3. GET /today?date=", route="v", dx=-120, ly=-8)
    f.edge("api", "db", "4. 2 queries", route="hr")
    f.edge("api", "calc", "5. streaks em memória", route="v")
    f.edge("api", "store", "6. 200 {progress, items}", route="v", dx=90, ly=44, color=GREEN)
    f.edge("store", "page", "7. selectTodayHabits", route="n", depth=55)
    f.text(500, 640, "Duas queries, não uma por hábito (sem N+1).", 17)
    f.text(1030, 840, "Hoje esperado e não marcado não zera a sequência.", 17)
    f.save(os.path.join(OUT, "2-load-today"))


def fluxo_3_login():
    f = Flow("Fluxo 3 · Login e sessão",
             "Token Bearer (Sanctum). O interceptor anexa o token nas chamadas seguintes.",
             width=1600, height=740)
    f.group(510, 190, 850, 170, "Angular · estado de autenticação")
    f.node("user", "actor", 50, 220, "Usuária", "e-mail e senha", "user", w=230)
    f.node("login", "front", 540, 220, "Página de login", "formulário reativo", "lock")
    f.node("store", "state", 1030, 220, "Store NgRx · auth", "token + usuário", "key-round", w=290)
    f.node("api", "api", 1030, 500, "API Laravel", "AuthController · Sanctum", "server", w=290)
    f.node("db", "db", 500, 500, "MySQL", "users · personal_access_tokens", "database")
    f.edge("user", "login", "1. envia")
    f.edge("login", "store", "2. login()")
    f.edge("store", "api", "3. POST /auth/login", route="v", dx=-120, ly=-8)
    f.edge("api", "db", "4. busca usuário", route="hr")
    f.edge("api", "store", "5. 200 {token, user}", route="v", dx=90, ly=44, color=GREEN)
    f.edge("store", "login", "6. redireciona para a rota pretendida", route="n", depth=55, color=GREEN)
    f.text(1030, 640, "422 INVALID_CREDENTIALS · 429 (5/min por e-mail + IP)", 17, color=RED)
    f.text(500, 640, "Ao recarregar: GET /auth/me (token vale 7 dias).", 17)
    f.save(os.path.join(OUT, "3-login-and-session"))


if __name__ == "__main__":
    fluxo_1_marcar()
    fluxo_2_hoje()
    fluxo_3_login()
    print("ok:", sorted(os.listdir(OUT)))
