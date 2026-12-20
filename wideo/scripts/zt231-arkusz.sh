#!/bin/bash
# Arkusz klatek filmu ZT231 (kompozycja w zmiennej FILM, domyślnie ZT231-Media-Out). Użycie: zt231-arkusz.sh <wynik.jpg> [co ile klatek] [od-do] [kolumny] [skala] [próbki]
set -e
cd "$(dirname "$0")/.."
OUT=$1; CO=${2:-30}; ZAK=$3; KOL=${4:-7}; SK=${5:-0.25}; PR=${6:-4}
D=$(mktemp -d "${TMPDIR:-/tmp}/zt231.XXXX"); trap 'rm -rf "$D"' EXIT
npx remotion render "${SERWIS:-src/index.ts}" "${FILM:-ZT231-Media-Out}" "$D/k" --sequence --image-format=jpeg --every-nth-frame="$CO" ${ZAK:+--frames=$ZAK} --scale="$SK" --gl=angle --concurrency="${WATKI:-3}" --log=error --props="{\"probki\":$PR,\"skala\":$SK}"
magick montage $(ls "$D"/k/*.jpeg | sort -V) -tile "${KOL}x" -geometry +3+3 "$OUT"
