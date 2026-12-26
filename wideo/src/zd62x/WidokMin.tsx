import React from 'react'
import { Composition, registerRoot } from 'remotion'
import { MIN, MiniaturyZD } from './Miniatury'
registerRoot(() => <>{MiniaturyZD.map(({ id, w, C }) => <Composition key={id} id={id} component={C} durationInFrames={Object.keys(MIN[w]).length} fps={60} width={1920} height={1080} defaultProps={{ probki: 8, skala: 0.35 }} />)}</>)
