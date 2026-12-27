#!/bin/bash
# Paczka podglądu jednego tematu serii ZT231/ZT111 (np. Tasma): tylko filmy z tego pliku i lekki katalog plików, więc błąd w innym temacie nie przeszkadza.
# Użycie: zt-podglad.sh <plik bez .tsx> <katalog roboczy>  →  drukuje ścieżkę paczki do zmiennej SERWIS
# Seria ZT411/ZT421: zt-podglad.sh zt411/<plik> <katalog roboczy>  (paczka i katalog plików nazywają się wtedy zt411-<plik>); seria ZT510: zt510/<plik>
set -e
cd "$(dirname "$0")/.."
T=$1; R=$2
export ZT_KAT=zt231; EXTRA=""
case "$T" in */*) export ZT_KAT=${T%%/*}; T=${T#*/}; EXTRA="zt411-media-out/efekty";; esac
# okna programów pokazywane na monitorze (ZD220/ZD230 oraz pliki …200.tsx serii ZT220/ZT230)
OKNA62=""; case "$ZT_KAT" in zd220) EXTRA="$EXTRA zd220-okna";; zd62x|gk420) OKNA62=1;; esac
OKNA200=""; case "$T" in *200) OKNA200=1;; esac
N=$T; [ "$ZT_KAT" = zt231 ] || N="$ZT_KAT-$T"
mkdir -p out/podglad "$R/pub-$N" "$R/paczki"
node scripts/zt-seria.mjs --podglad "$T" "out/podglad/$N.tsx"
for k in opaski-efekty serwis-hc100/fonty serwis-hc100/obrazy zt-efekty zt231-media-out/efekty zt231-docisk/efekty zt231-kreski/efekty zt111-dioda/efekty $EXTRA; do
  mkdir -p "$R/pub-$N/$k"; rsync -a --delete "../docs/youtube/$k/" "$R/pub-$N/$k/"
done
# pliki …200: bez zrzutów okien z nazwą ZD220/ZD230 (30 MB)
if [ -n "$OKNA200" ]; then mkdir -p "$R/pub-$N/zd220-okna"; rsync -a --delete --delete-excluded --exclude='*zd2[23]0*' "../docs/youtube/zd220-okna/" "$R/pub-$N/zd220-okna/"; fi
# ZD620/ZD621 i GK420/GC420: tylko okna, których używa ten temat (nazwy z pliku tematu)
if [ -n "$OKNA62" ]; then mkdir -p "$R/pub-$N/zd220-okna"; rm -f "$R/pub-$N/zd220-okna/"*.png; for o in $(cd ../docs/youtube/zd220-okna && ls); do grep -q "'${o%.png}'" "src/$ZT_KAT/$T.tsx" && cp "../docs/youtube/zd220-okna/$o" "$R/pub-$N/zd220-okna/"; done; fi
for s in $(node scripts/zt-seria.mjs --slugi "$T"); do mkdir -p "$R/pub-$N/$s"; rsync -a --include='*.mp3' --exclude='*' "../docs/youtube/$s/" "$R/pub-$N/$s/"; done
rm -rf "$R/paczki/$N"
npx remotion bundle "out/podglad/$N.tsx" --out-dir "$R/paczki/$N" --public-dir "$R/pub-$N" > "$R/paczki/$N.log" 2>&1 || { tail -30 "$R/paczki/$N.log"; exit 1; }
echo "$R/paczki/$N"
