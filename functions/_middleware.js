// 22.12.2026: cały serwis bez indeksowania — nagłówek na każdej odpowiedzi (pliki statyczne i strony wpisów).
export async function onRequest({ next }) {
  const res = await next();
  const out = new Response(res.body, res);
  out.headers.set("X-Robots-Tag", "noindex, nofollow");
  return out;
}
