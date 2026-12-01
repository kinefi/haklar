/**
 * Haklar - ortak yardımcılar.
 * Diller, metin normalleştirme, JSON yükleme (önbellekli), dil tercihi ve dil düğmeleri.
 * Hem tarayıcıda (window.haklar) hem Node testlerinde (module.exports) kullanılabilir.
 */
(() => {
  "use strict";

  const LANGUAGES = {
    tr: { name: "Türkçe", short: "TR", html: "tr", locale: "tr-TR", error: "Türkçe içerik yüklenemedi. Sayfayı yenileyin." },
    hr: { name: "Hrvatski", short: "HR", html: "hr", locale: "hr-HR", error: "Sadržaj na hrvatskom nije moguće učitati. Osvježite stranicu." },
    sr: { name: "Srpski", short: "SR", html: "sr-Latn", locale: "sr-Latn-RS", error: "Sadržaj na srpskom nije moguće učitati. Osvežite stranicu." },
    bs: { name: "Bosanski", short: "BS", html: "bs", locale: "bs-BA", error: "Sadržaj na bosanskom nije moguće učitati. Osvježite stranicu." },
    sq: { name: "Shqip", short: "SQ", html: "sq", locale: "sq-AL", error: "Përmbajtja në shqip nuk u ngarkua. Rifresko faqen.", unreviewed: "Ky përkthim është bërë me ndihmën e makinës dhe ende nuk është kontrolluar nga një folës amtar. Në rast dyshimi, shiko versionin gjermanisht ose anglisht." },
    ro: { name: "Română", short: "RO", html: "ro", locale: "ro-RO", error: "Conținutul în română nu s-a putut încărca. Reîncărcați pagina." },
    hu: { name: "Magyar", short: "HU", html: "hu", locale: "hu-HU", error: "A magyar tartalom nem tölthető be. Frissítse az oldalt." },
    sl: { name: "Slovenščina", short: "SL", html: "sl", locale: "sl-SI", error: "Vsebine v slovenščini ni bilo mogoče naložiti. Osvežite stran." },
    sk: { name: "Slovenčina", short: "SK", html: "sk", locale: "sk-SK", error: "Obsah v slovenčine sa nepodarilo načítať. Obnov stránku.", unreviewed: "Tento preklad vznikol strojovo a ešte ho neskontroloval rodený hovoriaci. Ak si nie si istý, pozri nemeckú alebo anglickú verziu." },
    pl: { name: "Polski", short: "PL", html: "pl", locale: "pl-PL", error: "Nie udało się wczytać treści po polsku. Odśwież stronę.", unreviewed: "To tłumaczenie powstało maszynowo i nie zostało jeszcze sprawdzone przez rodzimego użytkownika języka. W razie wątpliwości zajrzyj do wersji niemieckiej lub angielskiej." },
    bg: { name: "Български", short: "BG", html: "bg", locale: "bg-BG", error: "Съдържанието на български не можа да се зареди. Презареди страницата.", unreviewed: "Този превод е машинен и още не е проверен от носител на езика. Ако се съмняваш, виж немската или английската версия." },
    uk: { name: "Українська", short: "UK", html: "uk", locale: "uk-UA", error: "Не вдалося завантажити вміст українською. Онови сторінку.", unreviewed: "Цей переклад зроблено машинно, і його ще не перевірив носій мови. Якщо сумніваєшся, подивись німецьку або англійську версію." },
    ar: { name: "العربية", short: "AR", html: "ar", dir: "rtl", locale: "ar-u-nu-latn", error: "تعذّر تحميل المحتوى بالعربية. أعد تحميل الصفحة.", unreviewed: "هذه الترجمة آلية ولم يراجعها بعد متحدث أصلي باللغة. إذا كان لديك شك، راجع النسخة الألمانية أو الإنجليزية." },
    fa: { name: "فارسی", short: "FA", html: "fa", dir: "rtl", locale: "fa-u-ca-gregory-nu-latn", error: "محتوای فارسی بارگذاری نشد. صفحه را دوباره باز کنید.", unreviewed: "این ترجمه ماشینی است و هنوز یک فارسی‌زبان آن را بررسی نکرده است. اگر مطمئن نیستید، نسخهٔ آلمانی یا انگلیسی را ببینید." },
    de: { name: "Deutsch", short: "DE", html: "de", locale: "de-AT", error: "Deutsche Inhalte konnten nicht geladen werden. Bitte laden Sie die Seite neu." },
    // Einfache Sprache (A2/B1); arama "de" terimlerini kullanır. Tarayıcı dili "de" ise standart Almanca seçilir.
    "de-simple": { name: "Einfaches Deutsch", short: "DE+", html: "de", locale: "de-AT", error: "Die Seite konnte nicht laden. Lade die Seite neu.", unreviewed: "Diesen Text hat eine Maschine in einfache Sprache übertragen. Ein Mensch hat ihn noch nicht geprüft. Im Zweifel lies die normale deutsche Version." },
    en: { name: "English", short: "EN", html: "en", locale: "en-GB", error: "English content could not be loaded. Please reload the page." }
  };
  const DEFAULT_LANGUAGE = "tr";
  const PREFERENCE_KEY = "haklar-language";

  // Diyakritikleri atar, küçük harfe çevirir ve NFD'ye çözülmeyen harfleri katlar (ß, ı, đ ...).
  const FOLD_MAP = { "ß": "ss", "ı": "i", "đ": "dj", "ł": "l", "ø": "o", "æ": "ae", "œ": "oe" };
  // Arap alfabesi: Arapça ve Farsça yazım farkları tek biçime (ي/ى→ی, ك→ک, أ/إ/آ→ا, ة→ه), Arap-Hint ve Farsça rakamlar → 0-9,
  // tatvil silinir, ZWNJ (می‌شود) boşluk olur. scripts/build-search-index.py aynı kuralı uygular.
  const ARABIC_FOLD = { "ي": "ی", "ى": "ی", "ئ": "ی", "ك": "ک", "أ": "ا", "إ": "ا", "آ": "ا", "ٱ": "ا", "ة": "ه", "ؤ": "و", "ـ": "", "\u200c": " " };
  function foldArabic(text) {
    return text
      .replace(/[يىئكأإآٱةؤـ\u200c]/g, (ch) => ARABIC_FOLD[ch])
      .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
      .replace(/[\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
  }
  function normalize(value) {
    return foldArabic(String(value ?? ""))
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLowerCase()
      .replace(/[ßıđłøæœ]/g, (ch) => FOLD_MAP[ch])
      .trim();
  }

  // "Annelik, izni!" -> "annelik izni" (a-z0-9 ve Kiril sözcükleri, tek boşlukla).
  // Ukraynaca kesme işareti sözcüğün parçasıdır: "м’ясник" -> "мясник".
  function words(value) {
    return normalize(value).replace(/['’ʼ]/g, "").replace(/[^a-z0-9\u0400-\u04ff\u0621-\u064a\u066e-\u06d3]+/g, " ").trim();
  }

  // ---- JSON yükleme (önbellekli, hata olunca yeniden denenebilir) ----
  const jsonCache = new Map();
  function loadJson(path) {
    if (!jsonCache.has(path)) {
      // "no-cache": tarayıcı kopyası her seferinde sunucuya sorulur (değişmediyse kısa 304 yanıtı).
      // GitHub Pages 10 dakikalık önbellek süresi gönderir; bu olmadan yeni yayın bir süre eski görünür.
      const request = fetch(new URL(path, document.baseURI), { cache: "no-cache" })
        .then((response) => {
          if (!response.ok) throw new Error(`Could not load ${path}`);
          return response.json();
        })
        .catch((error) => {
          jsonCache.delete(path);
          throw error;
        });
      jsonCache.set(path, request);
    }
    return jsonCache.get(path);
  }

  // ---- Dil tercihi ----
  function initialLanguage() {
    const supported = Object.keys(LANGUAGES);
    // ?lang=tr gibi bir adres (statik konu sayfalarından gelen bağlantılar) kayıtlı tercihten önce gelir.
    const fromUrl = new URLSearchParams(window.location.search).get("lang");
    if (supported.includes(fromUrl)) return fromUrl;
    let saved;
    try {
      saved = window.localStorage.getItem(PREFERENCE_KEY);
    } catch (error) {
      console.warn("Could not read the saved language preference.", error);
    }
    if (supported.includes(saved)) return saved;

    const browserLanguages = Array.isArray(navigator.languages) && navigator.languages.length
      ? navigator.languages
      : [navigator.language];
    for (const locale of browserLanguages) {
      if (typeof locale !== "string") continue;
      const code = locale.split(/[-_]/, 1)[0].toLowerCase();
      if (supported.includes(code)) return code;
    }
    return DEFAULT_LANGUAGE;
  }

  function rememberLanguage(language) {
    try {
      window.localStorage.setItem(PREFERENCE_KEY, language);
    } catch (error) {
      console.warn("Could not save the language preference.", error);
    }
  }

  // 15 dil düğme sırasına sığmadığı için yerel bir açılır liste: her dil kendi adıyla, telefonda sistem seçicisi açılır.
  function renderLanguageSwitcher(container, activeLanguage, onSelect) {
    const select = document.createElement("select");
    select.className = "language-select";
    select.setAttribute("aria-label", "Language · Dil · Jezik · Sprache · Gjuha · Мова");
    for (const [code, details] of Object.entries(LANGUAGES)) {
      const option = new Option(details.name, code, false, code === activeLanguage);
      option.lang = details.html;
      select.add(option);
    }
    select.addEventListener("change", () => {
      rememberLanguage(select.value);
      onSelect(select.value);
    });
    const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.setAttribute("viewBox", "0 0 24 24");
    icon.setAttribute("aria-hidden", "true");
    icon.classList.add("language-icon");
    icon.innerHTML = '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/>';
    container.replaceChildren(icon, select);
  }

  // ---- "Bulamadınız mı?" bildirimi ----
  // Sorgu yalnızca kullanıcı bağlantıya tıklarsa GitHub'a gider; sitede hiçbir şey kaydedilmez.
  const ISSUE_URL = "https://github.com/kinefi/haklar/issues/new";

  function reportMissUrl(query, page, language, prompt) {
    // .github/ISSUE_TEMPLATE/search-gap.yml formu: etiketi herkes için o ekler ("labels" parametresi
    // yalnızca depoda yazma yetkisi olanlarda çalışır). Alanlar kimliklerine göre önceden doldurulur.
    const params = new URLSearchParams({
      template: "search-gap.yml",
      title: `Arama / Search: "${String(query).slice(0, 80)}"`,
      query: String(query).slice(0, 200),
      language,
      page,
      details: prompt
    });
    return `${ISSUE_URL}?${params}`;
  }

  /** Arama sonuçlarının altına "Aradığınızı bulamadınız mı? Bize bildirin" satırını yerleştirir (sorgu boşsa gizler). */
  function renderReportMiss(container, query, page, language, strings) {
    if (!container) return;
    const trimmed = String(query || "").trim();
    container.hidden = !trimmed;
    if (!trimmed) { container.replaceChildren(); return; }
    container.replaceChildren(
      document.createTextNode(`${strings.reportMiss} `),
      el("a", { href: reportMissUrl(trimmed, page, language, strings.reportPrompt), target: "_blank", rel: "noopener noreferrer", text: strings.reportLink }),
      el("small", { text: ` · ${strings.reportNote}` })
    );
  }

  // ---- KV konu başlıkları ----
  // Konu bağlantısı: tam metin bölüm kimliği varsa volltext sayfasında o bölüm, yoksa sözleşmenin başı.
  function topicUrl(agreementUrl, topicId) {
    if (topicId === undefined || topicId === null || !agreementUrl) return agreementUrl;
    try {
      const url = new URL(agreementUrl);
      const id = String(topicId);
      const docSet = url.searchParams.get("variant-id");
      // Tam metin bölüm kimliği ("873642_20260101" gibi) → volltext sayfasında o bölüm.
      if (/^\d+_\d{8}$/.test(id) && docSet) {
        const target = new URL("/volltext", url.origin);
        target.searchParams.set("anchor", id);
        target.searchParams.set("doc-set-id", docSet);
        target.searchParams.set("slice-id", id);
        return target.toString();
      }
      // Konu kimliği UUID ise bağlantı sözleşmenin başına gider: kollektivvertrag.at bölümleri kapalı açar ve
      // topic-id ile belirli bir bölüme gitmez (2026-11 kontrolü). Bölüm adı bağlantı metninde kalır.
      return agreementUrl;
    } catch (error) {
      return agreementUrl;
    }
  }

  /**
   * KV konu başlıklarını liste öğeleri olarak üretir: seçili dildeki kavram adları (semantic.topicLabels),
   * Almanca asıl başlık ipucu olarak, aramayla eşleşen başlık ★ (topic-hit), kimlik varsa bölüme bağlantı.
   * agreement: { url, topics, topicIds? }; options: { language, semantic, context, matchTitle }
   */
  function renderTopicItems(agreement, options) {
    const { language, semantic, context, matchTitle } = options;
    const seen = new Set();
    const items = [];
    agreement.topics.forEach((topic, index) => {
      const labels = semantic.topicLabels(topic, language);
      const text = [...new Set(labels)].join(" · ");
      if (seen.has(text)) return;
      seen.add(text);
      const hit = Boolean(context) && (semantic.topicMatches(topic, context) || semantic.scoreDocument(topic, context) >= 100);
      const topicId = agreement.topicIds ? agreement.topicIds[index] : undefined;
      const title = [language === "de" ? null : topic, hit ? matchTitle : null].filter(Boolean).join(" · ") || null;
      const content = topicId !== undefined
        ? el("a", { href: topicUrl(agreement.url, topicId), target: "_blank", rel: "noopener noreferrer", text })
        : text;
      items.push(el("li", { class: hit ? "topic-hit" : null, title }, content));
    });
    return items;
  }

  // ---- Küçük DOM yardımcıları ----
  function el(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) {
      if (value === undefined || value === null || value === false) continue;
      if (key === "text") node.textContent = value;
      else if (key === "class") node.className = value;
      else node.setAttribute(key, value === true ? "" : value);
    }
    node.append(...children.filter(Boolean));
    return node;
  }

  function externalLink(url, label, className) {
    return el("a", { href: url, target: "_blank", rel: "noopener noreferrer", class: className, text: label });
  }

  // Sayfadaki [data-<attr>="anahtar"] öğelerinin metnini sözlükten doldurur.
  function applyStrings(attr, strings) {
    document.querySelectorAll(`[data-${attr}]`).forEach((node) => {
      const value = strings[node.dataset[toCamel(attr)]];
      if (value) node.textContent = value;
    });
  }
  function toCamel(attr) {
    return attr.replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
  }

  // content/shared-ui.json: iki sayfada da kullanılan metinler (gönüllü uyarısı vb.)
  async function applySharedUi(language) {
    try {
      const shared = await loadJson("content/shared-ui.json");
      applyStrings("shared", shared[language] || shared.en || {});
      renderTranslationNote(language);
      await renderAppInfo(language, shared[language] || shared.en || {});
    } catch (error) {
      console.warn("Could not load shared UI strings.", error);
    }
  }

  // Henüz ana dili konuşan biri tarafından kontrol edilmemiş dillerde gönüllü notunun altında kısa bir uyarı.
  // Kontrol edilince LANGUAGES girdisinden "unreviewed" alanını silmek yeterli.
  function renderTranslationNote(language) {
    const anchor = document.querySelector(".volunteer-note");
    if (!anchor) return;
    let note = document.querySelector(".translation-note");
    const text = LANGUAGES[language]?.unreviewed;
    if (!text) {
      note?.remove();
      return;
    }
    if (!note) {
      note = el("p", { class: "translation-note", role: "note" });
      anchor.before(note);
    }
    note.textContent = text;
  }

  // Sayfa altındaki "Sürüm 1.9.0 (29.11.2026) · Sözleşme verileri: 23.11.2026" satırı.
  // Sürüm content/app-info.json'dan (CHANGELOG ile testte eşleştirilir), veri tarihi
  // haftalık iş akışının yazdığı collective-agreements.json "retrievedAt" alanından gelir.
  async function renderAppInfo(language, strings) {
    const node = document.querySelector("#appInfo");
    if (!node) return;
    const locale = LANGUAGES[language]?.locale || "de-AT";
    const day = (value) => {
      const date = value ? new Date(value) : null;
      return date && !Number.isNaN(date.getTime())
        ? new Intl.DateTimeFormat(locale, { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Europe/Vienna" }).format(date)
        : null;
    };
    const [info, catalog] = await Promise.all([
      loadJson("content/app-info.json").catch(() => null),
      loadJson("content/collective-agreements.json").catch(() => null)
    ]);
    const parts = [];
    if (info?.version) parts.push(`${strings.appVersion || "Version"} ${info.version}${day(info.released) ? ` (${day(info.released)})` : ""}`);
    if (day(catalog?.retrievedAt)) parts.push(`${strings.dataUpdated || "Data"}: ${day(catalog.retrievedAt)}`);
    node.textContent = parts.join(" · ");
    node.hidden = !parts.length;
  }

  // Çevrimdışı kullanım: sw.js sayfaları ve verileri önbelleğe alır (yalnızca https/localhost'ta çalışır).
  if (typeof navigator !== "undefined" && "serviceWorker" in navigator && typeof window !== "undefined") {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register(new URL("sw.js", document.baseURI)).catch((error) =>
        console.warn("Offline mode unavailable.", error));
    });
  }

  // Sözleşmeyi işçi tarafında imzalayan sendikalar (collective-agreements.json "unions" kodları).
  // Bilinmeyen kodlar (ör. "g00") gösterilmez.
  const UNIONS = {
    gpa: { name: "Gewerkschaft GPA", url: "https://www.gpa.at" },
    "pro-ge": { name: "PRO-GE", url: "https://www.proge.at" },
    vida: { name: "vida", url: "https://www.vida.at" },
    gbh: { name: "Gewerkschaft Bau-Holz (GBH)", url: "https://www.bau-holz.at" },
    younion: { name: "younion", url: "https://www.younion.at" },
    "göd": { name: "GÖD", url: "https://www.goed.at" },
    gpf: { name: "Gewerkschaft der Post- und Fernmeldebediensteten (GPF)", url: "https://www.gpf.at" }
  };

  function unionNames(codes = []) {
    return codes.map((code) => UNIONS[code]?.name).filter(Boolean);
  }

  /** "Sendika: vida, PRO-GE" satırı (bağlantılı); sendika yoksa null. */
  function renderUnions(codes, label) {
    const known = (codes || []).filter((code) => UNIONS[code]);
    if (!known.length) return null;
    const line = el("p", { class: "agreement-unions" }, `${label}: `);
    known.forEach((code, index) => {
      if (index) line.append(", ");
      line.append(el("a", { href: UNIONS[code].url, target: "_blank", rel: "noopener noreferrer", text: UNIONS[code].name }));
    });
    return line;
  }

  const api = {
    UNIONS,
    unionNames,
    renderUnions,
    LANGUAGES, DEFAULT_LANGUAGE, normalize, words, loadJson, topicUrl, renderTopicItems, reportMissUrl, renderReportMiss,
    initialLanguage, rememberLanguage, renderLanguageSwitcher,
    el, externalLink, applyStrings, applySharedUi
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.haklar = api;
})();
