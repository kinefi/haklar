#!/usr/bin/env node
/**
 * "Önemli rakamları yenilemek gerekiyor mu?" denetimi (content/kv-facts.json içindeki sözleşmeler için).
 *
 * Kaynak: haftalık güncellenen KV kataloğu (content/collective-agreements.json, kollektivvertrag.at / ÖGB).
 * Ağa çıkmaz; yalnızca katalogdaki tarihleri kayıtlarla karşılaştırır. Rakamları DEĞİŞTİRMEZ, bir insan girer.
 *
 * İki işaret:
 *  1) Sözleşmenin içeriği kayıt en son kontrol edildikten (checkedAt) sonra güncellenmiş (lastContentUpdate).
 *  2) Konu başlıklarında kayıttaki en yeni ücret yılından daha yeni bir yıl var ("Gehälter und Sonderzahlungen 2027").
 * Kayıt yalnızca işçi ya da yalnızca memur içinse yalnızca o türü kapsayan sözleşme varyantlarına bakılır.
 *
 *   node scripts/check-kv-updates.mjs [--catalog content/collective-agreements.json] [--json out.json]
 *
 * --json verilirse bulunanları [{groupId, title, body}] olarak yazar (iş akışı bunlardan issue açar).
 */
import { readFileSync, writeFileSync } from "node:fs";

const WAGE_TOPIC = /lohn|löhne|gehalt|gehälter|entgelt|mindest|sonderzahlung|kv-abschluss/i;

export function newestValidFrom(entry) {
  return (entry.facts || []).map((fact) => fact.validFrom).filter(Boolean).sort().at(-1) || "";
}

/** Kayda karşılık gelen katalog varyantları (aynı grup, çalışma türü örtüşüyor). */
export function matchingVariants(entry, agreements) {
  const types = entry.employmentTypes || [];
  return agreements.filter((item) => item.groupId === entry.groupId
    && (!types.length || !(item.employmentTypes || []).length || item.employmentTypes.some((type) => types.includes(type))));
}

/** Ücret başlıklarında geçen yıllardan, kayıttaki en yeni ücret yılından büyük olanlar. */
export function newerWageTopics(variant, newestYear) {
  return (variant.topics || []).filter((topic) => WAGE_TOPIC.test(topic)
    && (topic.match(/20\d\d/g) || []).some((year) => Number(year) > newestYear));
}

export function checkEntry(entry, agreements) {
  const newest = newestValidFrom(entry);
  const newestYear = Number(newest.slice(0, 4)) || 0;
  const checked = entry.checkedAt || "";
  const hits = [];
  for (const variant of matchingVariants(entry, agreements)) {
    const updated = (variant.lastContentUpdate || variant.validFrom || "").slice(0, 10);
    const topics = newerWageTopics(variant, newestYear);
    if ((updated && checked && updated > checked) || topics.length) {
      hits.push({ title: variant.title, url: variant.url, updated, topics });
    }
  }
  return { newest, checked, found: matchingVariants(entry, agreements).length, hits };
}

export function toIssue(entry, result) {
  const types = (entry.employmentTypes || []).join("/") || "all";
  const lines = [
    `\`content/kv-facts.json\` içindeki **${entry.groupId}** (${types}) kaydı en son ${result.checked || "—"} tarihinde kontrol edildi; en yeni ücret tarihi ${result.newest || "—"}.`,
    "kollektivvertrag.at'te sözleşme o tarihten sonra güncellenmiş:",
    ""
  ];
  for (const hit of result.hits) {
    lines.push(`- [${hit.title}](${hit.url}): içerik güncellemesi ${hit.updated || "—"}`);
    for (const topic of hit.topics) lines.push(`  - Yeni ücret başlığı: „${topic}"`);
  }
  lines.push("",
    "Rakamları sendika (PRO-GE, GPA, vida, GBH) belgeleriyle ya da kollektivvertrag.at ile karşılaştırıp güncelleyin (`validFrom`, kaynak URL'si). Rakam değişmediyse yalnızca `checkedAt`'i güncelleyin.",
    "Bu issue otomatik açıldı: `scripts/check-kv-updates.mjs`.");
  const newestUpdate = result.hits.map((hit) => hit.updated).filter(Boolean).sort().at(-1);
  return { groupId: entry.groupId, title: `Sözleşme güncellendi: ${entry.groupId} (${types}) ${newestUpdate || ""}`.trim(), body: lines.join("\n") };
}

function main() {
  const args = process.argv.slice(2);
  const option = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
  const jsonOut = option("--json", null);
  const catalogPath = option("--catalog", new URL("../content/collective-agreements.json", import.meta.url));
  const facts = JSON.parse(readFileSync(new URL("../content/kv-facts.json", import.meta.url), "utf8"));
  const catalog = JSON.parse(readFileSync(catalogPath, "utf8"));
  const issues = [];
  for (const entry of facts.agreements) {
    const result = checkEntry(entry, catalog.agreements || []);
    const label = `${entry.groupId} (${(entry.employmentTypes || []).join("/")})`;
    if (!result.found) {
      console.log(`${process.env.GITHUB_ACTIONS ? "::warning title=KV not in catalog::" : "MISS "}${label}`);
    } else if (result.hits.length) {
      issues.push(toIssue(entry, result));
      console.log(`${process.env.GITHUB_ACTIONS ? "::notice title=KV updated::" : "NEW  "}${label}`);
    } else {
      console.log(`ok   ${label}: checked ${result.checked}, newest ${result.newest}`);
    }
  }
  if (jsonOut) writeFileSync(jsonOut, JSON.stringify(issues, null, 2));
  console.log(`${issues.length} of ${facts.agreements.length} agreements changed since their last check.`);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
