#!/usr/bin/env python3
"""Auditoria cruzada da documentação do TrilhaDiária.

Uso:
    python3 tools/audit_docs.py            # roda todas as checagens
    python3 tools/audit_docs.py --totais   # imprime as tabelas de totais do backlog (para colar no doc 06)

Requisitos: Python 3 (somente biblioteca padrão) + PyYAML.
Só lê arquivos dentro da pasta do projeto (inclusive o CONVENTIONS.md da raiz).
Código de saída: 0 se todas as checagens passarem, 1 se alguma falhar.
"""
import ast
import os
import re
import sys

try:
    import yaml
except ImportError:  # pragma: no cover
    print("FALHA: instale o PyYAML (pip install pyyaml)")
    sys.exit(2)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def p(*parts):
    return os.path.join(ROOT, *parts)


def read(path):
    with open(path, encoding="utf-8") as f:
        return f.read()


def rel(path):
    return os.path.relpath(path, ROOT)


def all_text_files():
    """Todos os .md, .html, .py e .yaml do projeto (PNG/SVG ficam de fora)."""
    out = []
    for base, dirs, files in os.walk(ROOT):
        dirs[:] = [d for d in dirs if d not in (".git", "node_modules", "__pycache__", "vendor")]
        if base == ROOT:
            dirs[:] = [d for d in dirs if d not in ("backend", "frontend", "e2e", ".claude")]  # código e config de agente; a auditoria é só dos docs
        for fn in files:
            if base == ROOT and fn == "CLAUDE.md":
                continue  # instruções para o agente (cita códigos ainda por criar); não é documentação do produto
            if fn.endswith((".md", ".html", ".py", ".yaml", ".yml")):
                out.append(os.path.join(base, fn))
    return sorted(out)


RESULTS = []


def check(nome, problemas):
    RESULTS.append((nome, not problemas, problemas))


def cells(line):
    return [c.strip() for c in line.strip().strip("|").split("|")]


# ---------------------------------------------------------------- backlog

def parse_backlog():
    """Devolve (tickets, texto). tickets[id] = dict(epico, tipo, est, prio, dep, texto)."""
    s = read(p("docs", "06-backlog.md"))
    tickets = {}
    ep = None
    for line in s.split("\n"):
        m = re.match(r"## Épico (\d)", line)
        if m:
            ep = int(m.group(1))
            continue
        if line.startswith("## ") and not line.startswith("## Épico"):
            ep = None
        if ep is None or not line.startswith("| T-"):
            continue
        c = cells(line)
        if ep == 1:
            tipo, est, prio, dep = "DS", int(c[2]), "P0", ""
        elif ep in (0, 6):
            tipo, est, prio, dep = c[2], int(c[3]), c[4], c[5]
        else:
            tipo, est, prio, dep = c[2], int(c[3]), "P0", c[4]
        tickets[c[0]] = dict(epico=ep, tipo=tipo, est=est, prio=prio,
                             dep=re.findall(r"T-\d{3}", dep), texto=line)
    return tickets, s


def expand_ids(texto, tickets):
    """Expande 'T-001..T-006, T-010..T-012, T-067' nos IDs que existem."""
    ids = []
    for m in re.finditer(r"T-(\d{3})(?:\.\.T-(\d{3}))?", texto):
        a = int(m.group(1))
        b = int(m.group(2)) if m.group(2) else a
        ids += [t for t in sorted(tickets) if a <= int(t[2:]) <= b]
    return ids


def parse_sprints(backlog_text, tickets):
    sprints = {}
    sec = backlog_text.split("## Roteiro por sprints", 1)[1].split("\n## ", 1)[0]
    for line in sec.split("\n"):
        if re.match(r"\| \d+ \|", line):
            c = cells(line)
            sprints[int(c[0])] = expand_ids(c[2], tickets)
    return sprints


EPICOS = {0: "Fundação", 1: "Design System", 2: "Autenticação", 3: "Hábitos (CRUD)",
          4: "Hoje e marcação", 5: "Semana e Estatísticas", 6: "Polimento e medição"}


