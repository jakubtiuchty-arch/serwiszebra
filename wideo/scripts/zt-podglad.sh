#!/bin/bash
# Paczka podglądu jednego tematu serii ZT231/ZT111 (np. Tasma): tylko filmy z tego pliku i lekki katalog plików, więc błąd w innym temacie nie przeszkadza.
# Użycie: zt-podglad.sh <plik bez .tsx> <katalog roboczy>  →  drukuje ścieżkę paczki do zmiennej SERWIS
set -e
cd "$(dirname "$0")/.."
T=$1; R=$2
mkdir -p out/podglad "$R/pub-$T" "$R/paczki"
node scripts/zt-seria.mjs --podglad "$T" "out/podglad/$T.tsx"
for k in opaski-efekty serwis-hc100/fonty serwis-hc100/obrazy zt-efekty zt231-media-out/efekty zt231-docisk/efekty zt231-kreski/efekty zt111-dioda/efekty; do
  mkdir -p "$R/pub-$T/$k"; rsync -a --delete "../docs/youtube/$k/" "$R/pub-$T/$k/"
done
for s in $(node scripts/zt-seria.mjs --slugi "$T"); do mkdir -p "$R/pub-$T/$s"; rsync -a --include='*.mp3' --exclude='*' "../docs/youtube/$s/" "$R/pub-$T/$s/"; done
rm -rf "$R/paczki/$T"
npx remotion bundle "out/podglad/$T.tsx" --out-dir "$R/paczki/$T" --public-dir "$R/pub-$T" > "$R/paczki/$T.log" 2>&1 || { tail -30 "$R/paczki/$T.log"; exit 1; }
echo "$R/paczki/$T"
