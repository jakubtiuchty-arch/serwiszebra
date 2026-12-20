#!/bin/bash
# Miniatury YouTube z napisami składanymi w kodzie (src/MiniaturyYT.tsx).
# miniatury-yt.sh [film …]  – bez argumentów: wszystkie, które mają miniatura-tlo.jpg
set -e
cd "$(dirname "$0")/.."
P=$(mktemp -d)
npx remotion bundle --out-dir "$P" --log=error > /dev/null
F=("$@"); [ ${#F[@]} -eq 0 ] && F=($(cd ../docs/youtube && ls -d */miniatura-tlo.jpg | xargs -n1 dirname))
for f in "${F[@]}"; do
  npx remotion still "$P" "miniatura-$f" "../docs/youtube/$f/miniatura.jpg" --image-format=jpeg --jpeg-quality=93 --log=error
  echo "$f"
done
rm -rf "$P"
