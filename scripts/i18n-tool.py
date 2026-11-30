#!/usr/bin/env python3
"""Yeni bir arayüz dili eklemek için çeviri paketi çıkarır ve çevrilmiş paketi geri yazar.

  python3 scripts/i18n-tool.py extract <dil> <paket.json> [--source en] [--term-lang <kod>]
  python3 scripts/i18n-tool.py merge   <dil> <çeviri.json> [--term-lang <kod>]

Paket üç bölümden oluşur:
  guide : content/<kaynak>.json dosyasının tamamı -> content/<dil>.json
  ui    : {"dosya": {"yol": kaynak değer}} 9 dilli sözlüklerdeki (tr, hr, ... en) her metin;
          değer metin, liste ya da nesne olabilir, yapı korunarak çevrilir
  terms : {"dosya": {"yol": {"de": [...], "en": [...]}}} arama terimleri (concepts.json, job-aliases.json);
          çeviride yalnızca hedef dildeki terim listesi verilir (çeviri değil, o dilde insanların yazdığı sözcükler)

Yol biçimi: JSON anahtarları "/" ile birleştirilir (liste sırası sayı olarak).
--term-lang: arama terimlerinin yazılacağı anahtar (varsayılan dil kodu; boş dize = terim yazma).
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / "content"
UI_FILES = ["catalog-ui", "kv-facts-ui", "pay-ui", "shared-ui", "static-pages-ui", "employer-kv", "concepts"]
TERM_FILES = ["concepts", "job-aliases"]
UI_MARKER = {"tr", "hr", "ro", "hu", "sl", "de", "en"}
TERM_MARKER = {"sh", "de", "en"}


def load(name):
    return json.loads((CONTENT / f"{name}.json").read_text(encoding="utf-8"))


def save(name, data):
    (CONTENT / f"{name}.json").write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def walk(node, path=()):
    """(yol, sözlük) çiftleri: dil sözlüğü olan her nesne."""
    if isinstance(node, dict):
        yield path, node
        for key, value in node.items():
            yield from walk(value, path + (key,))
    elif isinstance(node, list):
        for index, value in enumerate(node):
            yield from walk(value, path + (index,))


def resolve(node, path):
    for part in path:
        node = node[int(part)] if isinstance(node, list) else node[part]
    return node


def parse_path(text):
    return [int(p) if p.isdigit() else p for p in text.split("/")] if text else []


def extract(lang, out, source="en"):
    package = {"language": lang, "source": source,
               "guide": load(source), "ui": {}, "terms": {}}
    for name in UI_FILES:
        entries = {}
        for path, node in walk(load(name)):
            if UI_MARKER <= node.keys() and source in node:
                entries["/".join(map(str, path))] = node[source]
        if entries:
            package["ui"][name] = entries
    for name in TERM_FILES:
        entries = {}
        for path, node in walk(load(name)):
            if TERM_MARKER <= node.keys() and all(isinstance(node[k], list) for k in TERM_MARKER):
                entries["/".join(map(str, path))] = {"de": node["de"], "en": node["en"]}
        if entries:
            package["terms"][name] = entries
    Path(out).write_text(json.dumps(package, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    counts = {k: sum(len(v) for v in package[k].values()) for k in ("ui", "terms")}
    print(f"Wrote {out}: guide + {counts['ui']} UI entries + {counts['terms']} term lists")


def insert_after(node, key, value, after):
    """Sözlüğe yeni anahtarı 'after' anahtarından hemen sonra ekler (dosyada diller sıralı kalsın)."""
    items = [(k, v) for k, v in node.items() if k != key]
    node.clear()
    placed = False
    for k, v in items:
        node[k] = v
        if k == after:
            node[key] = value
            placed = True
    if not placed:
        node[key] = value


def merge(lang, translated_path, term_lang=None):
    term_lang = lang if term_lang is None else term_lang
    data = json.loads(Path(translated_path).read_text(encoding="utf-8"))
    if data.get("guide"):
        save(lang, data["guide"])
    missing = []
    for name, entries in data.get("ui", {}).items():
        doc = load(name)
        for path, value in entries.items():
            node = resolve(doc, parse_path(path))
            insert_after(node, lang, value, "en")
        save(name, doc)
    if term_lang:
        for name, entries in data.get("terms", {}).items():
            doc = load(name)
            for path, value in entries.items():
                node = resolve(doc, parse_path(path))
                terms = value if isinstance(value, list) else value.get(term_lang) or value.get("terms") or []
                terms = list(dict.fromkeys(t.strip() for t in terms if isinstance(t, str) and t.strip()))
                if terms:
                    insert_after(node, term_lang, terms, "en")
                else:
                    missing.append(f"{name}:{path}")
            save(name, doc)
    print(f"Merged {lang}: guide={'yes' if data.get('guide') else 'no'}, "
          f"ui files={len(data.get('ui', {}))}, term files={len(data.get('terms', {}))}")
    if missing:
        print(f"  {len(missing)} term lists empty: {missing[:5]}")


def main(argv):
    if len(argv) < 3 or argv[0] not in ("extract", "merge"):
        print(__doc__)
        return 2
    command, lang, path, *rest = argv
    options = dict(zip(rest[::2], rest[1::2]))
    if command == "extract":
        extract(lang, path, options.get("--source", "en"))
    else:
        merge(lang, path, options.get("--term-lang"))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
