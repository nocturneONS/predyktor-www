// Pamięć na loga i herby drużyn (właściciel, 27.12.2026, 17:51). Obraz z serwerów Wikimedia pobiera się raz i zostaje w przeglądarce użytkownika na 30 dni,
// więc odświeżenie strony nie wysyła nowych zapytań. Na naszym serwerze nadal nie ma żadnej kopii. Ten plik nie dotyka niczego poza tymi obrazami.
const CACHE = "owltips-loga-1", KEEP = 30 * 86400e3, MAX = 400, SAVED = "x-owltips-saved";
const LOGO = /^https:\/\/(?:upload|thumb)\.wikimedia\.org\/wikipedia\/(?:commons|en)\/thumb\//;
const waiting = new Map();

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith("owltips-loga-") && name !== CACHE) await caches.delete(name);
  await self.clients.claim();
})()));

async function download(url, cache) {
  // Wikimedia ogranicza zapytania, które nie mówią, z jakiej strony są. Podajemy sam adres owltips.app, bez podstrony.
  const res = await fetch(url, { mode: "cors", credentials: "omit", referrer: self.registration.scope, referrerPolicy: "origin" });
  if (!res.ok || !/^image\//.test(res.headers.get("content-type") || "")) return res;
  const body = await res.blob();
  try {
    await cache.put(url, new Response(body, { headers: { "content-type": body.type, [SAVED]: String(Date.now()) } }));
    const keys = await cache.keys(); for (const old of keys.slice(0, Math.max(0, keys.length - MAX))) await cache.delete(old);
  } catch { /* brak miejsca: obraz i tak się pokaże */ }
  return new Response(body, { headers: { "content-type": body.type } });
}
async function logo(request) {
  let cache; try { cache = await caches.open(CACHE); } catch { return fetch(request); }
  const hit = await cache.match(request.url);
  if (hit && Date.now() - Number(hit.headers.get(SAVED)) < KEEP) return hit;
  // To samo logo w kilku miejscach strony to jedno pobranie.
  if (!waiting.has(request.url)) waiting.set(request.url, download(request.url, cache).finally(() => waiting.delete(request.url)));
  try { const res = await waiting.get(request.url); return res.ok || !hit ? res.clone() : hit; }
  catch (error) { if (hit) return hit; throw error; }
}
self.addEventListener("fetch", (e) => { if (e.request.method === "GET" && LOGO.test(e.request.url)) e.respondWith(logo(e.request)); });
