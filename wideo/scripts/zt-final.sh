#!/bin/bash
# Gotowe filmy z jednego lub kilku tematów serii ZT231/ZT111: własna paczka, render po kolei, kontrola pliku, arkusz i kadry wielkich słów z MP4.
# Użycie: WATKI=4 ./scripts/zt-final.sh <katalog roboczy> <katalog gotowych> <plik bez .tsx>…   (seria ZT411/ZT421: zt411/<plik>)
set -euo pipefail
cd "$(dirname "$0")/.."
R=$1; CEL=$2; shift 2
mkdir -p "$R/kontrola"
for T in "$@"; do
  # osobny katalog, żeby podgląd robiony w trakcie renderu nie podmienił paczki
  P=$(./scripts/zt-podglad.sh "$T" "$R/gotowe")
  KAT=zt231; TT=$T; N=$T
  case "$T" in */*) KAT=${T%%/*}; TT=${T#*/}; N="$KAT-$TT";; esac
  for s in $(ZT_KAT=$KAT node scripts/zt-seria.mjs --slugi "$TT"); do
    # TYLKO='^zd2[23]0t' = tylko filmy o pasujących nazwach
    if [ -n "${TYLKO:-}" ] && ! grep -Eq "$TYLKO" <<< "$s"; then continue; fi
    ./scripts/zt231-render.sh "$P" "$CEL" "$s" "zebra-$s"
    ./scripts/zt-kontrola.sh "$CEL/zebra-$s.mp4" "$s" "$R/kontrola/$s.jpg" | tee "$R/kontrola/$s.txt"
  done
  rm -rf "$P" "$R/gotowe/pub-$N"
done
