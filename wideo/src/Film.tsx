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

// Elementy z data-anim (np. pola modeli) powiększają się po kolei, zsynchronizowane z lektorem:
// pierwszy ~1 s po początku mowy w scenie, ostatni osiąga pełne powiększenie dokładnie, gdy lektor kończy.
const ELEM_PO_STARCIE = 1.0 // s od początku mowy do szczytu pierwszego elementu
const ELEM_SKALA = 0.25 // pełne powiększenie: 1,25×
const ELEM_CZAS_MAX = 1.3 // s jednego powiększenia (narastanie + powrót), najwyżej
const ELEM_CZAS_MIN = 0.8
// Element z „pojawia”: w tej chwili wskakuje (krycie 0 → 1 i skala → 1 z lekkim odbiciem). Skala startowa
// zależy od szerokości: krótki napis (NIE, ~330 px) ok. 1,36×, boks na całą szerokość Shorta ok. 1,12×
const POJAW_KRYCIE = 0.12 // s
const POJAW_SKALA = 0.3 // s
const pojawStart = (w: number) => 1 + Math.min(0.4, 120 / w)

const Elementy: React.FC<{ katalog: string; elementy: NonNullable<Scena['elementy']>; mowaOd: number; mowaDo: number }> = ({
  katalog, elementy, mowaOd, mowaDo,
}) => {
  const f = useCurrentFrame()
  const { fps } = useVideoConfig()
  const pulsujace = elementy.filter((e) => e.pojawia === undefined)
  const n = pulsujace.length
  const pierwszy = Math.min(mowaOd + ELEM_PO_STARCIE, mowaDo)
  const odstep = n > 1 ? (mowaDo - pierwszy) / (n - 1) : 0
  const czas = Math.max(ELEM_CZAS_MIN, Math.min(ELEM_CZAS_MAX, odstep * 1.1 || ELEM_CZAS_MAX))
  return (
    <>
      {elementy.map((e, j) => {
        if (e.pojawia !== undefined) {
          const start = e.pojawia * fps
          const krycie = interpolate(f, [start, start + POJAW_KRYCIE * fps], [0, 1], {
            extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
          })
          const k = interpolate(f, [start, start + POJAW_SKALA * fps], [0, 1], {
            extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.back(2)),
          })
          return (
            <Img
              key={j}
              src={staticFile(`${katalog}/${e.src}`)}
              style={{
                position: 'absolute', left: e.x, top: e.y, width: e.w, height: e.h,
                opacity: krycie, transform: `scale(${pojawStart(e.w) - (pojawStart(e.w) - 1) * k})`, zIndex: 2,
              }}
            />
          )
        }
        const i = pulsujace.indexOf(e)
        const szczyt = (pierwszy + i * odstep) * fps
        const pol = (czas / 2) * fps
        const k = interpolate(f, [szczyt - pol, szczyt, szczyt + pol], [0, 1, 0], {
          extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic),
        })
        return (
          <Img
            key={j}
            src={staticFile(`${katalog}/${e.src}`)}
            style={{
              position: 'absolute', left: e.x, top: e.y, width: e.w, height: e.h,
              transform: `scale(${1 + ELEM_SKALA * k})`, zIndex: k > 0.001 ? 2 : 1,
            }}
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
              {s.elementy && (
                <Elementy
                  katalog={katalog}
                  elementy={s.elementy}
                  mowaOd={(s.tekstOd ?? s.od + 0.35) - s.od}
                  mowaDo={(s.tekstDo ?? s.do - 0.5) - s.od}
                />
              )}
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
      {dane.muzyka && (
        <Audio src={staticFile(`${katalog}/${dane.muzyka.plik}`)} volume={(f) => glosnoscMuzyki(f / fps, dane)} />
      )}
    </AbsoluteFill>
  )
}

// Podkład cichszy, gdy lektor mówi (z łagodnym przejściem ok. 0,35 s przed mową i 0,45 s po niej)
const odcinek = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)))
const glosnoscMuzyki = (t: number, dane: DaneFilmu) => {
  const pod = dane.muzyka?.podGlosem ?? 0.1
  const przerwa = dane.muzyka?.przerwa ?? 0.18
  let g = przerwa
  for (const s of dane.sceny) {
    const od = s.tekstOd ?? s.od
    const doo = s.tekstDo ?? s.do
    const k = Math.min(odcinek(t, od - 0.35, od), 1 - odcinek(t, doo, doo + 0.45))
    g = Math.min(g, przerwa + (pod - przerwa) * k)
  }
  return g
}
