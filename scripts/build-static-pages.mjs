#!/usr/bin/env node
/**
 * Arama motorlarının bulabileceği statik sayfalar üretir (yayın sırasında; depoya eklenmez):
 *
 *   topics/<dil>/index.html        Konu listesi
 *   topics/<dil>/<kavram>.html     Bir konuyu düzenleyen sözleşmeler + Almanca bölüm adları (derin bağlantılı)
 *   guides/<dil>/<kart>.html       Ana sayfadaki rehber kartlarının (content/<dil>.json) statik kopyası
 *   sitemap.xml, robots.txt
 *
 * Uygulama tek sayfalık ve içerik JavaScript ile yüklendiği için arama motorları tek tek konuları
 * göremiyordu. Bu sayfalar düz HTML'dir, uygulamaya (?lang=..&q=..) bağlantı verir.
 *
 *   node scripts/build-static-pages.mjs [--out .] [--base https://kinefi.github.io/haklar/]
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

const require = createRequire(import.meta.url);
const { createEngine } = require("../assets/semantic.js");

const args = process.argv.slice(2);
const option = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const OUT = option("--out", new URL("..", import.meta.url).pathname);
const BASE = option("--base", "https://kinefi.github.io/haklar/").replace(/\/?$/, "/");
// Dil listesi tek yerden: assets/common.js LANGUAGES.
const { LANGUAGES } = require("../assets/common.js");
const LANGS = Object.keys(LANGUAGES);
const NAMES = Object.fromEntries(LANGS.map((code) => [code, LANGUAGES[code].name]));
const HREFLANG = Object.fromEntries(LANGS.map((code) => [code, LANGUAGES[code].html]));
// "de-simple" de html dili "de"; arama motorları için ayrı bir hreflang alternatifi değil (de ile çakışırdı).
const HAS_HREFLANG = (code) => code !== "de-simple";

const read = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), "utf8"));
const concepts = read("content/concepts.json");
const engine = createEngine(concepts, read("content/topic-concepts.json"));
const catalog = read("content/collective-agreements.json");
const ui = read("content/static-pages-ui.json");
const shared = read("content/shared-ui.json");
const info = read("content/app-info.json");
const guides = Object.fromEntries(LANGS.map((lang) => [lang, read(`content/${lang}.json`)]));

const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
const fill = (template, values) => template.replace(/\{(\w+)\}/g, (_, key) => values[key] ?? "");
const UNIONS = { gpa: "Gewerkschaft GPA", "pro-ge": "PRO-GE", vida: "vida", gbh: "GBH", younion: "younion", "göd": "GÖD", gpf: "GPF" };

const { topicUrl: sharedTopicUrl } = require("../assets/common.js");
// Uygulamayla aynı bağlantı kuralı (assets/common.js).
const topicUrl = (agreement, index) => sharedTopicUrl(agreement.url, agreement.topicIds?.[index]);

/** kavram -> [{ agreement, sections: [{ label, url }] }]; aynı groupId + çalışan türü bir kez. */
function agreementsByConcept() {
  const map = new Map();
  for (const agreement of catalog.agreements) {
    (agreement.topics || []).forEach((label, index) => {
      for (const conceptId of engine.topicConcepts(label)) {
        const key = `${agreement.groupId}|${(agreement.employmentTypes || []).join(",")}`;
        const byKey = map.get(conceptId) || new Map();
        const entry = byKey.get(key) || { agreement, sections: [] };
        if (!entry.sections.some((section) => section.label === label)) entry.sections.push({ label, url: topicUrl(agreement, index) });
        byKey.set(key, entry);
        map.set(conceptId, byKey);
      }
    });
  }
  return new Map([...map].map(([id, byKey]) => [id, [...byKey.values()].sort((a, b) =>
    (a.agreement.popularOrder ?? 999) - (b.agreement.popularOrder ?? 999) || a.agreement.title.localeCompare(b.agreement.title, "de"))]));
}

function page({ lang, title, description, path, alternates, body }) {
  const s = ui[lang];
  const links = alternates.filter(([code]) => HAS_HREFLANG(code)).map(([code, href]) => `<link rel="alternate" hreflang="${HREFLANG[code]}" href="${esc(BASE + href)}">`).join("\n  ");
  const others = alternates.filter(([code]) => code !== lang)
    .map(([code, href]) => `<a href="${esc("../../" + href)}" hreflang="${HREFLANG[code]}" lang="${HREFLANG[code]}">${esc(NAMES[code])}</a>`).join(" · ");
  return `<!DOCTYPE html>
<html lang="${HREFLANG[lang]}" dir="${LANGUAGES[lang].dir || "ltr"}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)} · ${esc(guides[lang].brand)}</title>
  <meta name="description" content="${esc(description)}">
  <link rel="canonical" href="${esc(BASE + path)}">
  ${links}
  <link rel="icon" href="../../icons/icon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="../../assets/styles.css">
</head>
<body class="static-page">
  <div class="page">
    <header class="static-header">
      <a class="brand" href="../../index.html?lang=${lang}">${esc(guides[lang].brand)}</a>
      <nav><a href="../../index.html?lang=${lang}">${esc(s.openApp)}</a> · <a href="../../collective-agreements.html?lang=${lang}">${esc(s.searchCatalog)}</a> · <a href="index.html">${esc(s.allTopics)}</a></nav>
    </header>
    <main>
${body}
    </main>
    <footer class="static-footer">
      <p>${esc(s.disclaimer)}</p>
      <p>${esc(s.otherLanguages)}: ${others}</p>
      <p class="app-info">${esc(shared[lang].appVersion)} ${esc(info.version)} · ${esc(shared[lang].dataUpdated)}: ${esc(String(catalog.retrievedAt || "").slice(0, 10))}</p>
    </footer>
  </div>
</body>
</html>
`;
}

