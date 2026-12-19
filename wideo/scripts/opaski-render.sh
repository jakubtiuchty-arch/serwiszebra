#!/bin/bash
# Pełny render serii o drukarkach opasek: obraz 1080p60, dźwięk do −14 LUFS (ogranicznik −1,5 dB), gotowy plik w katalogu filmów.
# Użycie: opaski-render.sh <paczka z „remotion bundle”> <katalog gotowych> <ID kompozycji>…
set -e
cd "$(dirname "$0")/.."
PACZKA=$1; CEL=$2; shift 2
mkdir -p out "$CEL"
for ID in "$@"; do
  KAT=$(grep "id: '$ID'" src/opaski/lista.ts | sed -E "s/.*katalog: '([^']+)'.*/\1/")
  SUR="out/$KAT-surowy.mp4"
  npx remotion render "$PACZKA" "$ID" "$SUR" --gl=angle --concurrency=5 --crf=16 --color-space=bt709 --log=error
  L=$(ffmpeg -hide_banner -nostats -i "$SUR" -af ebur128=framelog=quiet -f null - 2>&1 | awk '/I:/{v=$2} END{print v}')
  WZM=$(python3 -c "print(round(-14-($L),2))")
  # ogranicznik zabiera trochę głośności, więc drugi pomiar koryguje wzmocnienie
  for _ in 1 2; do
    ffmpeg -v error -y -i "$SUR" -vn -af "aresample=192000,volume=${WZM}dB,alimiter=limit=0.84:attack=2:release=60:level=disabled,aresample=48000" -c:a pcm_s24le "out/$KAT.wav"
    L=$(ffmpeg -hide_banner -nostats -i "out/$KAT.wav" -af ebur128=framelog=quiet -f null - 2>&1 | awk '/I:/{v=$2} END{print v}')
    WZM=$(python3 -c "print(round($WZM+(-14-($L)),2))")
  done
  ffmpeg -v error -y -i "$SUR" -i "out/$KAT.wav" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -movflags +faststart "$CEL/$KAT.mp4"
  rm -f "$SUR" "out/$KAT.wav"
  echo "gotowe $KAT (LUFS $L)"
done
