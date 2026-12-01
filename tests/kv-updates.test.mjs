import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkEntry, matchingVariants, newerWageTopics, toIssue } from "../scripts/check-kv-updates.mjs";

const entry = {
  groupId: "friseure",
  employmentTypes: ["arb"],
  checkedAt: "2026-11-29",
  facts: [{ id: "min_pay_lowest", validFrom: "2026-04-01" }]
};
const variant = (overrides) => ({
  title: "Friseure",
  url: "https://www.kollektivvertrag.at/kv?variant-group-id=friseure&variant-id=X",
  groupId: "friseure",
  employmentTypes: ["arb"],
  lastContentUpdate: "2026-04-02T08:00:00Z",
  topics: ["Löhne 2026", "Arbeitszeit"],
  ...overrides
});

test("matchingVariants keeps the same group and overlapping employment types", () => {
  const list = [variant({}), variant({ employmentTypes: ["ang"] }), variant({ groupId: "other" })];
  assert.equal(matchingVariants(entry, list).length, 1);
});

test("newerWageTopics only flags wage topics with a later year", () => {
  assert.deepEqual(newerWageTopics(variant({ topics: ["Löhne 2027", "Urlaub 2027", "Löhne 2026"] }), 2026), ["Löhne 2027"]);
});

test("checkEntry is quiet when nothing changed since the last check", () => {
  const result = checkEntry(entry, [variant({})]);
  assert.equal(result.found, 1);
  assert.deepEqual(result.hits, []);
});

test("checkEntry reports a content update and builds a stable issue", () => {
  const result = checkEntry(entry, [variant({ lastContentUpdate: "2027-03-15T10:00:00Z", topics: ["Löhne 2027"] })]);
  assert.equal(result.hits.length, 1);
  const issue = toIssue(entry, result);
  assert.equal(issue.title, "Sözleşme güncellendi: friseure (arb) 2027-03-15");
  assert.match(issue.body, /Löhne 2027/);
  assert.match(issue.body, /kollektivvertrag\.at/);
});

test("kaynaklar: içerik dosyalarında wko.at bağlantısı yok (işçi tarafı kaynakları)", () => {
  const dir = fileURLToPath(new URL("../content", import.meta.url));
  const bad = [];
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json"))) {
    const txt = fs.readFileSync(path.join(dir, f), "utf8");
    if (/https?:\/\/[^"\s]*wko\.at/.test(txt)) bad.push(f);
  }
  assert.deepEqual(bad, []);
});
