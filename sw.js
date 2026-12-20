/* منهاج — service worker
   - قشرة التطبيق بتتخزن عند التثبيت
   - صفحات اتفتحت قبل كده بتتخزن لما تكون من نفس الأصل
   - طلبات الـ API ما بتتخزنش أبدًا (بيانات المستأجر ما تتخزنش على الجهاز)
*/
const VERSION = "mnhj-v1";
const SHELL = ["./", "./learn/", "./offline/", "./manifest.webmanifest"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;          // ممنوع كاش لأي أصل تاني
  if (url.pathname.includes("/api/")) return;               // بيانات المستأجر ما تتخزنش

  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put(req, copy));
        return res;
      }).catch(() => caches.match(req).then((hit) => hit || caches.match("./offline/")))
    );
    return;
  }

  if (url.pathname.includes("/_next/static/") || /\.(png|woff2|css|js|webmanifest)$/.test(url.pathname)) {
    e.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put(req, copy));
        return res;
      }))
    );
  }
});
