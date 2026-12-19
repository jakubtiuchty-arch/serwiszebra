import React, { useMemo } from 'react'
import { AbsoluteFill, Audio, Easing, Img, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { Plotno, useZasoby } from '../hc100/Zasoby'
import { obrysSvg } from '../hc100/model'
import { naEkran } from '../hc100/silnik'
import { Dz, FONT, KAT, Napis, OUT, PAN, P_CEL, SZARY, TLO, TUSZ, clamp01, k, lerp, type Tf } from '../hc100/wspolne'
import { FILMY, OSTATNIA, type Dzw, type NazwaFilmu } from './filmy'
import type { Ctx, Dane, Slowa } from './ruchy'

// Seria „jedna usterka = jeden film” o drukarkach opasek Zebra HC100 i ZD510-HC (ten sam model 3D, inny napis i fakty).

export type OpaskiProps = { film: NazwaFilmu; zd: boolean; dane: Dane; slowa: Slowa; katalog: string; probki?: number; skala?: number; tylkoDzwiek?: boolean }

// efekty z ElevenLabs (wideo/scripts/opaski-efekty.py): moment uderzenia w każdym pliku
const ATAK: Record<Dzw['p'], number> = { klik: 0.1, wysun: 0.13, kaseta: 0.48, pokrywa: 0.23, szum: 0.24, oderwij: 0.39, nozyczki: 0.4, druk: 0 }
const IRIS = 0.5

const glosnoscMuzyki = (t: number, dane: Dane) => {
  let g = 0.6
  for (const s of dane.sceny) {
    const od = s.tekstOd ?? s.od
    const doo = s.tekstDo ?? s.do
    g = Math.min(g, lerp(0.6, 0.27, Math.min(k(t, od - 0.22, od), 1 - k(t, doo, doo + 0.3))))
  }
  return g * (1 - k(t, dane.koniec - 1.2, dane.koniec))
}

export const OpaskiFilm: React.FC<OpaskiProps> = ({ film, zd, dane, slowa, katalog, probki = 20, skala = 1, tylkoDzwiek = false }) => {
  const frame = useCurrentFrame()
  const { fps, width: w, height: h } = useVideoConfig()
  const plan = useZasoby(zd ? 'ZD510-HC' : 'HC100')
  const t = frame / fps
  const pion = h > w
  const { T, def } = useMemo(() => {
    const T: Tf = (scena, slowo, n = 1) => {
      const l = slowa.sceny[scena - 1].filter((x) => x.s === slowo)
      if (l.length < n) throw new Error(`${katalog}: brak słowa „${slowo}” (${n}) w scenie ${scena}`)
      return l[n - 1].t
    }
    const ctx: Ctx = { T, S: (n) => dane.sceny[n - 1].od, zd, kon: dane.koniec }
    const def = FILMY[film](ctx)
    // napis nie przechodzi na następne ujęcie, jeśli zdążył wybrzmieć
    for (const l of def.L) {
      const ost = l.grupy[l.grupy.length - 1].od
      const c = def.U.find((u) => u.od > ost + 0.4 && u.od > l.od + 0.5)
      if (c) l.doo = Math.min(l.doo, c.od - 0.15)
    }
    return { T, def }
  }, [film, zd, dane, slowa, katalog])
  const U = def.U
  const dzwiek = (
    <>
      <Audio src={staticFile(`${katalog}/lektor.mp3`)} />
      <Audio src={staticFile(`${katalog}/muzyka.mp3`)} volume={(f) => glosnoscMuzyki(f / fps, dane)} />
      {def.D.map((d, j) => (
        <Dz key={`d${j}`} plik={`${d.p}.mp3`} t={d.t} atak={ATAK[d.p]} kat="opaski-efekty/" g={d.g} fps={fps} dl={d.dl} />
      ))}
    </>
  )
  if (tylkoDzwiek) return <AbsoluteFill>{dzwiek}</AbsoluteFill>

  let i = U.length - 1
  while (i > 0 && t < U[i].od) i--
  const nast = U[i + 1]
  const irisT = nast?.wejscie ? clamp01((t - (nast.od - IRIS * 0.62)) / IRIS) : 0
  const wcz = U[i].wejscie ? clamp01((t - (U[i].od - IRIS * 0.62)) / IRIS) : 1
  const wIris = irisT > 0 ? { p: irisT, u: nast!, pod: U[i] } : wcz < 1 ? { p: wcz, u: U[i], pod: U[i - 1] } : null
  const baza = wIris ? wIris.pod : U[i]

  const iris = () => {
    if (!wIris || !plan) return null
    plan.d.zeruj()
    const kadr = wIris.pod.poza(plan.d, t).kadr
    const c = naEkran(kadr, P_CEL, w, h)
    const l = naEkran(kadr, [-3.175, PAN.y, PAN.z], w, h)
    const r = naEkran(kadr, [3.175, PAN.y, PAN.z], w, h)
    const s0 = Math.hypot(r[0] - l[0], r[1] - l[1]) / 336
    return {
      cx: lerp(c[0], w / 2, wIris.p),
      cy: lerp(c[1], h / 2, wIris.p),
      s: Math.exp(lerp(Math.log(s0), Math.log(pion ? 14 : 8.6), k(wIris.p, 0, 1, Easing.in(Easing.poly(1.9))))),
      pas: lerp(1.0, 1.22, k(wIris.p, 0, 0.6)),
    }
  }
  const ir = iris()
  const n = OSTATNIA[film]
  const opK = T(n, 'zgłoś')
  const ad = T(n, 'serwis')
  const li = pion ? T(n, 'zebry') + 0.3 : T(n, 'link')
  const nad = plan && def.nad ? (plan.d.zeruj(), def.nad(plan, t)) : null

  return (
    <AbsoluteFill style={{ backgroundColor: TLO, fontFamily: FONT, overflow: 'hidden' }}>
      {plan && <Plotno plan={plan} t={t} poza={baza.poza} probki={probki} skala={skala} w={w} h={h} />}
      {nad}
      {def.L.map((l, j) => (
        <Napis key={j} l={l} t={t} />
      ))}
      {t > opK - 0.1 && !pion && (
        <>
          <div style={{ position: 'absolute', left: 1010, top: 92, width: 830 }}>
            <div style={{ fontSize: 80, fontWeight: 700, letterSpacing: '-0.025em', color: TUSZ, opacity: k(t, ad - 0.05, ad + 0.2), transform: `translateY(${(1 - k(t, ad - 0.05, ad + 0.25, OUT)) * 18}px)` }}>serwis-zebry.pl</div>
            <div style={{ marginTop: 14, fontSize: 36, fontWeight: 500, color: SZARY, opacity: k(t, li - 0.05, li + 0.2) }}>Link masz w opisie ↓</div>
          </div>
          <div style={{ position: 'absolute', right: 70, bottom: 34, display: 'flex', alignItems: 'center', gap: 18, opacity: k(t, li - 0.1, li + 0.2) }}>
            <Img src={staticFile(KAT + 'obrazy/logo-takma.png')} style={{ width: 46, height: 46 }} />
            <span style={{ fontSize: 26, fontWeight: 600, color: TUSZ }}>TAKMA Autoryzowany Serwis</span>
            <div style={{ width: 2, height: 34, background: 'rgba(19,32,43,.18)' }} />
            <Img src={staticFile(KAT + 'obrazy/logo-zebra.png')} style={{ height: 54 }} />
          </div>
        </>
      )}
      {t > opK - 0.1 && pion && (
        <>
          <div style={{ position: 'absolute', left: 0, width: 1080, top: 300, textAlign: 'center' }}>
            <div style={{ fontSize: 112, fontWeight: 700, letterSpacing: '-0.03em', color: TUSZ, opacity: k(t, ad - 0.05, ad + 0.2), transform: `translateY(${(1 - k(t, ad - 0.05, ad + 0.25, OUT)) * 22}px)` }}>serwis-zebry.pl</div>
            <div style={{ marginTop: 10, fontSize: 48, fontWeight: 500, color: SZARY, opacity: k(t, li - 0.05, li + 0.2) }}>Zgłoś naprawę online</div>
          </div>
          <div style={{ position: 'absolute', left: 0, width: 1080, top: 1424, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 20, opacity: k(t, li - 0.1, li + 0.2) }}>
            <Img src={staticFile(KAT + 'obrazy/logo-takma.png')} style={{ width: 56, height: 56 }} />
            <span style={{ fontSize: 32, fontWeight: 600, color: TUSZ }}>TAKMA Autoryzowany Serwis</span>
            <div style={{ width: 2, height: 42, background: 'rgba(19,32,43,.18)' }} />
            <Img src={staticFile(KAT + 'obrazy/logo-zebra.png')} style={{ height: 64 }} />
          </div>
        </>
      )}
      {wIris && ir && plan && (
        <>
          <svg width={w} height={h} style={{ position: 'absolute', left: 0, top: 0 }}>
            <path d={obrysSvg(0)} transform={`translate(${ir.cx} ${ir.cy}) scale(${ir.s * ir.pas})`} fill={wIris.u.wejscie!.kolor} />
          </svg>
          <div style={{ position: 'absolute', inset: 0, clipPath: 'url(#iris)' }}>
            <svg width={0} height={0} style={{ position: 'absolute' }}>
              <clipPath id="iris" clipPathUnits="userSpaceOnUse">
                <path d={obrysSvg(13)} transform={`translate(${ir.cx} ${ir.cy}) scale(${ir.s})`} />
              </clipPath>
            </svg>
            <Plotno plan={plan} t={t} poza={wIris.u.poza} probki={probki} skala={skala} w={w} h={h} />
          </div>
        </>
      )}
      {dzwiek}
    </AbsoluteFill>
  )
}
