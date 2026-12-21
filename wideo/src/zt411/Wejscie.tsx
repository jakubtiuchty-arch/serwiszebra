import React from 'react'
import { Composition, registerRoot } from 'remotion'
import dane from '../../../docs/youtube/zt411-media-out/sceny.json'
import slowa from '../../../docs/youtube/zt411-media-out/slowa.json'
import { Zt411MediaOut } from './Film'

// Lekkie wejście Remotion tylko z tym filmem (podgląd i render).
registerRoot(() => <Composition id="ZT411-Media-Out" component={Zt411MediaOut} durationInFrames={Math.round(dane.koniec * 60)} fps={60} width={1920} height={1080} defaultProps={{ dane, slowa, katalog: 'zt411-media-out', probki: 28, skala: 1 }} />)
