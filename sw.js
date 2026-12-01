/**
 * Haklar - çevrimdışı kullanım (service worker).
 *
 * Kurulumda sayfalar, betikler ve content/ altındaki JSON dosyaları önbelleğe alınır (~1,2 MB).
 * Strateji "önce ağ": çevrimiçiyken her zaman güncel dosya gelir ve önbellek tazelenir;
 * ağ yoksa son başarılı kopya gösterilir. Böylece sözleşme listesi ve rakamlar internet olmadan da
 * açılır, ama çevrimiçi kullanıcı asla eski veri görmez.
 *
 * PRECACHE listesi tests/offline.test.mjs ile assets/ ve content/ klasörlerine karşı denetlenir.
 */
const CACHE = "haklar-v1";
const PRECACHE = [
  "./",
  "index.html",
  "collective-agreements.html",
  "manifest.webmanifest",
  "icons/icon.svg",
  "assets/styles.css",
  "assets/common.js",
  "assets/semantic.js",
  "assets/search-retriever.js",
  "assets/kv-facts.js",
  "assets/tax-section.js",
  "assets/app.js",
  "assets/catalog.js",
  "content/app-info.json",
  "content/bs.json",
  "content/card-icons.json",
  "content/card-meta.json",
  "content/catalog-ui.json",
  "content/collective-agreements.json",
  "content/concepts.json",
  "content/de.json",
  "content/employer-kv.json",
  "content/en.json",
  "content/fa.json",
  "content/ar.json",
  "content/de-simple.json",
  "content/sk.json",
  "content/bg.json",
  "content/uk.json",
  "content/pl.json",
  "content/sq.json",
  "content/hr.json",
  "content/hu.json",
  "content/income-tax-current.json",
  "content/job-aliases.json",
  "content/kv-facts-ui.json",
  "content/kv-facts.json",
  "content/pay-ui.json",
  "content/ro.json",
  "content/search-index.json",
  "content/shared-ui.json",
  "content/sl.json",
  "content/sr.json",
  "content/topic-concepts.json",
  "content/tr.json"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      // Tek bir dosya başarısız olsa bile kurulum sürsün (kısmi çevrimdışı destek, hiç yoktan iyidir).
      .then((cache) => Promise.allSettled(PRECACHE.map((path) => cache.add(new Request(path, { cache: "reload" })))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // dış bağlantılar (WKO, GPA, GitHub) önbelleğe alınmaz

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok && response.type === "basic") {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(request, { ignoreSearch: true });
        if (cached) return cached;
        // Bilinmeyen bir sayfa adresi çevrimdışıysa ana sayfayı göster.
        if (request.mode === "navigate") return (await caches.match("index.html")) || Response.error();
        return Response.error();
      })
  );
});
