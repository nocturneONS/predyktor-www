// /gate — wejście zespołu przed otwarciem (26.12.2026). Rolę sprawdza User API; strona dostaje tylko podpisaną przepustkę w ciasteczku.
import { API } from "./_post.js";
import { COOKIE, PASS_DAYS, isClosed, makePass } from "./_start.js";
const reply = (body, status = 200, cookie) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store", ...(cookie ? { "set-cookie": cookie } : {}) } });
export async function onRequestPost({ request, env }) {
  if (!isClosed(env)) return reply({ open: true });
  const auth = request.headers.get("authorization") || ""; if (!/^Bearer [\w.-]{20,4096}$/.test(auth)) return reply({ ok: false }, 401);
  if (!env.GATE_SECRET) return reply({ error: "gate_not_configured" }, 503);
  const r = await fetch(API + "/me", { headers: { authorization: auth, accept: "application/json" } }).catch(() => null);
  if (r?.status === 403) return reply({ ok: false });
  const p = r?.ok ? (await r.json().catch(() => null))?.profile : null; if (!p) return reply({ error: "unavailable" }, 503);
  if (p.role !== "admin" && !p.editor) return reply({ ok: false });
  const age = PASS_DAYS * 86400; return reply({ ok: true }, 200, COOKIE + "=" + await makePass(env.GATE_SECRET, Date.now() + age * 1000) + "; Path=/; Max-Age=" + age + "; HttpOnly; Secure; SameSite=Lax");
}
export const onRequestDelete = () => reply({ ok: true }, 200, COOKIE + "=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax");
