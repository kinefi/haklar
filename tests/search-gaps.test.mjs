import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { parseIssue, analyse, toMarkdown } from "../scripts/search-gaps.mjs";

const require = createRequire(import.meta.url);
const { createEngine } = require("../assets/semantic.js");
const { prepareAliases } = require("../assets/search-retriever.js");
const read = (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), "utf8"));

test("issue formu ve eski gövde biçimi ayrıştırılır", () => {
  const form = parseIssue({ title: 'Arama / Search: "x"', body: "### Query\n\nkamyon şoförü maaş\n\n### Language\n\ntr\n\n### Page\n\n_No response_" });
  assert.deepEqual(form, { query: "kamyon şoförü maaş", language: "tr", page: null });
  const plain = parseIssue({ title: "t", body: "Query: düğün izni\nLanguage: tr\nPage: index" });
  assert.equal(plain.query, "düğün izni");
  assert.equal(parseIssue({ title: 'Arama / Search: "zam oranı"', body: "" }).query, "zam oranı");
});

test("rapor: aynı sorgular birleşir, bilinmeyen ve bulunan ayrılır", () => {
  const semantic = createEngine(read("content/concepts.json"), read("content/topic-concepts.json"));
  const issues = [
    { number: 1, title: "", body: "### Query\n\nkamyon şoförü maaş\n\n### Language\n\ntr" },
    { number: 2, title: "", body: "### Query\n\nKamyon şoförü maaş\n\n### Language\n\ntr" },
    { number: 3, title: "", body: "### Query\n\nqxzv blorf\n\n### Language\n\ntr" }
  ];
  const rows = analyse(issues, {
    semantic,
    agreements: read("content/collective-agreements.json").agreements,
    aliases: prepareAliases(read("content/job-aliases.json")),
    index: read("content/search-index.json")
  });
  assert.equal(rows.length, 2);
  assert.equal(rows[0].issues.length, 2);
  assert.equal(rows[0].status, "found");
  assert.equal(rows.find((r) => r.query === "qxzv blorf").status, "unknown");
  const md = toMarkdown(rows, new Date("2026-12-01"));
  assert.match(md, /Sözlük tanımıyor \(1\)/);
  assert.match(md, /#1 #2/);
});
