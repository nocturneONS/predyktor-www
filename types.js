"use strict";

function buildTypeRows(predictions, allocations) {
  const rows = [];
  const strategyKeys = ["hera", "hades", "zeus"];
  for (const match of Array.isArray(predictions) ? predictions : []) {
    if (!match || match.status === "settled") continue;
    const picks = allocations && allocations[String(match.id)] || {};
    for (const key of strategyKeys) {
      const pick = picks[key];
      if (!pick) continue;
      const odds = Number(pick.odds);
      if (!(odds > 1) || !Number.isFinite(odds)) continue;
      const kickoff = new Date(match.kickoff_utc);
      const valid = Number.isFinite(kickoff.getTime());
      const date = valid
        ? new Intl.DateTimeFormat("pl-PL", { timeZone: "Europe/Warsaw", day: "2-digit", month: "short" }).format(kickoff)
        : "Termin nieznany";
      const time = valid
        ? new Intl.DateTimeFormat("pl-PL", { timeZone: "Europe/Warsaw", hour: "2-digit", minute: "2-digit" }).format(kickoff)
        : "";
      const side = match.model_favorite_side === "B" ? "B" : "A";
      const player = side === "A" ? match.player_a : match.player_b;
      const fallbackSelection = key === "hades"
        ? "Powyżej 2,5 seta"
        : key === "zeus"
          ? (player || "Faworyt modelu") + " 2:0"
          : (player || "Faworyt modelu") + " · zwycięstwo";
      rows.push({
        key, match, odds, date, time,
        selection: String(pick.selection || fallbackSelection),
        oddsSource: String(pick.oddsSource || match.odds_bookmaker || "").toLowerCase()
      });
    }
  }
  rows.sort((a, b) => {
    const left = new Date(a.match.kickoff_utc).getTime();
    const right = new Date(b.match.kickoff_utc).getTime();
    return (Number.isFinite(left) ? left : Infinity) - (Number.isFinite(right) ? right : Infinity);
  });
  return rows;
}

if (typeof module !== "undefined" && module.exports) module.exports = { buildTypeRows };
