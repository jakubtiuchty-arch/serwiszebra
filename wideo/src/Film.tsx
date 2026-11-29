import React from 'react'
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion'
import { BanerSubskrypcji, banerLogo } from './BanerSubskrypcji'
import { napisySceny } from './napisy'
import type { DaneFilmu, Scena } from './typy'

// type, nie interface: Remotion wymaga propsów zgodnych z Record<string, unknown>
export type FilmProps = {
  katalog: string
  dane: DaneFilmu
  napisy: boolean
  lektor: string | null
}

const PRZENIKANIE = 12 // klatek

// Elementy z data-anim (np. pola modeli): po kolei lekko się powiększają i wracają
const ELEM_START = 0.6 // s od początku planszy (po przenikaniu)
const ELEM_ODSTEP = 0.22 // s między kolejnymi elementami
const ELEM_CZAS = 0.5 // s jednego „powiększenia”
const ELEM_SKALA = 0.1 // o ile się powiększa (1,10×)

const Elementy: React.FC<{ katalog: string; elementy: NonNullable<Scena['elementy']> }> = ({ katalog, elementy }) => {
  const f = useCurrentFrame()
  const { fps } = useVideoConfig()
  return (
    <>
      {elementy.map((e, i) => {
        const t0 = (ELEM_START + i * ELEM_ODSTEP) * fps
        const t1 = t0 + ELEM_CZAS * fps
        const skala = 1 + ELEM_SKALA * interpolate(f, [t0, (t0 + t1) / 2, t1], [0, 1, 0], {
          extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.quad),
        })
        return (
          <Img
            key={i}
            src={staticFile(`${katalog}/${e.src}`)}
            style={{ position: 'absolute', left: e.x, top: e.y, width: e.w, height: e.h, transform: `scale(${skala})` }}
          />
        )
      })}
    </>
  )
}

const Plansza: React.FC<{ src: string; kod: boolean; klatek: number; children?: React.ReactNode }> = ({ src, kod, klatek, children }) => {
  const f = useCurrentFrame()
  const krycie = interpolate(f, [0, PRZENIKANIE], [0, 1], { extrapolateRight: 'clamp' })
  // Plansza z kodem stoi nieruchomo — każdy ruch to rozmyte kreski po kompresji YouTube
  const skala = kod ? 1 : interpolate(f, [0, klatek], [1, 1.035])
  return (
    <AbsoluteFill style={{ opacity: krycie, backgroundColor: '#0a1228' }}>
      {/* przybliżenie obejmuje planszę i nałożone elementy, żeby się nie rozjechały */}
      <AbsoluteFill style={{ transform: `scale(${skala})` }}>
        <Img src={src} style={{ width: '100%', height: '100%' }} />
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  )
}

const Napisy: React.FC<{ sceny: Scena[] }> = ({ sceny }) => {
  const f = useCurrentFrame()
  const { fps } = useVideoConfig()
  const t = f / fps
  const napis = sceny.flatMap(napisySceny).find((n) => t >= n.od && t < n.do)
  if (!napis) return null
  return (
    <AbsoluteFill style={{ justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 22 }}>
      <div
        style={{
          maxWidth: 1640,
          padding: '10px 26px',
          borderRadius: 14,
          background: 'rgba(5, 10, 25, 0.86)',
          color: '#fff',
          fontFamily: 'Inter, sans-serif',
          fontWeight: 600,
          fontSize: 36,
          lineHeight: 1.3,
          textAlign: 'center',
        }}
      >
        {napis.tekst}
      </div>
    </AbsoluteFill>
  )
}

export const Film: React.FC<FilmProps> = ({ katalog, dane, napisy, lektor }) => {
  const { fps } = useVideoConfig()
  return (
    <AbsoluteFill style={{ backgroundColor: '#0a1228' }}>
      {dane.sceny.map((s, i) => {
        const od = Math.round(s.od * fps)
        // zakładka na przenikanie z następną planszą
        const klatek = Math.round((s.do - s.od) * fps) + (i < dane.sceny.length - 1 ? PRZENIKANIE : 0)
        return (
          <Sequence key={i} from={od} durationInFrames={klatek} name={`${s.plansza} ${s.ujecie ?? ''}`}>
            <Plansza src={staticFile(`${katalog}/plansze/${s.plansza}`)} kod={!!s.kod} klatek={klatek}>
              {s.elementy && <Elementy katalog={katalog} elementy={s.elementy} />}
            </Plansza>
          </Sequence>
        )
      })}
      {napisy && <Napisy sceny={dane.sceny} />}
      {dane.baner && (() => {
        const s = dane.sceny.find((x) => x.plansza === dane.baner!.plansza)
        if (!s) return null
        return (
          <Sequence from={Math.round((s.od + dane.baner.start) * fps)} durationInFrames={Math.round(dane.baner.dlugosc * fps)} name="baner subskrypcji">
            <BanerSubskrypcji
              logo={banerLogo(katalog)}
              dzwieki={dane.baner.dzwieki && {
                klik: staticFile(`${katalog}/${dane.baner.dzwieki.klik}`),
                dzwonek: staticFile(`${katalog}/${dane.baner.dzwieki.dzwonek}`),
              }}
            />
          </Sequence>
        )
      })()}
      {lektor && <Audio src={staticFile(`${katalog}/${lektor}`)} />}
    </AbsoluteFill>
  )
}
