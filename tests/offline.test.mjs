// Çevrimdışı önbellek listesi (sw.js PRECACHE) sitedeki dosyalarla uyumlu mu?
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";

const root = new URL("../", import.meta.url);
const sw = readFileSync(new URL("sw.js", root), "utf8");
const precache = JSON.parse(sw.match(/const PRECACHE = (\[[\s\S]*?\]);/)[1].replace(/,\s*\]/, "]"));
const BUILD_ONLY = new Set(["content/topic-overrides.json", "content/static-pages-ui.json"]); // yalnızca yayın betikleri okur

test("sw.js tüm sayfa betiklerini ve içerik JSON'larını önbelleğe alır", () => {
  const expected = [
    ...readdirSync(new URL("assets/", root)).map((f) => `assets/${f}`),
    ...readdirSync(new URL("content/", root)).filter((f) => f.endsWith(".json")).map((f) => `content/${f}`)
  ].filter((path) => !BUILD_ONLY.has(path));
  for (const path of expected) assert.ok(precache.includes(path), `PRECACHE eksik: ${path}`);
});

test("PRECACHE'teki her dosya gerçekten var", () => {
  for (const path of precache.filter((p) => p !== "./")) assert.ok(existsSync(new URL(path, root)), path);
});

test("iki sayfa da manifest'i bağlar", () => {
  for (const page of ["index.html", "collective-agreements.html"]) {
    assert.match(readFileSync(new URL(page, root), "utf8"), /rel="manifest" href="manifest.webmanifest"/, page);
  }
  JSON.parse(readFileSync(new URL("manifest.webmanifest", root), "utf8"));
});

test("app-info.json sürümü CHANGELOG'daki son sürümle aynı", () => {
  const info = JSON.parse(readFileSync(new URL("content/app-info.json", root), "utf8"));
  const changelog = readFileSync(new URL("CHANGELOG.md", root), "utf8");
  const latest = changelog.match(/^## \[(\d+\.\d+\.\d+)\] - (\d{4}-\d{2}-\d{2})/m);
  assert.equal(info.version, latest[1]);
  assert.equal(info.released, latest[2]);
});