def compute_totais(tickets, sprints):
    t = {"epico": {}}
    for d in tickets.values():
        e = t["epico"].setdefault(d["epico"], dict(n=0, h=0, P0=0, P1=0, P2=0))
        e["n"] += 1
        e["h"] += d["est"]
        e[d["prio"]] += d["est"]
    t["sprint"] = {n: (len(ids), sum(tickets[i]["est"] for i in ids)) for n, ids in sprints.items()}
    t["prio"] = {}
    for pr in ("P0", "P1", "P2"):
        ids = [i for i, d in tickets.items() if d["prio"] == pr]
        t["prio"][pr] = (len(ids), sum(tickets[i]["est"] for i in ids))
    t["total"] = (len(tickets), sum(d["est"] for d in tickets.values()))
    t["p01"] = (t["prio"]["P0"][0] + t["prio"]["P1"][0], t["prio"]["P0"][1] + t["prio"]["P1"][1])
    return t


def print_totais():
    tickets, bl = parse_backlog()
    sprints = parse_sprints(bl, tickets)
    t = compute_totais(tickets, sprints)
    print("| Épico | Tickets | Horas | P0 (h) | P1 (h) | P2 (h) |")
    print("|---|---|---|---|---|---|")
    for e in sorted(t["epico"]):
        d = t["epico"][e]
        print(f"| Épico {e} · {EPICOS[e]} | {d['n']} | {d['h']} | {d['P0']} | {d['P1']} | {d['P2']} |")
    print()
    print("| Sprint | Tickets | Horas |")
    print("|---|---|---|")
    for n in sorted(t["sprint"]):
        print(f"| Sprint {n} | {t['sprint'][n][0]} | {t['sprint'][n][1]} |")
    print(f"| Soma dos sprints | {sum(v[0] for v in t['sprint'].values())} | "
          f"{sum(v[1] for v in t['sprint'].values())} |")
    print()
    print("| Prioridade | Tickets | Horas |")
    print("|---|---|---|")
    for pr in ("P0", "P1", "P2"):
        print(f"| {pr} | {t['prio'][pr][0]} | {t['prio'][pr][1]} |")
    print(f"| P0 + P1 | {t['p01'][0]} | {t['p01'][1]} |")
    print(f"| Total | {t['total'][0]} | {t['total'][1]} |")


# ---------------------------------------------------------------- OpenAPI

def resolve(doc, ref):
    node = doc
    for part in ref[2:].split("/"):
        node = node[part]
    return node


def walk(node):
    if isinstance(node, dict):
        yield node
        for v in node.values():
            yield from walk(v)
    elif isinstance(node, list):
        for v in node:
            yield from walk(v)


def checks_openapi():
    try:
        doc = yaml.safe_load(read(p("api", "openapi.yaml")))
    except Exception as e:  # noqa: BLE001
        check("OpenAPI carrega como YAML", [str(e)])
        return None
    check("OpenAPI carrega como YAML", [])

    bad = []
    for n in walk(doc):
        if isinstance(n.get("$ref"), str):
            try:
                resolve(doc, n["$ref"])
            except Exception:  # noqa: BLE001
                bad.append(n["$ref"])
    check("OpenAPI: todo $ref resolve", bad)

    schemas = doc["components"]["schemas"]
    enum = schemas.get("ErrorCode", {}).get("enum", [])
    ok = bool(enum) and schemas["Error"]["properties"]["code"].get("$ref") == "#/components/schemas/ErrorCode"
    check("OpenAPI: enum ErrorCode existe e o schema Error o usa", [] if ok else ["ErrorCode ausente ou não usado"])

    bad = []
    for n in walk(doc):
        for key in ("example", "value"):
            v = n.get(key)
            if isinstance(v, dict) and "code" in v and v["code"] not in enum:
                bad.append(v["code"])
    check("OpenAPI: todo `code` de exemplo está no enum", bad)

    ex = doc["components"]["responses"].get("MarkingRuleError", {}).get("content", {}) \
        .get("application/json", {}).get("examples", {})
    codigos = {v["value"]["code"] for v in ex.values()}
    esperados = {"INVALID_DATE", "DATE_IN_FUTURE", "DATE_OUT_OF_RANGE", "HABIT_ARCHIVED", "DAY_NOT_EXPECTED"}
    check("OpenAPI: exemplos dos 422 de marcação cobrem os 5 códigos",
          [] if codigos == esperados else [f"diferença: {sorted(esperados ^ codigos)}"])

    bad = []
    for path, item in doc["paths"].items():
        for met, op in item.items():
            if met not in ("get", "post", "put", "patch", "delete"):
                continue
            r = op.get("responses", {})
            if "429" not in r:
                bad.append(f"{met.upper()} {path} sem 429")
            if op.get("security") != [] and "401" not in r:
                bad.append(f"{met.upper()} {path} sem 401")
    check("OpenAPI: 429 em todas as rotas e 401 nas autenticadas (C-04)", bad)

    desc = doc["info"]["description"]
    ok = all(x in desc for x in ("7 days", "10080", "5/min", "60/min"))
    check("OpenAPI: documenta expiração de 7 dias (C-03) e limites 5/5/60 (C-04)",
          [] if ok else ["descrição sem 7 days/10080/5/min/60/min"])
    return doc, enum


