// /<język>/news i ?page=N: wszystkie newsy. Filtrowanie i następne strony przeglądarka dokłada na miejscu (src/platform-v3.js, setNews).
import { newsList } from "../../_news.js";
export const onRequestGet = ({ params, env, request, next }) => newsList({ params, env, request, next });
