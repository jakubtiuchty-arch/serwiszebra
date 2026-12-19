#!/bin/zsh
# Szybki podgląd filmu serwis-hc100: pół rozdzielczości, 5 próbek na klatkę. Argumenty dodatkowe trafiają do remotion (np. --frames=0-600)
cd "$(dirname "$0")/.." && npx remotion render src/index.ts Serwis-HC100 out/hc100-podglad.mp4 --gl=angle --scale=0.5 --concurrency=4 --log=error --props='{"probki":5,"skala":0.5}' "$@"
