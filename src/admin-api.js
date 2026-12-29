"use strict";
// Redakcja: wspólne narzędzia (25.12.2026, etap 1). Uprawnienia sprawdza User API przy każdym /admin/*; ten plik nie zawiera danych ani sekretów.
(() => {
  const API = "https://predyktor-user-api.psz3ola4.workers.dev";
  const ERR = { daily_limit: "Dzienny limit AI jest wykorzystany. Odnowi się o 1:00.", ai_failed: "AI nie odpowiedziało. Spróbuj jeszcze raz.", image_limit: "Dzienny limit zdjęć z AI jest wykorzystany. Odnowi się o 1:00. Możesz dodać własne zdjęcie.", image_failed: "Nie udało się zrobić zdjęcia. Spróbuj jeszcze raz.", image_rejected: "Model odrzucił ten temat. Zmień wskazówkę albo dodaj własne zdjęcie.", no_photos: "Nie ma zdjęć tej osoby lub klubu na wolnej licencji. Wybierz obraz AI albo dodaj własne zdjęcie.", no_subject: "Ten news nie dotyczy jednej osoby ani klubu. Wpisz nazwisko we wskazówce albo wybierz obraz AI.", photos_unavailable: "Wikimedia nie odpowiada. Spróbuj za chwilę albo wybierz obraz AI.", title_required: "Wpisz najpierw tytuł newsa.", ai_bad_format: "AI odpowiedziało w złym układzie. Spróbuj jeszcze raz.", ai_rejected: "AI napisało tekst, który nie przeszedł kontroli. Spróbuj jeszcze raz.", ai_not_configured: "AI jest teraz niedostępne.",
    not_enough_text: "Najpierw napisz kilka zdań treści.", slug_taken: "Taki adres ma już inny news. Zmień go.", title_length: "Tytuł musi mieć co najmniej 5 znaków.", invalid_date: "Termin musi być w ciągu najbliższych 60 dni.", archived: "News jest w archiwum. Najpierw go przywróć.", item_not_found: "Tego materiału nie ma już w kolejce. Odśwież listę.",
    match_not_available: "Mecz już się zaczął albo zniknął z oferty.", selection_not_available: "Tego zakładu nie ma już w ofercie. Wybierz mecz jeszcze raz.", match_started: "Mecz już się zaczął.", tip_not_draft: "Ten typ nie jest już szkicem. Odśwież listę.", tip_not_publishable: "Tego typu nie da się opublikować. Odśwież listę.", tip_not_correctable: "Nic się nie zmieniło albo typ jest już rozliczony." };
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const date = (v, o) => { const t = Date.parse(v || ""); return Number.isFinite(t) ? new Date(t).toLocaleString("pl-PL", { timeZone: "Europe/Warsaw", ...o }) : "—"; };
  async function call(path, options = {}) {
    const session = await window.PredyktorAuth?.getSession?.(); if (!session) throw Error("Sesja wygasła. Zaloguj się ponownie.");
    const headers = { accept: "application/json", authorization: "Bearer " + session.access_token, ...(options.headers || {}) };
    let body = options.body; if (body !== undefined && !(body instanceof Blob)) { headers["content-type"] = "application/json"; body = JSON.stringify(body); }
    let r; try { r = await fetch(API + path, { method: options.method || (body === undefined ? "GET" : "POST"), body, cache: "no-store", headers }); } catch { throw Error("Brak połączenia z serwerem. Sprawdź internet i spróbuj ponownie."); }
    const d = await r.json().catch(() => ({})); if (r.ok) return d;
    const code = typeof d.error === "string" ? d.error : d.error?.code || d.code, text = d.message || d.error?.message, e = Error(ERR[code] || (/[ąćęłńóśźż]|^Brakuje/i.test(text || "") ? text : "Nie udało się wykonać tej czynności (" + (code || r.status) + ").")); e.code = code; throw e;
  }
  window.OwlAdmin = { API, call, esc, $: (id) => document.getElementById(id),
    when: (v) => date(v, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }), day: (v) => date(v, { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }),
    odds: (v) => (v == null ? "—" : Number(v).toFixed(2)),
    say(el, text, error = false) { if (!el) return; el.textContent = text; el.dataset.error = String(!!error); },
    CATEGORY: { football: "Piłka nożna", tennis: "Tenis", basketball: "Koszykówka", hockey: "Hokej", f1: "Formuła 1", nfl: "NFL", esport: "E-sport" }, SPORT: { football: "Piłka nożna", tennis: "Tenis", nba: "Koszykówka", euroleague: "Euroliga", nhl: "Hokej", f1: "Formuła 1", nfl: "NFL", cs2: "E-sport" }, SPORT_CATEGORY: { tennis: "tennis", football: "football", nba: "basketball", euroleague: "basketball", nhl: "hockey", f1: "f1", nfl: "nfl", cs2: "esport" },
    ICON: { tennis: "tennis", football: "football", nba: "basketball", euroleague: "basketball", nhl: "hockey", cs2: "cs2" }, BOOK: { sts: "STS", efortuna: "Fortuna", betclic: "Betclic", superbet: "Superbet", lvbet: "LV BET", betfan: "BETFAN" },
    plain: (v) => String(v || "").toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/[\u0300-\u036f]/g, ""),
    error: (text, retry) => '<div class="empty-state ed-fail"><p>' + esc(text) + '</p><button class="button secondary" type="button" data-retry="' + retry + '">Spróbuj ponownie</button></div>',
    loading: '<div class="ed-skel" role="status" aria-label="Ładowanie"><span></span><span></span><span></span><span></span></div>' };
})();
