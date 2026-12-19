#!/bin/bash
# Kadry kompozycji ZT231 do obejrzenia. Użycie: zt231-kadry.sh <kompozycja> <wynik.jpg> <klatki np. 0,30,60> [skala] [próbki] [kolumny]
set -e
cd "$(dirname "$0")/.."
ID=$1; OUT=$2; KL=$3; SK=${4:-0.5}; PR=${5:-8}; KOL=${6:-2}
D=$(mktemp -d "${TMPDIR:-/tmp}/zt231.XXXX")
trap 'rm -rf "$D"' EXIT
P=${SERWIS:-src/index.ts}
i=0
for k in ${KL//,/ }; do
  npx remotion still "$P" "$ID" "$D/$(printf %03d $i).jpg" --frame="$k" --image-format=jpeg --jpeg-quality=90 --scale="$SK" --gl=angle --log=error --props="{\"probki\":$PR,\"skala\":$SK}"
  i=$((i + 1))
done
magick montage "$D"/*.jpg -tile "${KOL}x" -geometry +4+4 "$OUT"
