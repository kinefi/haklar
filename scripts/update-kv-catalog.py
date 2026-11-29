#!/usr/bin/env python3
"""Refresh the static collective-agreement index from the public A–Z catalogue."""

import json
import re
import sys
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from html.parser import HTMLParser
from urllib.error import HTTPError, URLError
from urllib.parse import parse_qs, urlencode, urljoin, urlparse, urlunparse
from urllib.request import Request, urlopen
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent
SITEMAP_URL = "https://www.kollektivvertrag.at/sitemap"
BASE_URL = "https://www.kollektivvertrag.at"
OUTPUT = ROOT / "content" / "collective-agreements.json"
USER_AGENT = "HaklarPublicRightsGuide/1.0"
POPULAR_GROUPS = {
    "hotel-gastgewerbe": 1,
    "handelsangestellte": 2,
    "handelsarbeiter": 3,
    "it-kv-edv-kv": 4,
    "bauindustrie-baugewerbe": 5,
    "gueterbefoerderungsgewerbe": 6,
    "sozialwirtschaft-oesterreich-swoe": 7,
    "mobile-pflege-betreuungsdienste": 8,
}


class UnavailableAgreement(ValueError):
    pass


class SitemapParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.href = None
        self.label = []
        self.entries = []

    def handle_starttag(self, tag, attrs):
        if tag == "a":
            self.href = dict(attrs).get("href")
            self.label = []

    def handle_data(self, data):
        if self.href:
            self.label.append(data)

    def handle_endtag(self, tag):
        if tag == "a" and self.href:
            url = urljoin(BASE_URL, self.href)
            if url.startswith(f"{BASE_URL}/kv?"):
                name = re.sub(r"\s+", " ", "".join(self.label)).strip()
                if name:
                    self.entries.append({"title": name, "url": url})
            self.href = None


class AgreementParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.group_data = None

    def handle_starttag(self, tag, attrs):
        if tag == "ex-kv-dashboard":
            self.group_data = dict(attrs).get("data-variant-group-json")


def fetch(url):
    request = Request(url, headers={"User-Agent": USER_AGENT})
    with urlopen(request, timeout=30) as response:
        return response.read().decode("utf-8", errors="replace")


# Konu nesnelerinde kimlik alanı bulunamazsa hangi alanların olduğu burada toplanır ve iş günlüğüne yazılır
# (bölüm derin bağlantıları için doğru alanı bulmak amacıyla).
TOPIC_KEY_SAMPLES = set()
TOPIC_ID_KEYS = {}


def topic_id(topic):
    """Kaynaktaki konu nesnesinin kimliği (alan adı kaynakta 'id' veya 'topicId' olabilir)."""
    for key in ("id", "topicId", "topic-id", "topicID", "key", "anchor", "number", "nr"):
        value = topic.get(key)
        if value not in (None, ""):
            TOPIC_ID_KEYS[key] = TOPIC_ID_KEYS.get(key, 0) + 1
            return str(value)
    return None


def group_id_of(url):
    return parse_qs(urlparse(url).query).get("variant-group-id", [""])[0]


