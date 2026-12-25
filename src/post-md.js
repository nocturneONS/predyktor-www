"use strict";
// Treść newsa (25.12.2026): ten sam zapis widzi edytor w Redakcji, podgląd i strona wpisu. render: zapis → HTML, read: edytor → zapis.
(() => {
const API = "https://predyktor-user-api.psz3ola4.workers.dev";
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
function md(src) {
  const inline = (s) => esc(s).replace(/\*\*([^*\n]{1,300})\*\*/g, "<strong>$1</strong>")
    .replace(/\[([^\]\n]{1,300})\]\((https:\/\/[^\s()]+|\/(?!\/)[^\s()]*)\)/g, (m, text, url) => '<a href="' + url + '"' + (/^(\/|https:\/\/owltips\.app(\/|$))/.test(url) ? "" : ' target="_blank" rel="noopener"') + ">" + text + "</a>").replace(/\n/g, "<br>");
  return String(src || "").replace(/\r\n?/g, "\n").replace(/^(##\s.*)\n(?!\n)/gm, "$1\n\n").split(/\n{2,}/).map((b) => b.trim()).filter(Boolean).map((b) => {
    const lines = b.split("\n"), img = /^!\[([^\]\n]*)\]\(([a-z0-9-]{3,90}-\d{10,14}\.webp)\)$/.exec(b);
    if (img) return '<figure><img src="' + API + "/news/cover/" + img[2] + '" alt="' + esc(img[1]) + '" loading="lazy"></figure>';
    if (/^##\s+/.test(b)) return "<h2>" + inline(b.replace(/^##\s+/, "")) + "</h2>";
    if (lines.every((l) => /^-\s+/.test(l))) return "<ul>" + lines.map((l) => "<li>" + inline(l.replace(/^-\s+/, "")) + "</li>").join("") + "</ul>";
    if (lines.every((l) => /^>\s?/.test(l))) return "<blockquote>" + inline(lines.map((l) => l.replace(/^>\s?/, "")).join("\n")) + "</blockquote>";
    return "<p>" + inline(b) + "</p>";
  }).join("\n");
}

/** Tekst z edytora: tylko znane znaczniki, reszta jako zwykły tekst. */
function inlineOf(node) {
  let out = "";
  for (const n of node.childNodes) {
    if (n.nodeType === 3) { out += n.data.replace(/[\u00a0\s]+/g, " "); continue; }
    if (n.nodeType !== 1) continue;
    const t = inlineOf(n), bare = t.trim(), tag = n.tagName;
    if (tag === "BR") out += "\n";
    else if ((tag === "STRONG" || tag === "B" || (tag === "SPAN" && /^(bold|[6-9]00)$/.test(n.style.fontWeight))) && bare && !bare.includes("**") && !bare.includes("\n")) out += t.replace(bare, "**" + bare + "**");
    else if (tag === "A" && bare && /^(https:\/\/|\/(?!\/))[^\s()]*$/.test(n.getAttribute("href") || "")) out += "[" + bare.replace(/[[\]\n]/g, " ") + "](" + n.getAttribute("href") + ")";
    else out += t;
  }
  return out;
}
const tidy = (s) => s.replace(/[ \t]*\n[ \t]*/g, "\n").replace(/\n{2,}/g, "\n").trim();
function read(root) {
  const out = [], loose = [], flush = () => { const t = tidy(loose.splice(0).join("")); if (t) out.push(t); };
  const block = (el) => {
    const tag = el.tagName, img = el.matches("img") ? el : tag === "FIGURE" ? el.querySelector("img") : null;
    if (img) { const name = /([a-z0-9-]{3,90}-\d{10,14}\.webp)$/.exec(img.getAttribute("src") || "")?.[1]; if (name) out.push("![" + (img.alt || "").replace(/[[\]\n]/g, " ").trim() + "](" + name + ")"); return; }
    if (tag === "UL" || tag === "OL") { const li = [...el.querySelectorAll("li")].map((x) => tidy(inlineOf(x)).replace(/\n/g, " ")).filter(Boolean); if (li.length) out.push(li.map((x) => "- " + x).join("\n")); return; }
    const t = tidy(inlineOf(el)); if (!t) return;
    out.push(/^H[1-6]$/.test(tag) ? "## " + t.replace(/\n/g, " ").replace(/\*\*/g, "") : tag === "BLOCKQUOTE" ? t.split("\n").map((l) => "> " + l).join("\n") : t);
  };
  const walk = (parent) => { for (const n of parent.childNodes) {
    if (n.nodeType === 1 && /^(P|DIV|H[1-6]|UL|OL|BLOCKQUOTE|FIGURE|IMG)$/.test(n.tagName)) { flush(); if (n.tagName === "DIV" && n.querySelector("p,div,h1,h2,h3,ul,ol,blockquote,figure")) walk(n); else block(n); }
    else if (n.nodeType === 3) loose.push(n.data.replace(/\s+/g, " ")); else if (n.nodeType === 1) { const w = document.createElement("div"); w.append(n.cloneNode(true)); loose.push(inlineOf(w)); }
  } };
  walk(root); flush();
  // Akapit zaczynający się od znaku listy lub cytatu zostaje akapitem.
  return out.join("\n\n");
}
window.OwlPost = { render: md, read };
})();
