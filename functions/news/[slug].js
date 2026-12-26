// Adres bez języka: przenosi do wersji wybranej ręcznie albo według kraju (etap 3, 26.12.2026).
import { newsUrl } from "../_post.js";
import { pickLang, redirect } from "../_news.js";
export const onRequestGet = ({ request, params }) => { const res = redirect(newsUrl(pickLang(request), encodeURIComponent(String(params.slug || ""))) + new URL(request.url).search); res.headers.set("vary", "Cookie, Accept-Language"); return res; };
