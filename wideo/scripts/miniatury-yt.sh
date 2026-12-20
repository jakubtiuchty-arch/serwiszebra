#!/bin/bash
# Miniatury YouTube z napisami składanymi w kodzie (src/MiniaturyYT.tsx).
# miniatury-yt.sh [film …]  – bez argumentów: wszystkie, które mają miniatura-tlo.jpg
set -e
cd "$(dirname "$0")/.."
P=$(mktemp -d)
npx remotion bundle --out-dir "$P" --log=error > /dev/null
F=("$@"); [ ${#F[@]} -eq 0 ] && F=($(cd ../docs/youtube && ls -d */miniatura-tlo.jpg | xargs -n1 dirname))
printf '%s\n' "${F[@]}" | xargs -P 4 -I{} sh -c 'npx remotion still "$0" "miniatura-{}" "../docs/youtube/{}/miniatura.jpg" --image-format=jpeg --jpeg-quality=93 --log=error && echo "{}"' "$P"
rm -rf "$P"
