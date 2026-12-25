import React from 'react'
import { Composition, registerRoot } from 'remotion'
import { Miniatury } from './Miniatury'
import { MIN220, MIN230 } from './Miniatury200'

// Szybki podgląd podkładów miniatur ZT220 i ZT230 bez reszty projektu: npx remotion bundle src/zt231/WidokMin200.tsx --public-dir <lekki katalog>
registerRoot(() => (
  <>
    {([['ZT220', MIN220], ['ZT230', MIN230]] as const).map(([w, M]) => (
      <Composition key={w} id={`${w}-Miniatury`} component={Miniatury} durationInFrames={Object.keys(M).length} fps={60} width={1920} height={1080} defaultProps={{ wersja: w, probki: 8, skala: 0.35 }} />
    ))}
  </>
))
