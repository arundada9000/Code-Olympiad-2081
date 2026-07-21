// Offline copy. __LIST__ and __V__ are filled in by the build.
const V = "__V__", CORE = __CORE__, ALL = __ALL__;
const shell = "co81-" + V, kept = "co81-pages";
self.addEventListener("install", (e) => e.waitUntil(caches.open(shell).then((c) => c.addAll(CORE.map((u) => new Request(u, { cache: "reload" }))))));
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith("co81-") && k !== shell && k !== kept) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener("message", (e) => {
  if (e.data === "go") self.skipWaiting();
  if (e.data === "keep") e.waitUntil((async () => {
    const c = await caches.open(kept), port = e.ports[0]; let n = 0, ok = true;
    const todo = [...ALL];
    await Promise.all(Array.from({ length: 6 }, async () => { while (todo.length) { const u = todo.pop(); try { const r = await fetch(u); if (r.ok) await c.put(u, r); else ok = false; } catch { ok = false; } port.postMessage({ n: ++n, all: ALL.length }); } }));
    port.postMessage({ ok });
  })());
});
const find = (r) => caches.match(r, { ignoreSearch: true });
self.addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin || r.headers.has("range") || u.pathname.startsWith("/m/")) return;
  if (r.mode === "navigate") {
    // the network first, but never a blank wait: after 3 seconds a saved copy will do
    e.respondWith((async () => {
      const saved = find(u.pathname);
      const net = fetch(r).then((x) => { if (x.ok && !x.redirected) { const y = x.clone(); caches.open(kept).then((c) => c.put(u.pathname, y)); } return x; });
      const late = new Promise((k) => setTimeout(async () => { const s = await saved; if (s) k(s); }, 3000));
      try { return await Promise.race([net, late]); } catch { return (await saved) || (await find("/offline/")); }
    })());
    return;
  }
  if (u.pathname.startsWith("/a/") || u.pathname.startsWith("/f/")) { e.respondWith(find(r).then((x) => x || fetch(r).then((y) => { if (y.ok) { const z = y.clone(); caches.open(shell).then((c) => c.put(r, z)); } return y; }))); return; }
  e.respondWith(find(r).then((x) => { const net = fetch(r).then((y) => { if (y.ok) { const z = y.clone(); caches.open(kept).then((c) => c.put(r, z)); } return y; }); if (x) { net.catch(() => {}); return x; } return net; }));
});
