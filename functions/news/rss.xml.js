// Dawny adres kanału RSS.
import { redirect } from "../_news.js";
export const onRequestGet = () => redirect("/pl/news/rss.xml", 301);
