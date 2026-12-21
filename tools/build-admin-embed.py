#!/usr/bin/env python3
"""Buduje src/admin-embed.css z admin.css: panel admina osadzony w platformie OwlTips.

- każdy selektor zawężony do #admin-view (body i :root → #admin-view),
- ciemne kolory zaszyte w admin.css zamienione na zmienne motywu platformy (jasny i ciemny),
- usunięte reguły pełnoekranowego układu panelu (własny pasek boczny i logowanie).
Uruchom po każdej zmianie admin.css:  python3 tools/build-admin-embed.py   (wymaga: pip install tinycss2)
"""
import re, sys, pathlib
import tinycss2

ROOT = pathlib.Path(__file__).resolve().parent.parent
SCOPE = "#admin-view"
COLORS = {
  # tła: strona, karta, pola, zagnieżdżone powierzchnie
  "#0b1220": "var(--bg)", "#0e1929": "var(--bg)", "#0f172a": "var(--bg)",
  "#111c2e": "var(--card)", "#0b1524": "var(--card)", "#0d1726": "var(--card)",
  "#101b2c": "var(--hover)", "#0d1828": "var(--hover)", "#14243a": "var(--hover)", "#17243a": "var(--hover)",
  "#1b2b44": "var(--hover)", "#20334d": "var(--hover)", "#1a2c45": "var(--card)",
  "#071324": "var(--brand-ink)",
  # linie
  "#26364e": "var(--line)", "#29364b": "var(--line)", "#334155": "var(--line)", "#395579": "var(--line)", "#343944": "var(--line)",
  # tekst
  "#e7edf7": "var(--text)", "#e5e7eb": "var(--text)", "#d2dbea": "var(--text)", "#c5d1e2": "var(--text)", "#b9c9df": "var(--text)",
  "#91a1b8": "var(--muted)", "#9eacc1": "var(--muted)", "#aab8cb": "var(--muted)", "#aab6c8": "var(--muted)", "#a9bddb": "var(--muted)",
  "#7286a4": "var(--dim)", "#7d90ac": "var(--dim)", "#94a3b8": "var(--muted)", "#9299a6": "var(--muted)",
  # akcenty
  "#77a7ff": "var(--focus)", "#76a8ff": "var(--focus)", "#3f70bd": "var(--focus)", "#a8c8ff": "var(--text)", "#b9d8ff": "var(--text)",
  "#3978d7": "var(--pill-on)",
  "#43c69a": "var(--up)", "#6fe0b4": "var(--up)", "#173a2e": "var(--up-bg)",
  "#ed7777": "var(--down)", "#e6b45e": "var(--amber)", "#efc477": "var(--amber)", "#3a2e1d": "var(--amber-bg)",
}
# Reguły układu samodzielnej strony, których w platformie nie potrzebujemy.
DROP = re.compile(r"^(\*|html|button,input,select|\.admin-shell|\.sidebar|\.brand|\.brand-mark|\.brand b|\.brand small|\.sidebar-caption|#admin-nav|\.nav-item|\.sidebar-bottom|\.connection-dot|\.login-panel|\.main|\.toast|\.toast\.error)(\b|$)")

def scope_selector(sel: str) -> str:
    out = []
    for part in sel.split(","):
        p = part.strip()
        if not p: continue
        if p in (":root", "body"): out.append(SCOPE)
        elif p.startswith(":root") or p.startswith("body"): out.append(SCOPE + p.split(" ", 1)[1:][0:1] and SCOPE + " " + p.split(" ", 1)[1] or SCOPE)
        else: out.append(SCOPE + " " + p)
    return ",".join(out)

def recolor(text: str) -> str:
    def rep(m):
        h = m.group(0).lower()
        return COLORS.get(h, m.group(0))
    text = re.sub(r"#[0-9a-fA-F]{6}\b|#0007\b", rep, text)
    text = re.sub(r"color:\s*#fff\b", "color:var(--pill-on-text)", text)
    return text

def rules(nodes, depth=0):
    out = []
    for r in nodes:
        if r.type == "qualified-rule":
            sel = tinycss2.serialize(r.prelude).strip()
            body = tinycss2.serialize(r.content).strip()
            if sel == ":root":
                continue  # zmienne panelu zastępuje mapowanie na zmienne platformy (niżej)
            kept = [s.strip() for s in sel.split(",") if not DROP.match(s.strip())]
            if not kept: continue
            out.append(scope_selector(",".join(kept)) + "{" + recolor(body) + "}")
        elif r.type == "at-rule" and r.lower_at_keyword == "media":
            inner = rules(tinycss2.parse_rule_list(r.content, skip_comments=True, skip_whitespace=True), depth + 1)
            if inner: out.append("@media " + tinycss2.serialize(r.prelude).strip() + "{" + "".join(inner) + "}")
    return out

