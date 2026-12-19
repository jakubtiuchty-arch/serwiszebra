#!/bin/bash
# Arkusz klatek kompozycji: klatka co N/60 s, mały rozmiar, 4 próbki. Użycie: opaski-arkusz.sh <ID> <katalog wyjściowy> [co ile klatek] [zakres klatek od-do]
set -e
cd "$(dirname "$0")/.."
ID=$1; OUT=$2; CO=${3:-45}; ZAKRES=$4
D="$OUT/$ID"; rm -rf "$D"; mkdir -p "$D"
case $ID in *-6-*|*-7-*) SK=0.22; KAF=9;; *) SK=0.25; KAF=5;; esac
npx remotion render "${SERWIS:-src/index.ts}" "$ID" "$D" --sequence --image-format=jpeg --every-nth-frame="$CO" ${ZAKRES:+--frames=$ZAKRES} --scale=$SK --gl=angle --concurrency=3 --log=error --props="{\"probki\":4,\"skala\":$SK}"
ls "$D"/*.jpeg | sort -V | awk '{print "file \x27"$0"\x27\nduration 0.1"}' > "$D/lista.txt"
N=$(ls "$D"/*.jpeg | wc -l)
ffmpeg -v error -y -f concat -safe 0 -i "$D/lista.txt" -vf "tile=${KAF}x$(( (N + KAF - 1) / KAF )):padding=6:color=black" -frames:v 1 "$OUT/$ID.png"
rm -rf "$D"
echo "$OUT/$ID.png ($N klatek)"
