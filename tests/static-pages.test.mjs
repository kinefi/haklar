import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const out = mkdtempSync(join(tmpdir(), "haklar-static-"));
execFileSync("node", ["scripts/build-static-pages.mjs", "--out", out], { cwd: new URL("..", import.meta.url).pathname });
import { UI_LANGUAGES as LANGS } from "./languages.mjs";
const ui = JSON.parse(readFileSync(new URL("../content/static-pages-ui.json", import.meta.url), "utf8"));

test("static-pages-ui has every key in every language", () => {
  const keys = Object.keys(ui.de).sort();
  for (const lang of LANGS) assert.deepEqual(Object.keys(ui[lang]).sort(), keys, lang);
});

test("every language gets a topic index, topic pages and guide pages", () => {
  for (const lang of LANGS) {
    assert.ok(existsSync(join(out, "topics", lang, "index.html")), lang);
    assert.ok(readdirSync(join(out, "topics", lang)).length > 20, lang);
    assert.equal(readdirSync(join(out, "guides", lang)).length, 12, lang);
  }
});

test("topic pages carry lang, canonical, hreflang and app links", () => {
  const html = readFileSync(join(out, "topics", "tr", "termination.html"), "utf8");
  assert.match(html, /<html lang="tr" dir="ltr">/);
  assert.match(readFileSync(join(out, "topics", "ar", "termination.html"), "utf8"), /<html lang="ar" dir="rtl">/);
  assert.match(readFileSync(join(out, "topics", "fa", "index.html"), "utf8"), /<html lang="fa" dir="rtl">/);
  assert.match(html, /rel="canonical" href="https:\/\/kinefi\.github\.io\/haklar\/topics\/tr\/termination\.html"/);
  assert.equal((html.match(/hreflang=/g) || []).length >= 9 + 8, true);
  assert.match(html, /collective-agreements\.html\?lang=tr&amp;q=/);
  assert.doesNotMatch(html, /\{label\}|\{count\}|undefined/);
});

test("sitemap lists every generated page and robots points to it", () => {
  const sitemap = readFileSync(join(out, "sitemap.xml"), "utf8");
  const pages = LANGS.flatMap((lang) => [
    ...readdirSync(join(out, "topics", lang)).map((f) => `topics/${lang}/${f}`),
    ...readdirSync(join(out, "guides", lang)).map((f) => `guides/${lang}/${f}`)
  ]);
  for (const page of pages) assert.ok(sitemap.includes(`/haklar/${page}</loc>`), page);
  assert.match(readFileSync(join(out, "robots.txt"), "utf8"), /Sitemap: https:\/\/kinefi\.github\.io\/haklar\/sitemap\.xml/);
});