def endpoints_do_openapi(doc):
    out = set()
    for path, item in doc["paths"].items():
        for met in item:
            if met in ("get", "post", "put", "patch", "delete"):
                out.add((met.upper(), re.sub(r"\{[^}]+\}", "{}", "/" + path.strip("/"))))
    return out


def check_endpoints_doc05(doc):
    s = read(p("docs", "05-backend-architecture.md"))
    sec = s.split("## 3. Endpoints", 1)[1].split("\n## ", 1)[0]
    got = set()
    for line in sec.split("\n"):
        m = re.match(r"\| `([A-Z]+) ([^`?]+)", line)
        if m:
            got.add((m.group(1), re.sub(r"\{[^}]+\}", "{}", m.group(2))))
    want = endpoints_do_openapi(doc)
    prob = [f"só no OpenAPI: {a} {b}" for a, b in sorted(want - got)]
    prob += [f"só no doc 05: {a} {b}" for a, b in sorted(got - want)]
    check("Endpoints do doc 05 == OpenAPI (método + path)", prob)

    n = len(want)
    m = re.search(r"(\d+) operações", read(p("docs", "SPEC.md")))
    check("SPEC cita a quantidade correta de operações do OpenAPI",
          [] if m and int(m.group(1)) == n else [f"SPEC diz {m.group(1) if m else '?'}; OpenAPI tem {n}"])


# ---------------------------------------------------------------- IDs, links, mermaid

def defined_ids():
    d = {}
    s01 = read(p("docs", "01-specification.md"))
    d["RF"] = set(re.findall(r"\*\*RF-(\d+)\*\*", s01))
    d["RNF"] = set(re.findall(r"\*\*RNF-(\d+)\*\*", s01))
    d["RN"] = set(re.findall(r"^\| RN-(\d+) \|", s01, re.M))
    d["D"] = set(re.findall(r"\*\*D-(\d+)", s01))
    tickets, _ = parse_backlog()
    d["T"] = {t[2:] for t in tickets}
    d["ADR"] = set()
    adr = p("docs", "adr")
    if os.path.isdir(adr):
        for fn in os.listdir(adr):
            m = re.match(r"(\d{4})-.*\.md$", fn)
            if m:
                d["ADR"].add(m.group(1))
    conv = os.path.join(ROOT, "CONVENTIONS.md")
    if os.path.exists(conv):
        d["C"] = set(re.findall(r"^\| C-(\d+) \|", read(conv), re.M))
    else:
        d["C"] = {f"{i:02d}" for i in range(1, 15)}
    return d