def previous_records():
    """Önceki çalıştırmanın kayıtları (groupId -> kayıtlar); okunamayan sayfalar için yedek."""
    try:
        old = json.loads(OUTPUT.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return {}
    by_group = {}
    for record in old.get("agreements", []):
        by_group.setdefault(record.get("groupId"), []).append(record)
    return by_group


def load_entry(entry):
    time.sleep(0.15)
    page = fetch(entry["url"])
    parser = AgreementParser()
    parser.feed(page)
    if not parser.group_data:
        raise ValueError(f"No agreement metadata found for {entry['title']}")

    group = json.loads(parser.group_data)
    if "errorMessage" in group:
        message = group["errorMessage"]
        if "Variant group ID nicht gefunden" in message:
            raise UnavailableAgreement(message)
        raise ValueError(f"Source error for {entry['title']}: {message}")

    query = parse_qs(urlparse(entry["url"]).query)
    group_id = query.get("variant-group-id", [""])[0]
    requested_variant = query.get("variant-id", [""])[0]
    variants = group.get("variants", {}).get("items") or []
    if not variants and group.get("variant"):
        variants = [group["variant"]]
    if not variants:
        raise ValueError(f"No agreement variants found for {entry['title']}")

    variant_ids = {variant.get("id") for variant in variants}
    popular_variant_id = requested_variant
    if group_id in POPULAR_GROUPS and popular_variant_id not in variant_ids:
        broadest_variant = max(
            variants,
            key=lambda item: len((item.get("facetMapping") or {}).get("provinces", [])),
        )
        popular_variant_id = broadest_variant.get("id")

    records = []
    for variant in variants:
        sample = next((topic for topic in variant.get("topics", []) if topic.get("title")), None)
        if sample is not None and topic_id(sample) is None:
            TOPIC_KEY_SAMPLES.add(tuple(sorted(sample.keys())))
        variant_id = variant.get("id")
        if not variant_id:
            continue
        validity = (variant.get("properties") or {}).get("validity") or {}
        topics = [topic for topic in variant.get("topics", []) if topic.get("title")]
        parsed_url = urlparse(entry["url"])
        variant_query = parse_qs(parsed_url.query)
        variant_query["variant-id"] = [variant_id]
        variant_url = urlunparse(parsed_url._replace(query=urlencode(variant_query, doseq=True)))
        records.append({
            "title": variant.get("name") or group.get("title") or entry["title"],
            "url": variant_url,
            "groupId": group_id,
            "variantId": variant_id,
            "validFrom": validity.get("validFrom"),
            "lastContentUpdate": validity.get("lastContentUpdate"),
            "employmentTypes": (variant.get("facetMapping") or {}).get("employmentTypes", []),
            "regions": (variant.get("facetMapping") or {}).get("provinces", []),
            "unions": (variant.get("properties") or {}).get("unions", []),
            "topics": [topic["title"] for topic in topics],
            # Konu kimlikleri: kollektivvertrag.at bağlantısındaki topic-id parametresi için.
            # Kaynakta kimlik yoksa alan yazılmaz; arayüz o zaman sözleşmenin başına bağlanır.
            **({"topicIds": [topic_id(topic) for topic in topics]}
               if topics and all(topic_id(topic) is not None for topic in topics) else {}),
            "popularOrder": (
                POPULAR_GROUPS.get(group_id)
                if variant_id == popular_variant_id
                else None
            ),
        })
    if not records:
        raise ValueError(f"No named agreement variants found for {entry['title']}")
    return records


def main():
    parser = SitemapParser()
    parser.feed(fetch(SITEMAP_URL))
    entries = list({entry["url"]: entry for entry in parser.entries}.values())
    if not entries:
        raise RuntimeError("The official A–Z catalogue returned no agreement entries.")

    previous = previous_records()
    results = []
    failures = []
    unavailable = []
    with ThreadPoolExecutor(max_workers=4) as executor:
        tasks = {executor.submit(load_entry, entry): entry for entry in entries}
        for task in as_completed(tasks):
            entry = tasks[task]
            try:
                results.extend(task.result())
            except UnavailableAgreement as error:
                unavailable.append({"title": entry["title"], "url": entry["url"], "reason": str(error)})
                print(f"Unavailable in source: {entry['title']}: {error}", file=sys.stderr)
            except (HTTPError, URLError, TimeoutError, ValueError, json.JSONDecodeError) as error:
                kept = previous.get(group_id_of(entry["url"]), [])
                results.extend(kept)
                failures.append({"title": entry["title"], "url": entry["url"], "error": str(error),
                                 "keptPreviousRecords": len(kept)})
                print(f"Could not read {entry['title']}: {error} (kept {len(kept)} previous records)",
                      file=sys.stderr)

    # Aynı varyant hem yeni hem eski kayıtlardan gelirse bir kez tut.
    results = list({record["variantId"]: record for record in results}.values())
    results.sort(key=lambda item: (item["popularOrder"] is None, item["popularOrder"] or 999, item["title"].casefold()))
    document = {
        "source": SITEMAP_URL,
        "retrievedAt": datetime.now(timezone.utc).date().isoformat(),
        "listingCount": len(entries),
        "entryCount": len(results),
        "unavailableListings": unavailable,
        "agreements": results,
        "failures": failures,
    }
    # Küçük tutulur: dosya depoda değil, yalnızca yayında; tarayıcı her hafta indirir.
    OUTPUT.write_text(json.dumps(document, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(
        f"Wrote {len(results)} agreement variants from {len(entries)} catalogue listings "
        f"to {OUTPUT.relative_to(ROOT)}; {len(unavailable)} listings no longer exist."
    )
    with_ids = sum(1 for record in results if record.get("topicIds"))
    print(f"Topic ids found for {with_ids} of {len(results)} variants (fields: {TOPIC_ID_KEYS}).")
    sample = next((record for record in results if record.get("topicIds")), None)
    if sample:
        print(f"Example topic ids ({sample['groupId']}): {sample['topicIds'][:3]}")
    for keys in sorted(TOPIC_KEY_SAMPLES)[:5]:
        print(f"::notice title=KV topic fields without id::{', '.join(keys)}", file=sys.stderr)
    # Birkaç geçici hata yayını durdurmasın: eski kayıtlar korunur, sayfada uyarı gösterilir.
    # Hatalar çoksa (kaynak değişmiş olabilir) iş başarısız olur ki biri baksın.
    allowed = max(10, len(entries) // 20)
    if len(failures) > allowed:
        raise RuntimeError(f"{len(failures)} agreement pages could not be read (limit {allowed}).")
    if failures:
        print(f"[uyarı] {len(failures)} sayfa okunamadı; önceki kayıtlar korundu.", file=sys.stderr)


if __name__ == "__main__":
    main()
