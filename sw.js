// Dawna pamięć na loga z Wikipedii (27.12.2026). Od 31.12.2026 strona ma własne koszulki, więc ten plik tylko sprząta: kasuje zapisane loga i wyrejestrowuje się.
// Zostaje, dopóki mogą wracać przeglądarki, które mają starszą wersję; usunąć najwcześniej w marcu 2027.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith("owltips-loga-")) await caches.delete(name);
  await self.registration.unregister();
})()));
