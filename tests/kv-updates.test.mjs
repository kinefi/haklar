import { test } from "node:test";
import assert from "node:assert/strict";
import { checkEntry, listedValidities, nextYearUrls, toIssue } from "../scripts/check-kv-updates.mjs";

const PAGE = `<ul>
  <li><a href="#">Rahmenkollektivvertrag industrielle Wäschereien, Arbeiter/innen, gültig seit 1.7.2016</a></li>
  <li><a href="#">Lohnordnung industrielle Wäschereien, Chemischputzereien und Färbereien, Arbeiter/innen, gültig ab 1.7.2026</a></li>
  <li><a href="#">Lohnordnung industrielle Wäschereien, Chemischputzereien und Färbereien, Arbeiter/innen, gültig ab 1.7.2027</a></li>
  <li><a href="#">Gehaltsordnung Bekleidungsindustrie, Angestellte, gültig ab 1.7.2027</a></li>
  <li><a href="#">Tabelle Brutto-Netto-Löhne, Arbeiter/innen, gültig ab 1.9.2027</a></li>
</ul>`;

const entry = {
  groupId: "ind-waeschereien-chemischputzereien-u-faerbereien",
  employmentTypes: ["arb"],
  watch: ["https://example.test/watch"],
  facts: [{ validFrom: "2026-07-01", source: { url: "https://www.wko.at/kollektivvertrag/lohnordnung-industrielle-waeschereien-chemischputzereien-2026" } }]
};

test("listedValidities keeps wage documents of the matching employment type only", () => {
  const dates = listedValidities(PAGE, ["arb"]).map((item) => item.date);
  assert.deepEqual(dates, ["2026-07-01", "2027-07-01"]);
  assert.deepEqual(listedValidities(PAGE, ["ang"]).map((item) => item.date), ["2027-07-01"]);
});

test("nextYearUrls only tries the year after the newest pay date", () => {
  assert.deepEqual(nextYearUrls(entry), ["https://www.wko.at/kollektivvertrag/lohnordnung-industrielle-waeschereien-chemischputzereien-2027"]);
  const old = { facts: [{ validFrom: "2026-05-01", source: { url: "https://www.wko.at/kollektivvertrag/kollektivvertrag-hotel-2024" } }] };
  assert.deepEqual(nextYearUrls(old), []);
  const range = { facts: [{ validFrom: "2026-11-01", source: { url: "https://www.wko.at/kollektivvertrag/lohnordnung-x-2025-2026" } }] };
  assert.deepEqual(nextYearUrls(range), ["https://www.wko.at/kollektivvertrag/lohnordnung-x-2026-2027"]);
});

test("checkEntry reports a newer table and builds a stable issue", async () => {
  const fetcher = async (url) => url.includes("example.test")
    ? { ok: true, status: 200, text: PAGE }
    : { ok: false, status: 404, text: "" };
  const result = await checkEntry(entry, fetcher);
  assert.equal(result.hits.length, 1);
  const issue = toIssue(entry, result);
  assert.equal(issue.title, "Yeni ücret tablosu: ind-waeschereien-chemischputzereien-u-faerbereien (arb) 2027-07-01");
  assert.match(issue.body, /gültig ab 1\.7\.2027/);
});

test("checkEntry is quiet when nothing newer exists", async () => {
  const fetcher = async (url) => url.includes("example.test")
    ? { ok: true, status: 200, text: PAGE.replace(/1\.7\.2027/g, "1.7.2025") }
    : { ok: false, status: 404, text: "" };
  assert.equal((await checkEntry(entry, fetcher)).hits.length, 0);
});