function write(path, html) {
  const full = join(OUT, path);
  mkdirSync(join(full, ".."), { recursive: true });
  writeFileSync(full, html);
}

const topicIds = Object.entries(concepts.concepts).filter(([, c]) => c.kind === "topic").map(([id]) => id);
const byConcept = agreementsByConcept();
const urls = ["index.html", "collective-agreements.html"];
let count = 0;

for (const lang of LANGS) {
  const s = ui[lang];
  const label = (id) => concepts.concepts[id].labels?.[lang] || concepts.concepts[id].labels?.de || id;
  const listed = topicIds.filter((id) => byConcept.get(id)?.length).sort((a, b) => label(a).localeCompare(label(b), lang));

  // Konu listesi
  const topicItems = listed.map((id) => `        <li><a href="${id}.html">${esc(label(id))}</a> <span class="static-count">(${byConcept.get(id).length})</span></li>`).join("\n");
  const guideItems = guides[lang].cards.map((card) => `        <li><a href="../../guides/${lang}/${card.id}.html">${esc(card.title)}</a></li>`).join("\n");
  write(`topics/${lang}/index.html`, page({
    lang, title: s.topicsTitle, description: s.topicsIntro, path: `topics/${lang}/index.html`,
    alternates: LANGS.map((code) => [code, `topics/${code}/index.html`]),
    body: `      <h1>${esc(s.topicsTitle)}</h1>
      <p>${esc(s.topicsIntro)}</p>
      <ul class="static-topic-list">
${topicItems}
      </ul>
      <h2>${esc(s.guidesTitle)}</h2>
      <ul>
${guideItems}
      </ul>`
  }));
  urls.push(`topics/${lang}/index.html`);
  count += 1;

  // Konu sayfaları
  for (const id of listed) {
    const entries = byConcept.get(id);
    const items = entries.map(({ agreement, sections }) => {
      const types = (agreement.employmentTypes || []).map((t) => (t === "arb" ? shared[lang].typeArb : t === "ang" ? shared[lang].typeAng : t)).filter(Boolean).join(", ");
      const unions = (agreement.unions || []).map((u) => UNIONS[u]).filter(Boolean).join(", ");
      const meta = [types, unions].filter(Boolean).join(" · ");
      const sectionLinks = sections.map((section) => `<a href="${esc(section.url)}" rel="noopener" lang="de">${esc(section.label)}</a>`).join(" · ");
      return `        <li><a href="../../collective-agreements.html?lang=${lang}&amp;q=${encodeURIComponent(agreement.title)}" lang="de"><strong>${esc(agreement.title)}</strong></a>${meta ? ` <span class="static-meta">${esc(meta)}</span>` : ""}<br><span class="static-sections">${esc(s.sections)}: ${sectionLinks}</span></li>`;
    }).join("\n");
    write(`topics/${lang}/${id}.html`, page({
      lang, title: label(id), description: fill(s.topicIntro, { label: label(id), count: entries.length }),
      path: `topics/${lang}/${id}.html`,
      alternates: LANGS.map((code) => [code, `topics/${code}/${id}.html`]),
      body: `      <h1>${esc(label(id))}</h1>
      <p>${esc(fill(s.topicIntro, { label: label(id), count: entries.length }))}</p>
      <p><a class="static-button" href="../../collective-agreements.html?lang=${lang}&amp;q=${encodeURIComponent(label(id))}">${esc(s.searchCatalog)}</a></p>
      <ul class="static-agreements">
${items}
      </ul>`
    }));
    urls.push(`topics/${lang}/${id}.html`);
    count += 1;
  }

  // Rehber kartları
  for (const card of guides[lang].cards) {
    const bullets = (card.bullets || []).map((b) => `        <li>${esc(b)}</li>`).join("\n");
    const links = (card.links || []).map((l) => `        <li><a href="${esc(l.url)}" rel="noopener">${esc(l.label)}</a></li>`).join("\n");
    write(`guides/${lang}/${card.id}.html`, page({
      lang, title: card.title, description: card.teaser || card.intro || card.title,
      path: `guides/${lang}/${card.id}.html`,
      alternates: LANGS.map((code) => [code, `guides/${code}/${card.id}.html`]),
      body: `      <h1>${esc(card.title)}</h1>
      <p>${esc(card.intro || "")}</p>
      <ul>
${bullets}
      </ul>
${links ? `      <ul class="static-links">\n${links}\n      </ul>` : ""}`
    }).replace('href="index.html">', `href="../../topics/${lang}/index.html">`));
    urls.push(`guides/${lang}/${card.id}.html`);
    count += 1;
  }
}

const today = new Date().toISOString().slice(0, 10);
write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${esc(BASE + u)}</loc><lastmod>${today}</lastmod></url>`).join("\n")}
</urlset>
`);
write("robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${BASE}sitemap.xml\n`);
console.log(`${count} pages, ${urls.length} sitemap URLs -> ${OUT}`);
