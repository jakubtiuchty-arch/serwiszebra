import React from 'react'
import { registerRoot, Still } from 'remotion'
import { MINIATURY_YT, MiniaturaYT } from '../MiniaturyYT'

// Same miniatury YouTube serii ZT220 i ZT230; katalog publiczny ma tylko potrzebne <film>/miniatura-tlo.jpg (bez całego docs/youtube)
registerRoot(() => (
  <>
    {MINIATURY_YT.filter((m) => /^zt2[23]0-/.test(m.film)).map((m) => (
      <Still key={m.film} id={`miniatura-${m.film}`} component={MiniaturaYT} width={1280} height={720} defaultProps={m} />
    ))}
  </>
))