def check_ids():
    d = defined_ids()
    prob = []
    pat = re.compile(r"\b(RNF|RF|RN|T|D|ADR|C)-(\d{2,4})(?:\.\.(?:\1-)?(\d{2,4}))?")
    for f in all_text_files():
        if f.endswith(("audit_docs.py", "0000-template.md")):
            continue
        for m in pat.finditer(read(f)):
            kind, a, b = m.group(1), m.group(2), m.group(3)
            if kind in ("D", "C") and len(a) != 2:
                continue
            for x in [a] + ([b] if b else []):
                if x not in d[kind]:
                    prob.append(f"{rel(f)}: {kind}-{x} não existe")
    check("Todo ID citado (RF/RN/RNF/T/D/ADR/C) existe", sorted(set(prob)))


def check_links():
    prob = []
    for f in all_text_files():
        if not f.endswith(".md"):
            continue
        txt = re.sub(r"```.*?```", "", read(f), flags=re.S)
        for m in re.finditer(r"\]\(([^)\s]+)\)", txt):
            target = m.group(1)
            if re.match(r"(https?:|mailto:|#)", target):
                continue
            target = target.split("#")[0]
            if target and not os.path.exists(os.path.normpath(os.path.join(os.path.dirname(f), target))):
                prob.append(f"{rel(f)} -> {target}")
    check("Links relativos resolvem", prob)


def check_mermaid():
    prob = []
    abre = re.compile(r"^(alt|opt|loop|par|critical|break|rect|subgraph)\b")
    for f in all_text_files():
        if not f.endswith(".md"):
            continue
        for i, bloco in enumerate(re.findall(r"```mermaid\n(.*?)```", read(f), flags=re.S), 1):
            linhas = [l.strip() for l in bloco.split("\n")]
            n_abre = sum(1 for t in linhas if abre.match(t))
            n_end = sum(1 for t in linhas if t == "end")
            if n_abre != n_end:
                prob.append(f"{rel(f)} bloco {i}: {n_abre} aberturas x {n_end} 'end'")
    check("Mermaid: alt/opt/loop/par/subgraph fechados por end", prob)


# ---------------------------------------------------------------- backlog e cobertura

