#!/usr/bin/env bash
# Üretilen veri dosyalarını yerelde hazırlar (depoda tutulmazlar, yalnızca GitHub Pages'te yayımlanır):
#   content/collective-agreements.json  (kollektivvertrag.at kataloğu)
#   content/search-index.json           (scripts/build-search-index.py)
#   content/topic-concepts.json         (scripts/build-topic-map.mjs)
#
# Kullanım:
#   scripts/build-data.sh            # katalog yoksa yayındaki kopyayı indirir, sonra indeksleri kurar
#   scripts/build-data.sh --refresh  # kataloğu kaynaktan yeniden çeker (birkaç dakika sürer)
# Testlerden ve yerel sunucudan önce bir kez çalıştırın.
set -euo pipefail
cd "$(dirname "$0")/.."

SITE="${HAKLAR_SITE:-https://kinefi.github.io/haklar}"
CATALOG=content/collective-agreements.json

if [ "${1:-}" = "--refresh" ]; then
  python3 scripts/update-kv-catalog.py
elif [ ! -s "$CATALOG" ]; then
  echo "Downloading the published catalog from $SITE ..."
  if ! curl -fsSL "$SITE/$CATALOG" -o "$CATALOG"; then
    rm -f "$CATALOG"
    echo "Download failed; fetching from kollektivvertrag.at instead." >&2
    python3 scripts/update-kv-catalog.py
  fi
fi

python3 scripts/build-search-index.py
node scripts/build-topic-map.mjs