src = (ROOT / "admin.css").read_text()
parsed = tinycss2.parse_stylesheet(src, skip_comments=True, skip_whitespace=True)
head = f"""/* WYGENEROWANE przez tools/build-admin-embed.py z admin.css — nie edytuj ręcznie. */
{SCOPE}{{--surface:var(--card);--surface-2:var(--hover);--accent:var(--focus);--green:var(--up);--red:var(--down);--amber:#b45309;--amber-bg:#fef3c7;color:var(--text);font-size:14px}}
:root[data-theme=dark] {SCOPE}{{--amber:#e6b45e;--amber-bg:#3a2e1d}}
"""
tail = f"""
/* Osadzenie w platformie: bez własnego paska bocznego, logowania i wylogowania panelu. */
{SCOPE} .admin-shell{{display:block}}
{SCOPE} main.main{{padding:0;min-width:0}}
{SCOPE} .admin-shell>.sidebar,{SCOPE} #login-panel,{SCOPE} #logout-button,{SCOPE} #admin-email,{SCOPE} .topbar .eyebrow{{display:none!important}}
{SCOPE} .topbar{{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin:0 0 18px;padding:0 0 14px;border-bottom:1px solid var(--line)}}
{SCOPE} .topbar h1{{font-size:24px;margin:0;letter-spacing:-.01em}}
{SCOPE} .top-actions{{display:flex;gap:8px;flex-wrap:wrap}}
{SCOPE} .button{{border:1px solid var(--line);border-radius:10px;padding:9px 14px;font-weight:600;font-size:13px;background:var(--card);color:var(--text);min-height:40px}}
{SCOPE} .button.primary{{background:var(--pill-on);border-color:var(--pill-on);color:var(--pill-on-text)}}
{SCOPE} .button.secondary{{background:var(--card);color:var(--text)}}
{SCOPE} input,{SCOPE} .select,{SCOPE} select,{SCOPE} textarea{{background:var(--card);color:var(--text);border:1px solid var(--line);border-radius:10px}}
{SCOPE} .panel,{SCOPE} .metric,{SCOPE} .review-card{{box-shadow:var(--shadow)}}
{SCOPE} .toast{{position:fixed;right:24px;bottom:24px;z-index:60;background:var(--card);color:var(--text);border:1px solid var(--line);border-radius:12px;padding:12px 16px;max-width:420px;box-shadow:0 10px 30px rgba(0,0,0,.18)}}
{SCOPE} .toast.error{{color:var(--down)}}
{SCOPE} .section-intro{{flex-wrap:wrap}}{SCOPE} .section-intro>label{{flex:none;min-width:170px}}{SCOPE} .section-intro>div{{flex:1 1 320px}}{SCOPE} .button{{white-space:nowrap}}
{SCOPE} .view{{display:none}}{SCOPE} .view.active{{display:block}}
/* Zwarte menu: zakładki funkcji w grupie (Typy, Zawodnicy, Mecze); Przegląd bez pozycji w menu. */
{SCOPE} .admin-tabs{{display:flex;gap:4px;flex-wrap:wrap;margin:0 0 16px;padding:4px;border:1px solid var(--line);border-radius:12px;width:max-content;max-width:100%}}
{SCOPE} .admin-tabs[hidden],{SCOPE} #view-overview{{display:none!important}}
{SCOPE} .admin-tabs a{{display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:6px 14px;border-radius:9px;font-size:13.5px;font-weight:600;color:var(--muted);text-decoration:none}}
{SCOPE} .admin-tabs a:hover{{color:var(--text)}}
{SCOPE} .admin-tabs a[aria-current=page]{{background:var(--pill-on);color:var(--pill-on-text)}}
{SCOPE} .admin-tabs .count{{font-size:11px;font-weight:700;padding:1px 6px;border-radius:999px;background:var(--hover);color:var(--text)}}
"""
out = head + "\n".join(rules(parsed)) + tail
(ROOT / "src" / "admin-embed.css").write_text(out)
left = sorted(set(re.findall(r"#[0-9a-fA-F]{6}\b", "\n".join(rules(parsed)))))
print("written", len(out), "bytes; unmapped colors:", left)
