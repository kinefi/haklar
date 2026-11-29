#!/usr/bin/env node
/**
 * "Yeni ücret tablosu çıktı mı?" denetimi (content/kv-facts.json içindeki sözleşmeler için).
 *
 * Rakamları otomatik DEĞİŞTİRMEZ: tablolar her sözleşmede farklı biçimde olduğundan otomatik okuma
 * sessizce yanlış rakam yazabilir. Yalnızca haber verir; rakamları bir insan girer.
 *
 * İki yöntem:
 *  1) WKO kaynak adresi yılla bitiyorsa (…-friseure-2026) bir sonraki yılın adresini dener (…-2027).
 *     Sayfa varsa ve "gültig ab" geçiyorsa yeni tablo yayınlanmış demektir.
 *  2) Kayıtta "watch" adresleri varsa (WKO sektör sayfası, ör. https://www.wko.at/oe/kollektivvertraege/friseure)
 *     orada listelenen "… gültig ab 1.7.2027" tarihlerinin en yenisini kayıttaki en yeni validFrom ile karşılaştırır.
 *     Kayıt yalnızca işçi ya da yalnızca memur içinse yalnızca o türün başlıklarına bakılır.
 *
 *   node scripts/check-kv-updates.mjs [--json out.json]
 *
 * --json verilirse bulunanları [{groupId, title, body}] olarak yazar (iş akışı bunlardan issue açar).
 */
import { readFileSync, writeFileSync } from "node:fs";

const USER_AGENT = "haklar-kv-update-check (+https://github.com/kinefi/haklar)";
const TYPE_WORDS = { arb: /arbeiter/i, ang: /angestellte/i };

/** HTML'den "… gültig ab D.M.YYYY" başlıklarını çıkarır: [{text, date:"YYYY-MM-DD"}]. */
export function listedValidities(html, employmentTypes = []) {
  const text = html
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<\/(a|li|p|div|h\d|td|tr|span)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");
  const types = employmentTypes.length === 1 ? [TYPE_WORDS[employmentTypes[0]]].filter(Boolean) : [];
  const found = [];
  for (const raw of text.split("\n")) {
    const line = raw.replace(/\s+/g, " ").trim();
    const match = line.match(/gültig (?:ab|seit) (\d{1,2})\.\s?(\d{1,2})\.\s?(20\d\d)/i);
    if (!match || /archiviert|nicht mehr gültig/i.test(line)) continue;
    // Yalnızca ücret/zam belgeleri: rahmen metinleri ve brüt-net tabloları tarih ilerletmez.
    if (!/lohn|gehalt|kv-abschluss|kollektivvertrag/i.test(line) || /rahmen|brutto-netto|tabelle/i.test(line)) continue;
    if (types.length && !types.some((re) => re.test(line))) continue;
    const [, d, m, y] = match;
    found.push({ text: line, date: `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}` });
  }
  return found;
}

/** Yılla biten WKO adreslerinden bir sonraki yılın adresleri. */
export function nextYearUrls(entry) {
  const urls = new Set();
  const newestYear = Number(newestValidFrom(entry).slice(0, 4)) || 0;
  for (const fact of entry.facts || []) {
    const url = fact.source?.url || "";
    const range = url.match(/^(https:\/\/www\.wko\.at\/kollektivvertrag\/.+-)(20\d\d)-(20\d\d)$/);
    if (range) {
      if (Number(range[3]) + 1 > newestYear) urls.add(`${range[1]}${Number(range[2]) + 1}-${Number(range[3]) + 1}`);
      continue;
    }
    const match = url.match(/^(https:\/\/www\.wko\.at\/kollektivvertrag\/.+-)(20\d\d)$/);
    // Yalnızca kayıttaki en yeni ücret yılından sonraki yıl (eski bir kaynak adresi geçmiş yılı denetlemesin).
    if (match && Number(match[2]) + 1 > newestYear) urls.add(`${match[1]}${Number(match[2]) + 1}`);
  }
  return [...urls];
}

export function newestValidFrom(entry) {
  return (entry.facts || []).map((fact) => fact.validFrom).filter(Boolean).sort().at(-1) || "";
}

async function fetchText(url) {
  const response = await fetch(url, { headers: { "User-Agent": USER_AGENT }, redirect: "follow", signal: AbortSignal.timeout(20000) });
  return { ok: response.ok, status: response.status, url: response.url, text: response.ok ? await response.text() : "" };
}

export async function checkEntry(entry, fetcher = fetchText) {
  const newest = newestValidFrom(entry);
  const hits = [];
  for (const url of nextYearUrls(entry)) {
    try {
      const page = await fetcher(url);
      if (page.ok && /gültig (ab|seit)/i.test(page.text) && !/seite (wurde )?nicht gefunden|404/i.test(page.text.slice(0, 3000))) {
        hits.push({ kind: "next-year-page", url });
      }
    } catch (error) {
      console.error(`skip ${url}: ${error.message}`);
    }
  }
  for (const url of entry.watch || []) {
    try {
      const page = await fetcher(url);
      if (!page.ok) { console.error(`skip ${url}: HTTP ${page.status}`); continue; }
      const newer = listedValidities(page.text, entry.employmentTypes).filter((item) => item.date > newest);
      if (newer.length) hits.push({ kind: "watch-page", url, items: newer });
    } catch (error) {
      console.error(`skip ${url}: ${error.message}`);
    }
  }
  return { newest, hits };
}

export function toIssue(entry, result) {
  const types = (entry.employmentTypes || []).join("/") || "all";
  const lines = [
    `\`content/kv-facts.json\` içindeki **${entry.groupId}** (${types}) kaydının en yeni ücret tarihi: ${result.newest || "—"}.`,
    "Kaynakta daha yeni bir ücret tablosu görünüyor:",
    ""
  ];
  for (const hit of result.hits) {
    if (hit.kind === "next-year-page") lines.push(`- Yeni yılın WKO sayfası: ${hit.url}`);
    else for (const item of hit.items) lines.push(`- ${item.text} (${hit.url})`);
  }
  lines.push("", "Rakamları kaynakla karşılaştırıp güncelleyin (`validFrom`, `checkedAt`, kaynak URL'si). Bu issue otomatik açıldı: `scripts/check-kv-updates.mjs`.");
  const newestHit = result.hits.flatMap((hit) => hit.items?.map((item) => item.date) || [hit.url.match(/(20\d\d)$/)?.[1]]).filter(Boolean).sort().at(-1);
  return { groupId: entry.groupId, title: `Yeni ücret tablosu: ${entry.groupId} (${types}) ${newestHit || ""}`.trim(), body: lines.join("\n") };
}

async function main() {
  const args = process.argv.slice(2);
  const jsonOut = args.includes("--json") ? args[args.indexOf("--json") + 1] : null;
  const facts = JSON.parse(readFileSync(new URL("../content/kv-facts.json", import.meta.url), "utf8"));
  const issues = [];
  for (const entry of facts.agreements) {
    const result = await checkEntry(entry);
    const label = `${entry.groupId} (${(entry.employmentTypes || []).join("/")})`;
    if (result.hits.length) {
      issues.push(toIssue(entry, result));
      console.log(`${process.env.GITHUB_ACTIONS ? "::notice title=New KV table::" : "NEW  "}${label}`);
    } else {
      console.log(`ok   ${label}: newest ${result.newest}`);
    }
  }
  if (jsonOut) writeFileSync(jsonOut, JSON.stringify(issues, null, 2));
  console.log(`${issues.length} of ${facts.agreements.length} agreements have a newer table.`);
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