def check_backlog():
    tickets, bl = parse_backlog()
    sprints = parse_sprints(bl, tickets)
    ordem = {"P0": 0, "P1": 1, "P2": 2}
    sprint_de = {}
    prob = []
    for n, ids in sprints.items():
        for i in ids:
            if i in sprint_de:
                prob.append(f"{i} em dois sprints ({sprint_de[i]} e {n})")
            sprint_de[i] = n
    for t, d in tickets.items():
        if d["prio"] != "P2" and t not in sprint_de:
            prob.append(f"{t} ({d['prio']}) fora de qualquer sprint")
        if d["prio"] == "P2" and t in sprint_de:
            prob.append(f"{t} é P2 e está no roteiro de sprints")
    check("Backlog: todo ticket P0/P1 está em exatamente um sprint (P2 fora)", prob)

    prob = []
    for t, d in tickets.items():
        for dep in d["dep"]:
            if dep not in tickets:
                prob.append(f"{t} depende de {dep}, que não existe")
                continue
            if ordem[tickets[dep]["prio"]] > ordem[d["prio"]]:
                prob.append(f"{t} ({d['prio']}) depende de {dep} ({tickets[dep]['prio']})")
            if t in sprint_de and dep in sprint_de and sprint_de[dep] > sprint_de[t]:
                prob.append(f"{t} (sprint {sprint_de[t]}) depende de {dep} (sprint {sprint_de[dep]})")
    check("Backlog: sem dependência de sprint posterior, de prioridade menor ou inexistente", prob)

    prob = []
    estado = {}

    def dfs(t, pilha):
        if estado.get(t) == 2:
            return
        if estado.get(t) == 1:
            prob.append("ciclo: " + " -> ".join(pilha + [t]))
            return
        estado[t] = 1
        for dep in tickets[t]["dep"]:
            if dep in tickets:
                dfs(dep, pilha + [t])
        estado[t] = 2

    for t in tickets:
        dfs(t, [])
    check("Backlog: sem ciclos de dependência", prob)

    tot = compute_totais(tickets, sprints)
    prob = []
    sec = bl.split("## Totais", 1)[1].split("\n## ", 1)[0] if "## Totais" in bl else ""
    if not sec:
        prob.append("seção '## Totais' ausente no doc 06")
    esperadas = []
    for e, d in tot["epico"].items():
        esperadas.append(f"| Épico {e} · {EPICOS[e]} | {d['n']} | {d['h']} | {d['P0']} | {d['P1']} | {d['P2']} |")
    for n, (q, h) in tot["sprint"].items():
        esperadas.append(f"| Sprint {n} | {q} | {h} |")
    for pr in ("P0", "P1", "P2"):
        esperadas.append(f"| {pr} | {tot['prio'][pr][0]} | {tot['prio'][pr][1]} |")
    esperadas.append(f"| P0 + P1 | {tot['p01'][0]} | {tot['p01'][1]} |")
    esperadas.append(f"| Total | {tot['total'][0]} | {tot['total'][1]} |")
    soma = (sum(v[0] for v in tot["sprint"].values()), sum(v[1] for v in tot["sprint"].values()))
    esperadas.append(f"| Soma dos sprints | {soma[0]} | {soma[1]} |")
    prob += [f"linha esperada ausente ou errada: {r}" for r in esperadas if r not in sec]
    if soma != tot["p01"]:
        prob.append(f"soma dos sprints {soma} difere de P0 + P1 {tot['p01']}")
    check("Backlog: totais por épico, sprint e prioridade batem com o recálculo", prob)

    prob = []
    h01, h_all = tot["p01"][1], tot["total"][1]
    for nome in ("README.md", os.path.join("docs", "PRD.md"), os.path.join("docs", "SPEC.md")):
        txt = read(p(nome))
        for m in re.finditer(r"Total do backlog[^\n]*", txt):
            nums = [int(x) for x in re.findall(r"(\d+) h", m.group(0))]
            if nums[:2] != [h_all, h01]:
                prob.append(f"{nome}: '{m.group(0)[:100]}' (esperado {h_all} h e {h01} h)")
        if re.search(r"~?\b(180|179|174|202) h\b", txt):
            prob.append(f"{nome}: número antigo de horas (180/179/174/202 h)")
    prd = read(p("docs", "PRD.md"))
    for n, (q, h) in tot["sprint"].items():
        m = re.search(rf"^\| {n} \|[^\n]*\| (\d+) \|[^|\n]*\|$", prd, re.M)
        if not m or int(m.group(1)) != h:
            prob.append(f"PRD seção 12: sprint {n} deveria ter {h} h")
    check("Horas no README, PRD e SPEC batem com o backlog", prob)


def check_coverage():
    d = defined_ids()
    tickets, bl = parse_backlog()
    prob = []
    for kind, titulo in (("RF", "## Cobertura RF"), ("RNF", "## Cobertura RNF")):
        if titulo not in bl:
            prob.append(f"seção '{titulo}' ausente no doc 06")
            continue
        sec = bl.split(titulo, 1)[1].split("\n## ", 1)[0]
        cobertos = set()
        for line in sec.split("\n"):
            m = re.match(rf"\| {kind}-(\d+) \|", line)
            if not m:
                continue
            ts = re.findall(r"T-\d{3}", line)
            if not ts:
                prob.append(f"{kind}-{m.group(1)} sem ticket")
            prob += [f"{kind}-{m.group(1)} cita {t}, que não existe" for t in ts if t not in tickets]
            cobertos.add(m.group(1))
        prob += [f"{kind}-{x} não está na tabela de cobertura" for x in sorted(d[kind] - cobertos)]
    check("Todo RF e todo RNF tem ticket na tabela de cobertura do doc 06", prob)

    s05 = read(p("docs", "05-backend-architecture.md"))
    tabelas = re.findall(r"^### `([a-z_]+)`", s05, re.M)
    prob = [f"nenhum ticket cita 'Migration `{tb}`'" for tb in tabelas
            if not any("igration" in t["texto"] and f"`{tb}`" in t["texto"] for t in tickets.values())]
    check(f"Toda tabela do doc 05 ({', '.join(tabelas)}) tem ticket que cria a migration", prob)


