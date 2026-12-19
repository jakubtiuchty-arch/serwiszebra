#!/bin/bash
# Nowa ścieżka dźwiękowa w gotowych filmach serii, bez ponownego renderu obrazu (obraz kopiowany bez zmian).
# Użycie: opaski-dzwiek.sh <paczka z „remotion bundle”> <katalog filmów z obrazem> <katalog gotowych> <ID kompozycji>…
set -e
cd "$(dirname "$0")/.."
PACZKA=$1; OBRAZ=$2; CEL=$3; shift 3
mkdir -p out "$CEL"
for ID in "$@"; do
  KAT=$(grep "id: '$ID'" src/opaski/lista.ts | sed -E "s/.*katalog: '([^']+)'.*/\1/")
  SUR="out/$KAT-dzwiek.wav"
  npx remotion render "$PACZKA" "$ID" "$SUR" --codec=wav --props='{"tylkoDzwiek":true}' --concurrency=2 --log=error
  L=$(ffmpeg -nostdin -hide_banner -nostats -i "$SUR" -af ebur128=framelog=quiet -f null - 2>&1 | awk '/I:/{v=$2} END{print v}')
  WZM=$(python3 -c "print(round(-14-($L),2))")
  for _ in 1 2; do
    ffmpeg -nostdin -v error -y -i "$SUR" -af "aresample=192000,volume=${WZM}dB,alimiter=limit=0.84:attack=2:release=60:level=disabled,aresample=48000" -c:a pcm_s24le "out/$KAT.wav"
    L=$(ffmpeg -nostdin -hide_banner -nostats -i "out/$KAT.wav" -af ebur128=framelog=quiet -f null - 2>&1 | awk '/I:/{v=$2} END{print v}')
    WZM=$(python3 -c "print(round($WZM+(-14-($L)),2))")
  done
  ffmpeg -nostdin -v error -y -i "$OBRAZ/$KAT.mp4" -i "out/$KAT.wav" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -movflags +faststart "$CEL/$KAT.mp4"
  rm -f "$SUR" "out/$KAT.wav"
  echo "gotowe $KAT (LUFS $L)"
done
