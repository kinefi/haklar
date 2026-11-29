#!/usr/bin/env node
/**
 * "Bulamadım" bildirimlerini (search-gap etiketli GitHub issue'ları) toplar ve her sorguyu
 * güncel sözlük + arama motoruyla yeniden çalıştırır. Çıktı: Markdown rapor (stdout).
 *
 *   gh issue list --label search-gap --state open --limit 500 \
 *     --json number,title,body,url,createdAt > gaps.json
 *   node scripts/search-gaps.mjs gaps.json > report.md
 *
 * Rapor üç gruba ayrılır:
 *   1. Kavram yok: sözlük sorguyu hiç tanımıyor -> concepts.json'a terim ekleyin.
 *   2. Kavram var, sözleşme sonucu yok/zayıf -> job-aliases.json veya topic-overrides.json.
 *   3. Artık bulunuyor: sözlük güncellemeleriyle çözülmüş; issue kapatılabilir.
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { createEngine } = require("../assets/semantic.js");
const { rank, prepareAliases } = require("../assets/search-retriever.js");
const read = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), "utf8"));

/** Issue gövdesinden sorgu ve dili çıkarır (issue formu "### Query" ya da eski "Query: ..." biçimi). */
export function parseIssue(issue) {
  const body = issue.body || "";
  const field = (name) => {
    const form = body.match(new RegExp(`###\\s*${name}\\s*\\n+([^\\n]+)`, "i"));
    if (form && !/^_no response_$/i.test(form[1].trim())) return form[1].trim();
    const plain = body.match(new RegExp(`^${name}:\\s*(.+)$`, "im"));
    return plain ? plain[1].trim() : "";
  };
  const fromTitle = (issue.title || "").match(/"(.+)"/)?.[1] || "";
  return { query: field("Query") || fromTitle, language: field("Language") || null, page: field("Page") || null };
}

export function analyse(issues, { semantic, agreements, aliases, index }) {
  const groups = new Map();
  for (const issue of issues) {
    const { query, language } = parseIssue(issue);
    if (!query) continue;
    const key = semantic.expandQuery(query).normalizedQuery;
    const group = groups.get(key) || { query, language, issues: [] };
    group.issues.push(issue);
    groups.set(key, group);
  }
  const rows = [];
  for (const group of groups.values()) {
    const expanded = semantic.expandQuery(group.query);
    const concepts = expanded.concepts.filter((c) => c.primary).map((c) => c.id);
    const results = rank(index, group.query, { language: group.language, topK: 3, semantic, agreements, aliases });
    const top = results[0];
    const status = !concepts.length && !(top && top.score >= 8) ? "unknown" : (top && top.score >= 8 ? "found" : "weak");
    rows.push({ ...group, concepts, top: results.map((r) => `${r.title} (${r.score})`), status });
  }
  return rows.sort((a, b) => b.issues.length - a.issues.length);
}

export function toMarkdown(rows, now = new Date()) {
  const section = (title, hint, list) => list.length ? [
    `## ${title} (${list.length})`, "", hint, "",
    "| Sorgu | Dil | Bildirim | Kavramlar | İlk sonuçlar | Issue |",
    "|---|---|---|---|---|---|",
    ...list.map((r) => `| ${r.query.replace(/\|/g, "/")} | ${r.language || "?"} | ${r.issues.length} | ${r.concepts.join(", ") || "—"} | ${r.top.join("<br>") || "—"} | ${r.issues.map((i) => `#${i.number}`).join(" ")} |`),
    ""] : [];
  return [
    `# Arama boşlukları raporu · ${now.toISOString().slice(0, 10)}`, "",
    `${rows.reduce((n, r) => n + r.issues.length, 0)} açık bildirim, ${rows.length} farklı sorgu.`, "",
    ...section("1. Sözlük tanımıyor", "`content/concepts.json` içine terim ekleyin ve `tests/golden-queries.json`'a bir test sorgusu yazın.", rows.filter((r) => r.status === "unknown")),
    ...section("2. Tanınıyor ama sonuç zayıf", "Meslek adıysa `content/job-aliases.json`, konu etiketiyse `content/topic-overrides.json`.", rows.filter((r) => r.status === "weak")),
    ...section("3. Artık bulunuyor", "Sonuçları kontrol edip issue'ları kapatabilirsiniz.", rows.filter((r) => r.status === "found"))
  ].join("\n");
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const file = process.argv[2];
  if (!file) { console.error("Kullanım: node scripts/search-gaps.mjs gaps.json"); process.exit(2); }
  const issues = JSON.parse(readFileSync(file, "utf8"));
  const semantic = createEngine(read("content/concepts.json"), read("content/topic-concepts.json"));
  const rows = analyse(issues, {
    semantic,
    agreements: read("content/collective-agreements.json").agreements,
    aliases: prepareAliases(read("content/job-aliases.json")),
    index: read("content/search-index.json")
  });
  console.log(toMarkdown(rows));
}
