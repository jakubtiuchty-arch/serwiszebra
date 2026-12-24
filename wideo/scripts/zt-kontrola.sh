#!/bin/bash
# Kontrola gotowego pliku: liczba klatek względem sceny.json, głośność, czarne i zamrożone fragmenty, mrugnięcia, arkusz z samego MP4.
# Użycie: ./scripts/zt-kontrola.sh <plik.mp4> <folder filmu> <arkusz.jpg>
set -euo pipefail
cd "$(dirname "$0")/.."
PLIK="$1"; FILM="$2"; ARK="$3"
KON=$(python3 -I -c "import json,sys;print(json.load(open(sys.argv[1]))['koniec'])" "../docs/youtube/$FILM/sceny.json")
KL=$(ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames,width,height,r_frame_rate -of csv=p=0 "$PLIK")
echo "$FILM: $KL | ma być $(python3 -I -c "print(round($KON*60))") klatek"
ffmpeg -hide_banner -nostats -i "$PLIK" -af ebur128=peak=true -f null - 2>&1 | awk '/Integrated loudness/{a=1} a&&/ I:/{printf "  głośność %s LUFS",$2} a&&/Peak:/{printf ", szczyt %s dBFS\n",$2}'
ffmpeg -hide_banner -nostats -i "$PLIK" -vf "blackdetect=d=0.1:pix_th=0.04,freezedetect=n=0.0006:d=0.8" -an -f null - 2>&1 | grep -E "black_start|freeze_(start|duration)" | sed -E 's/^\[[^]]*\] */  /' || true
python3 scripts/zt-mruganie.py "$PLIK" || true
N=$(python3 -I -c "import math;print(math.ceil($KON*2/10))")
ffmpeg -hide_banner -loglevel error -y -i "$PLIK" -vf "fps=2,scale=384:-2,tile=10x$N:padding=4:color=white" -frames:v 1 -q:v 4 "$ARK"
