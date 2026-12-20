#!/bin/bash
# Gotowe filmy z jednego lub kilku tematów serii ZT231/ZT111: własna paczka, render po kolei, kontrola pliku, arkusz i kadry wielkich słów z MP4.
# Użycie: WATKI=4 ./scripts/zt-final.sh <katalog roboczy> <katalog gotowych> <plik bez .tsx>…
set -euo pipefail
cd "$(dirname "$0")/.."
R=$1; CEL=$2; shift 2
mkdir -p "$R/kontrola"
for T in "$@"; do
  # osobny katalog, żeby podgląd robiony w trakcie renderu nie podmienił paczki
  P=$(./scripts/zt-podglad.sh "$T" "$R/gotowe")
  for s in $(node scripts/zt-seria.mjs --slugi "$T"); do
    ./scripts/zt231-render.sh "$P" "$CEL" "$s" "zebra-$s"
    ./scripts/zt-kontrola.sh "$CEL/zebra-$s.mp4" "$s" "$R/kontrola/$s.jpg" | tee "$R/kontrola/$s.txt"
  done
  rm -rf "$P" "$R/gotowe/pub-$T"
done