# ---------------------------------------------------------------- convenções e consistência de texto

def check_conventions(enum):
    s01 = read(p("docs", "01-specification.md"))
    s04 = read(p("docs", "04-frontend-architecture.md"))
    s05 = read(p("docs", "05-backend-architecture.md"))
    prob = []
    rnf4 = re.search(r"\*\*RNF-04\*\*[^\n]*", s01).group(0)
    prob += [f"RNF-04 sem '{x}'" for x in ("5/min", "60/min") if x not in rnf4]
    if "LCP" not in re.search(r"\*\*RNF-03\*\*[^\n]*", s01).group(0):
        prob.append("RNF-03 sem LCP (C-05)")
    if "RNF-07" not in s01:
        prob.append("RNF-07 (logs, C-06) ausente")
    if "register" not in s05 or "60/min" not in s05:
        prob.append("doc 05 sem limites de register e 60/min (C-04)")
    if "10080" not in s05 or "7 dias" not in s05:
        prob.append("doc 05 sem expiração de 7 dias / 10080 min (C-03)")
    if "localStorage" not in s04 or "bypassSecurityTrust" not in s04:
        prob.append("doc 04 sem localStorage e riscos de XSS (C-03)")
    if "Pest" not in s05 or "Jest" in s04 or "Karma" in s04 or "Pest ou PHPUnit" in s05:
        prob.append("testes: doc 05 deve dizer Pest; doc 04 não deve citar Jest/Karma (C-02)")
    check("Convenções C-02 a C-06 aplicadas nos docs 01, 04 e 05", prob)

    prob = [f"{n} não cita CONVENTIONS.md" for n in ("README.md", os.path.join("docs", "PRD.md"),
                                                    os.path.join("docs", "SPEC.md"))
            if "CONVENTIONS.md" not in read(p(n))]
    check("README, PRD e SPEC citam CONVENTIONS.md", prob)


def check_stale():
    padroes = [r"habits/today", r"PATCH/PUT", r"resposta do PATCH", r"Jest ou Karma", r"PHPUnit/Pest",
               r"Pest ou PHPUnit", r"sem corrigir aqui", r"decisão em aberto"]
    prob = []
    for f in all_text_files():
        if os.path.basename(f) in ("CORRECTIONS.md", "audit_docs.py") or os.sep + "adr" + os.sep in f:
            continue
        txt = read(f)
        prob += [f"{rel(f)}: texto antigo '{pat}'" for pat in padroes if re.search(pat, txt)]
    check("Sem textos antigos (habits/today, PATCH/PUT, Jest/Karma, 'decisão em aberto' etc.)", prob)

    prob = []
    for f in all_text_files():
        if os.path.basename(f) in ("CORRECTIONS.md", "audit_docs.py") or os.sep + "adr" + os.sep in f:
            continue
        for i, l in enumerate(read(f).split("\n"), 1):
            if "PATCH" in l and not re.search(r"archive|`PATCH`", l):
                prob.append(f"{rel(f)}:{i}: PATCH fora de archive/unarchive")
    check("PATCH só aparece em archive/unarchive", prob)


def check_codes(enum):
    """Toda palavra em caixa alta com sublinhado dos arquivos é um code do enum (ou variável de ambiente)."""
    ok_prefix = ("APP_", "DB_", "MYSQL_")
    prob = []
    for f in all_text_files():
        if os.path.basename(f) in ("audit_docs.py", "openapi.yaml", "docker-compose.yml") or f.endswith("0000-template.md"):
            continue
        txt = re.sub(r"```mermaid\nerDiagram.*?```", "", read(f), flags=re.S)  # nomes de entidades do DER
        for m in re.finditer(r"\b[A-Z]{2,}(?:_[A-Z]{2,})+\b", txt):
            tok = m.group(0)
            if tok not in enum and not tok.startswith(ok_prefix):
                prob.append(f"{rel(f)}: {tok}")
    check("Todo `code` (palavra em caixa alta com sublinhado) usado nos arquivos existe no enum ErrorCode", sorted(set(prob)))


