#!/bin/bash
# Lekka paczka podglądu ZT411. Użycie: zt411-paczka.sh <wejście.tsx> <katalog roboczy> → drukuje ścieżkę paczki (zmienna SERWIS)
set -e
cd "$(dirname "$0")/.."
N=$(basename "$1" .tsx); R=$2
for k in opaski-efekty serwis-hc100/fonty serwis-hc100/obrazy zt231-media-out/efekty zt411-media-out; do
  mkdir -p "$R/pub/$k"; rsync -a --delete "../docs/youtube/$k/" "$R/pub/$k/"
done
rm -rf "$R/paczki/$N"; mkdir -p "$R/paczki"
npx remotion bundle "$1" --out-dir "$R/paczki/$N" --public-dir "$R/pub" > "$R/paczki/$N.log" 2>&1 || { tail -30 "$R/paczki/$N.log"; exit 1; }
echo "$R/paczki/$N"
