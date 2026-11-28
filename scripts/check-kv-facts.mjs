#!/usr/bin/env node
/**
 * content/kv-facts.json içinde yeniden kontrol zamanı gelmiş kayıtları listeler.
 * GitHub Actions'ta ::warning:: satırları üretir; dağıtımı durdurmaz (çıkış kodu 0).
 * --strict verilirse bayat kayıt varsa 1 ile çıkar.
 *
 *   node scripts/check-kv-facts.mjs [--strict] [--today 2027-05-01]
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { staleness, CHECK_MAX_DAYS, PAY_MAX_DAYS } = require("../assets/kv-facts.js");

const args = process.argv.slice(2);
const strict = args.includes("--strict");
const todayArg = args[args.indexOf("--today") + 1];
const today = args.includes("--today") ? new Date(`${todayArg}T00:00:00Z`) : new Date();

const facts = JSON.parse(readFileSync(new URL("../content/kv-facts.json", import.meta.url), "utf8"));
let due = 0;
for (const entry of facts.agreements) {
  const label = `${entry.groupId} (${(entry.employmentTypes || []).join("/") || "all"})`;
  const result = staleness(entry, today);
  const unreviewed = entry.reviewed ? "" : " [not reviewed]";
  if (result.stale) {
    due += 1;
    const why = result.reasons.map((reason) => reason === "checked"
      ? `checkedAt ${entry.checkedAt} is ${result.checkedDays} days old (> ${CHECK_MAX_DAYS})`
      : `newest pay date is ${result.payDays} days old (> ${PAY_MAX_DAYS})`).join("; ");
    console.log(`${process.env.GITHUB_ACTIONS ? "::warning title=KV facts due::" : "DUE  "}${label}: ${why}${unreviewed}`);
  } else {
    console.log(`ok   ${label}: checked ${result.checkedDays} days ago${unreviewed}`);
  }
}
console.log(`${due} of ${facts.agreements.length} entries due for re-check.`);
process.exit(strict && due ? 1 : 0);