def check_registro():
    adr = p("docs", "adr")
    arquivos = sorted(fn for fn in os.listdir(adr) if re.match(r"\d{4}-", fn) and not fn.startswith("0000"))
    prob = [] if arquivos else ["nenhum ADR numerado"]
    for fn in arquivos:
        t = read(os.path.join(adr, fn))
        prob += [f"{fn}: falta '{c}'" for c in ("**Status:**", "## Opções consideradas", "## Decisão",
                                                "## Consequências", "Para reverter") if c not in t]
        if not re.search(r"\*\*Status:\*\* (proposta|aprovad[ao]|aceita|rejeitada|substituída)", t):
            prob.append(f"{fn}: status fora do padrão")
    check("ADRs: status, alternativas, consequências e 'Para reverter' presentes", prob)

    prob = []
    cor = p("docs", "CORRECTIONS.md")
    if not os.path.exists(cor):
        prob.append("docs/CORRECTIONS.md ausente")
    else:
        t = read(cor)
        prob += [f"CORRECTIONS.md não cita o ADR {fn[:4]}" for fn in arquivos if f"ADR-{fn[:4]}" not in t
                 and f"| {fn[:4]}" not in t and f"{fn[:4]}" not in t]
        if "Auditoria final" not in t:
            prob.append("CORRECTIONS.md sem a seção 'Auditoria final'")
    check("CORRECTIONS.md existe, cita todos os ADRs e tem a seção Auditoria final", prob)

    t = read(p("docs", "diagrams", "README.md"))
    prob = [f"falta '{x}'" for x in ("Inconsistências encontradas", "Continua em aberto") if x not in t]
    check("docs/diagrams/README.md tem a seção de inconsistências e lacunas", prob)


def check_d01():
    prob = []
    for nome in (os.path.join("docs", "01-specification.md"), os.path.join("docs", "PRD.md"),
                 os.path.join("docs", "SPEC.md")):
        if not re.search(r"D-01[^\n]*decidid", read(p(nome)), re.I):
            prob.append(f"{nome}: D-01 não está marcada como decidida")
    check("D-01 decidida para a v1 (T-064 opcional) nos docs 01, PRD e SPEC", prob)


def check_readme_map():
    prob = []
    for m in re.finditer(r"`((?:docs|api|tools)/[^`]+)`", read(p("README.md"))):
        path = m.group(1).rstrip("/")
        if not os.path.exists(p(path)):
            prob.append(path)
    check("README: arquivos do mapa da documentação existem", prob)


def check_flows():
    prob = []
    try:
        ast.parse(read(p("docs", "architecture", "flows.py")))
    except SyntaxError as e:
        prob.append(str(e))
    check("flows.py tem sintaxe válida (não é executado por esta auditoria)", prob)
    prob = [n for n in re.findall(r"flows/([\w-]+\.png)", read(p("docs", "SPEC.md")))
            if not os.path.exists(p("docs", "architecture", "flows", n))]
    check("PNGs de fluxo citados na SPEC existem", prob)


def main():
    if "--totais" in sys.argv:
        print_totais()
        return 0
    r = checks_openapi()
    if r:
        doc, enum = r
        check_endpoints_doc05(doc)
        check_codes(enum)
        check_conventions(enum)
    check_ids()
    check_links()
    check_mermaid()
    check_backlog()
    check_coverage()
    check_stale()
    check_d01()
    check_readme_map()
    check_flows()
    check_registro()
    falhas = 0
    for nome, ok, prob in RESULTS:
        print(("OK     " if ok else "FALHA  ") + nome)
        for x in prob:
            print("          - " + x)
        falhas += 0 if ok else 1
    print()
    print(f"{len(RESULTS) - falhas} OK, {falhas} FALHA(S) em {len(RESULTS)} checagens")
    return 1 if falhas else 0


if __name__ == "__main__":
    sys.exit(main())
