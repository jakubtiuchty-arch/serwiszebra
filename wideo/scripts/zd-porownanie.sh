#!/bin/bash
# Paczka filmu porównawczego ZD220/ZD230 (src/zd220/Porownanie.tsx, folder docs/youtube/zd220-zd230-porownanie).
# Użycie: zd-porownanie.sh <katalog roboczy>  →  drukuje ścieżkę paczki do zmiennej SERWIS (zt-kadry.mjs) i do zt231-render.sh
set -e
cd "$(dirname "$0")/.."
R=$1; N=zd-porownanie; F=zd220-zd230-porownanie
mkdir -p out/podglad "$R/pub-$N/$F" "$R/paczki"
cat > "out/podglad/$N.tsx" <<T
// Plik generowany przez scripts/zd-porownanie.sh
import React from 'react'
import { Composition, Still, registerRoot } from 'remotion'
import { MiniaturaPorownanie, PorownanieZd } from '../../src/zd220/Porownanie'
import dane from '../../../docs/youtube/$F/sceny.json'
import slowa from '../../../docs/youtube/$F/slowa.json'
registerRoot(() => <><Still id="$F-tlo" component={MiniaturaPorownanie} width={1920} height={1080} defaultProps={{ probki: 48, skala: 4 / 3 }} /><Composition id="$F" component={PorownanieZd} durationInFrames={Math.round(dane.koniec * 60)} fps={60} width={1920} height={1080} defaultProps={{ dane, slowa, katalog: '$F', probki: 20, skala: 1 }} /></>)
T
for k in opaski-efekty serwis-hc100/fonty serwis-hc100/obrazy zt-efekty zt231-media-out/efekty zt231-docisk/efekty zt231-kreski/efekty zt111-dioda/efekty; do
  mkdir -p "$R/pub-$N/$k"; rsync -a --delete "../docs/youtube/$k/" "$R/pub-$N/$k/"
done
rsync -a --include='*.mp3' --exclude='*' "../docs/youtube/$F/" "$R/pub-$N/$F/"
rm -rf "$R/paczki/$N"
npx remotion bundle "out/podglad/$N.tsx" --out-dir "$R/paczki/$N" --public-dir "$R/pub-$N" > "$R/paczki/$N.log" 2>&1 || { tail -30 "$R/paczki/$N.log"; exit 1; }
echo "$R/paczki/$N"
