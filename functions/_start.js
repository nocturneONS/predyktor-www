// Licznik do otwarcia (26.12.2026, decyzja właściciela). Do OPEN_AT z zewnątrz widać tylko stronę /start/ pod głównym adresem; admin i redaktor wchodzą przez /login/.
// Ta sama data jest w wrangler.user-api.toml (predyktor, SITE_OPEN_AT). Zmienna SITE_OPEN_AT w projekcie Pages ma pierwszeństwo.
export const OPEN_AT = "2027-01-13T23:00:01Z"; // 14.01.2027, 00:00:01 czasu polskiego
export const COOKIE = "owl-gate", PASS_DAYS = 14;
export const openAt = (env) => Date.parse(env?.SITE_OPEN_AT || "") || Date.parse(OPEN_AT);
export const isClosed = (env, now = Date.now()) => now < openAt(env);
const enc = new TextEncoder(), key = (secret, use) => crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, [use]);
/** Przepustka zespołu: „<koniec w ms>.<hmac>”. */
export async function makePass(secret, exp) {
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", await key(secret, "sign"), enc.encode("owl-gate:" + exp)));
  return exp + "." + [...sig].map((b) => b.toString(16).padStart(2, "0")).join("");
}
export const readPass = (request) => new RegExp("(?:^|;\\s*)" + COOKIE + "=(\\d{13}\\.[0-9a-f]{64})(?:;|$)").exec(request.headers.get("cookie") || "")?.[1] || null;
export async function hasPass(request, env, now = Date.now()) {
  const pass = readPass(request); if (!pass || !env?.GATE_SECRET) return false;
  const [exp, sig] = pass.split("."); if (Number(exp) < now) return false;
  return crypto.subtle.verify("HMAC", await key(env.GATE_SECRET, "verify"), Uint8Array.from(sig.match(/../g), (h) => parseInt(h, 16)), enc.encode("owl-gate:" + exp));
}
/** Co widać bez przepustki poza licznikiem: logowanie, regulamin, polityka prywatności i pliki tych stron. */
export const PUBLIC_WHEN_CLOSED = /^\/(?:(?:[a-z]{2}\/)?(?:login|terms|privacy)\/?|(?:[a-z]{2}\/)?src\/(?:login|owl-eyes|page-transition|stats|countdown|waitlist)\.(?:js|css)|assets\/(?:favicon\.svg|favicon-32\.png|apple-touch-icon\.png|owltips-mail\.png|owltips-logo-[a-z-]+\.svg|(?:start|login)-stadium\.webp|login-page(?:-dark)?\.webp|arena-[a-z0-9]+\.webp)|robots\.txt|favicon\.ico|sitemap\.xml|gate)$/;
/** Nagłówek, z którym serwer strony pobiera newsy dla zespołu przed otwarciem. */
export const gateHeaders = (request) => { const pass = readPass(request); return pass ? { "x-owl-gate": pass } : {}; };
