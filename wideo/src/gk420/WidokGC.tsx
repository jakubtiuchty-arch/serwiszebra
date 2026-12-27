import { odklejakGC, toryOdklejaka } from './opcje-gc'
import { ROLKA_R as ROLKA_GC, torPrzez } from './etykiety-gc'
import React from 'react'
import { AbsoluteFill, Composition, registerRoot, useCurrentFrame } from 'remotion'
import { PlanszaKoncowa, lot, jasno, type Kl } from '../zt231/Film'
import type { DrukarkaFilm as Drukarka } from './film'
import type { Wersja } from './model'
import { ZIELONY } from './model'
import { Plotno, useZasoby, type Poza } from './Zasoby'
import { ZIEL, czyscGlowice, czyscWalek, haslo, kl as kz, led, nawlekanie, otworzKlape, sprzet, swiatlo, wcis, wlozRolke, wyjmijRolke, zalane, type Sprzet } from './Zestaw'

// Widoki kontrolne GC420d i GC420t: Foto-<wersja> = kwadrat 1200 × 1200 z kamer dopasowanych do zdjęć producenta,
// Widok-<wersja> = ujęcia 1920 × 1080. Wejście: npx remotion still src/gk420/WidokGC.tsx Foto-GC420d --frame=N …
type W = [Kl, ((d: Drukarka) => void)?]
const kl = (az: number, el: number, d: number, cel: [number, number, number], fov = 26): Kl => ({ t: 0, az, el, d, cel, fov })
/** kamera dopasowana do zdjęcia: [az, el, odległość, tx, ty, fov, przechył] */
const fot = ([az, el, d, tx, ty, fov, prz]: number[]): Kl => ({ t: 0, az, el, d, cel: [tx, ty, 0], fov, prz: -prz })
const wl = (d: Drukarka) => d.dioda(ZIELONY, 0.8)
const FOTO: Record<'d' | 't', W[]> = {
  d: [
    [fot([31.796, 24.876, 110.464, -0.685, 6.101, 13.926, -1.402])],
    [fot([-0.754, 24.292, 134.692, 0.903, 5.553, 11.661, 0.105]), wl],
    [fot([-40.114, 37.732, 119.087, -2.565, 14.294, 23.628, -1.528]), (d) => { d.otworz(1.011); d.prowadnice(4.3) }],
  ],
  t: [
    [fot([29.417, 23.603, 138.268, 0.237, 6.25, 11.61, -0.015])],
    [fot([-52.846, 20.708, 70.61, 7.546, 18.384, 45.383, 2.232]), (d) => { d.otworz(1); d.prowadnice(1.7) }],
    [fot([178.819, 11.021, 60.021, -0.54, 7.591, 33.868, 0.214]), wl],
  ],
}
const WIDOK: Record<'d' | 't', W[]> = {
  d: [
    /* 0 */ [kl(-30, 20, 58, [0, 6.6, 0]), wl],
    /* 1 */ [kl(32, 24, 58, [0, 6.6, 0]), wl],
    /* 2 otwarta */ [kl(-34, 30, 96, [0, 13.2, -1.5], 25), (d) => { d.otworz(1); wl(d) }],
    /* 3 bok */ [kl(-90, 4, 86, [0, 7.4, 0], 16), wl],
    /* 4 tył */ [kl(152, 18, 58, [0, 6.6, 0]), wl],
    /* 5 panel */ [kl(-8, 58, 26, [0, 13, 5.6]), wl],
    /* 6 głowica */ [kl(-24, 14, 34, [0, 23, -3.4]), (d) => { d.otworz(1); wl(d) }],
    /* 7 pulpit */ [kl(-26, 40, 36, [0, 7.4, 5.4]), (d) => { d.otworz(1); d.prowadnice(4.3) }],
  ],
  t: [
    [kl(-30, 20, 68, [0, 8.6, 0]), wl],
    [kl(32, 24, 68, [0, 8.6, 0]), wl],
    [kl(-38, 24, 112, [0, 15.4, -2], 24), (d) => { d.otworz(1); wl(d) }],
    [kl(-90, 4, 100, [0, 9.4, 0], 16), wl],
    [kl(152, 18, 68, [0, 8.6, 0]), wl],
    [kl(-8, 58, 28, [0, 17.4, 6]), wl],
    [kl(-30, 10, 46, [0, 23.5, -6]), (d) => { d.otworz(1); wl(d) }],
    [kl(-26, 40, 40, [0, 7.4, 6.4]), (d) => { d.otworz(1); d.prowadnice(4.3) }],
  ],
}
/** dodatki do filmów: etykiety, taśma, kable */
const FILM: Record<'d' | 't', W[]> = {
  d: [
    /* 0 druk */ [kl(-30, 20, 58, [0, 6.6, 3]), (d) => { wl(d); d.etykiety({ posuw: 9.4, wystaje: 6 }) }],
    /* 1 otwarta */ [kl(-34, 30, 96, [0, 13.2, -1.5], 25), (d) => { wl(d); d.otworz(1); d.etykiety({ wystaje: 2 }) }],
    /* 2 tor z góry */ [kl(-30, 44, 40, [0, 7.4, 1]), (d) => { d.otworz(1); d.etykiety({ wystaje: 2 }) }],
    /* 3 tor z boku */ [kl(-90, 6, 40, [0, 8, 0]), (d) => { d.otworz(1); d.etykiety({ wystaje: 4 }) }],
    /* 4 */ [kl(-26, 16, 60, [0, 6.4, 4]), (d) => { wl(d); d.etykiety({ wystaje: 8, posuw: 8 }) }],
    /* 5 */ [kl(-16, 4, 30, [0, 5, 13]), (d) => { d.etykiety(null) }],
    /* 6 tył */ [kl(158, 14, 46, [2, 4.6, -8]), (d) => { d.zasilanie(1); d.usb(1); d.lan(1, true) }],
    /* 7 brud */ [kl(-10, 6, 26, [0, 23.2, -3.4]), (d) => { d.otworz(1); d.brud(1, -2); d.etykiety(null); d.brudnyWalek(0) }],
    /* 8 wałek */ [kl(-10, 36, 26, [0, 7.4, 9]), (d) => { d.otworz(1); d.etykiety(null); d.brudnyWalek(0) }],
    /* 9 panel */ [kl(-8, 58, 26, [0, 13, 5.6]), (d) => { wl(d); d.wcisnij('feed', 1) }],
    /* 10 przesunięty */ [kl(-10, 22, 44, [0, 5.6, 12]), (d) => { wl(d); d.etykiety({ druk: 'przesuniety', posuw: 5, wystaje: 10 }) }],
    /* 11 słowo */ [kl(-20, 8, 90, [0, 12, 0]), (d) => { wl(d); d.haslo('MEDIA', [0, 22, -30], 8, -0.35, '#15994A') }],
  ],
  t: [],
}
FILM.t = [
  [kl(-30, 20, 68, [0, 8.6, 3]), FILM.d[0][1]],
  [kl(-38, 24, 112, [0, 15.4, -2], 24), FILM.d[1][1]],
  [kl(-30, 44, 46, [0, 7.4, 0]), FILM.d[2][1]],
  [kl(-90, 6, 50, [0, 8, 0]), FILM.d[3][1]],
  [kl(-26, 16, 68, [0, 7.4, 4]), FILM.d[4][1]],
  [kl(-16, 4, 32, [0, 5, 14]), FILM.d[5][1]],
  [kl(158, 14, 50, [2, 4.6, -10]), FILM.d[6][1]],
  /* 7 taśma */ [kl(-28, 6, 46, [0, 23.5, -6]), (d) => { d.otworz(1); d.barwiaca({ rz: 2.0 }) }],
  [kl(-10, 36, 28, [0, 7.4, 9]), FILM.d[8][1]],
  [kl(-8, 58, 28, [0, 17.4, 6]), FILM.d[9][1]],
  /* 10 taśma z boku */ [kl(-88, 4, 40, [0, 24, -8]), (d) => { d.otworz(1); d.barwiaca({ rz: 2.0, rn: 1.3 }) }],
  /* 11 głowica z brudem */ [kl(-10, -4, 26, [0, 26, -4]), (d) => { d.otworz(1); d.barwiaca(null); d.brud(1, -2) }],
  /* 12 fałdy */ [kl(-14, 0, 24, [0, 26, -4]), (d) => { d.otworz(1); d.barwiaca({ zm: 1 }) }],
]
/** odklejak: podkład i etykieta; x = otwarcie drzwiczek, et = etykieta wystaje; bez = otwarta pokrywa, bez etykiet */
const odk = (x: number, et: boolean, bez = false) => (d: Drukarka) => {
  odklejakGC(d).ustaw({ otwarty: x })
  const T = toryOdklejaka(d.typ)
  const t = (P: [number, number][]) => torPrzez(d.b as never, d.typ, ROLKA_GC[d.typ], P)
  d.etykiety(null)
  if (bez) return d.otworz(1)
  d.odciete(0, 0, 14, { T: t(x ? T.podkladOtw : T.podklad), druk: 'podklad' })
  if (et) d.odciete(1, 0, 4.4, { T: t(T.etykieta), druk: 'odklejona', posuw: 4.4 })
}
/** próby: wylot, blokada pokrywy, zamykanie klapy */
const PROBY: W[] = [
  [kl(-28, 26, 30, [0, 8.4, 12]), (d) => { d.otworz(1); d.etykiety({ wystaje: 5, posuw: 5 }) }],
  [kl(-28, 26, 30, [0, 8.4, 12]), (d) => { d.etykiety({ wystaje: 5, posuw: 5 }) }],
  [kl(-78, 12, 30, [0, 8.4, 12]), (d) => { d.otworz(1); d.etykiety({ wystaje: 5, posuw: 5 }) }],
  [kl(-78, 12, 30, [0, 8.4, 12]), (d) => { d.etykiety({ wystaje: 5, posuw: 5 }) }],
  [kl(-34, 22, 36, [6, 13, -8]), (d) => { d.otworz(1); d.etykiety(null) }],
  [kl(-34, 22, 36, [6, 13, -8]), (d) => { d.otworz(1); d.etykiety(null); d.blokada(1) }],
  [kl(-38, 20, 100, [0, 12, -2], 24), (d) => { d.otworz(0.5); d.etykiety({ wystaje: 2 }) }],
  [kl(-38, 20, 100, [0, 12, -2], 24), (d) => { d.otworz(0.15); d.etykiety({ wystaje: 2 }) }],
  /* 8 BEZ KLAPY z boku */ [kl(-84, 8, 46, [0, 10, 0]), (d) => { d.klapa.visible = false; d.etykiety({ wystaje: 2 }) }],
  [kl(-40, 24, 46, [0, 10, 4]), (d) => { d.klapa.visible = false; d.etykiety({ wystaje: 2 }) }],
  /* 10 odklejak */ [kl(-30, 20, 40, [0, 6.4, 9]), odk(0, true)],
  [kl(-30, 26, 34, [0, 7, 10]), odk(1, false)],
  [kl(-88, 4, 22, [0, 7, 11]), odk(0, true)],
  [kl(-88, 4, 22, [0, 7, 11]), odk(1, false)],
  /* 14 */ [kl(24, 34, 30, [0, 7.6, 10]), odk(1, false, true)],
  [kl(-14, 30, 22, [0, 7.4, 11]), odk(0, false)],
  /* 16 tył */ [kl(150, 8, 26, [6, 3.4, -9]), (d) => d.etykiety(null)],
  [kl(196, 10, 40, [0, 3.6, -9]), (d) => d.etykiety(null)],
  [kl(120, 6, 22, [8, 4, -8]), (d) => d.etykiety(null)],
  [kl(-140, 8, 26, [-6, 3.4, -9]), (d) => d.etykiety(null)],
  [kl(180, 2, 60, [0, 6, -9]), (d) => d.etykiety(null)],
  [kl(165, -14, 26, [5, 3, -9]), (d) => d.etykiety(null)],
]
const widok =
  (wersja: Wersja, zb: Record<'d' | 't', W[]>, w: number, h: number, seria = false): React.FC<{ probki: number; skala: number }> =>
  ({ probki, skala }) => {
    const f = useCurrentFrame()
    const p = useZasoby(wersja, seria)
    if (!p) return null
    const [k, fn] = zb[wersja.endsWith('t') ? 't' : 'd'][f]
    return (
      <AbsoluteFill>
        <Plotno plan={p} t={0} probki={probki} skala={skala} w={w} h={h} poza={(d) => {
          fn?.(d)
          return { kadr: lot(0, [k], { dryf: 0 }), ust: jasno({ cienCel: [0, 8, 0], cienR: 26, klucz: [-14, 48, 4], kluczSila: 2.3, niebo: 0.8, otoczenie: 0.8, ...(zb === FOTO ? { tlo: '#FFFFFF', cien: 0.25 } : {}) }) }
        }} />
      </AbsoluteFill>
    )
  }
/** gotowe ustawienia kamery i ruchy z Zestaw.tsx: kolejne klatki to kolejne pozycje listy [chwila, poza] */
const zestaw = (H: Sprzet): [number, Poza][] => {
  const p = (q: keyof Sprzet['K'], fn: (d: Drukarka, t: number) => void, t = 0): [number, Poza] => [t, (d, tt) => { led(d, 'g'); fn(d, tt); const c = lot(tt, [kz(0, H.K[q])], { dryf: 0 }); return { kadr: c, ust: swiatlo(c) } }]
  const ot = (d: Drukarka) => d.otworz(1)
  const bez = (d: Drukarka) => { d.otworz(1); d.etykiety(null); d.barwiaca(null) }
  const s = haslo({ tx: 'GOTOWE', ref: lot(0, [kz(0, H.K.przod, { el: 8, dm: 1.45, cel: [0, H.YG * 0.7, 0] })], { dryf: 0 }), szer: 0.74 })
  const N = nawlekanie({ gil: 1.1, rol: 2.2, pas: 2.4, gora: 3.6, n1: 3.8, n2: 4.6 })
  const nw = (t: number) => p('tasma', (d, tt) => { d.otworz(1); N(d, tt) }, t)
  const wl = (t: number) => p('otwarta', (d, tt) => { d.otworz(1); wlozRolke(d, tt, { a: 0.4, b: 1.3, c: 1.5, e: 2.4 }) }, t)
  const wy = (t: number) => p('otwarta', (d, tt) => { d.otworz(1); wyjmijRolke(d, tt, 0.6, 1.5) }, t)
  const cg = (t: number) => p('glowica', (d, tt) => { bez(d); czyscGlowice(d, H, tt, 0.5, 1.5, 2.5) }, t)
  const cw = (t: number) => p('walek', (d, tt) => { bez(d); czyscWalek(d, H, tt, 0.5, 2) }, t)
  return [
    p('calosc', () => {}), p('calosc2', () => {}), p('przod', (d) => d.etykiety({ wystaje: 6, posuw: 6 })), p('otwarta', ot),
    p('panel', (d, t) => d.wcisnij('feed', wcis(t, 0.05)), 0.09), p('dioda', () => {}), p('glowica', bez), p('pulpit', ot),
    p('walek', bez), p('czujnik', bez), p('rolka', ot), p('wylot', (d) => d.etykiety({ wystaje: 7, posuw: 7 })),
    p('tyl', (d) => { d.zasilanie(1); d.usb(1); d.lan(1, true) }), p('zlacza', (d) => { d.zasilanie(1); d.usb(0.5); d.lan(0.4, true) }), p('tasma', ot), p('wlacznik', (d) => d.wlacznik(0)),
    /* 16 rolka */ wl(0.42), wl(0.85), wl(1.4), wl(1.9),
    /* 20 */ wy(0.5), wy(0.9), wy(1.2), wy(1.48),
    /* 24 */ cg(0.45), cg(1), cg(1.6), cg(2.3),
    /* 28 */ cw(0.6), cw(1.2), cw(1.8), cw(2.2),
    /* 32 */ [0, (d) => { led(d, 'g'); const c = lot(0, [kz(0, H.K.przod, { el: 8, dm: 1.45, cel: [0, H.YG * 0.7, 0] })], { dryf: 0 }); s(d, c, 1, '#FFFFFF'); d.etykiety({ wystaje: 8, posuw: 8 }); return { kadr: c, ust: zalane(ZIEL, c) } }],
    /* 33 */ [0, (d) => { led(d, 'g'); d.etykiety({ wystaje: 11.6, posuw: 11.6, druk: 'adres' }); const c = lot(0, [{ t: 0, az: -22, el: 13, d: 92 * H.F, cel: [11.2 * H.F, H.YG * 0.44 + 2.4, -2], fov: 26 }], { dryf: 0 }); return { kadr: c, ust: swiatlo(c) } }],
    /* 34 */ p('calosc', (d, t) => { otworzKlape(d, t, 0.2, 1) }, 0.6), p('calosc', (d, t) => { otworzKlape(d, t, 0.2, 1) }, 0.35),
    ...(H.t ? [nw(0.1), nw(0.5), nw(0.75), nw(0.9), nw(1.05), nw(1.7), nw(1.95), nw(2.8), nw(3.2), nw(3.7), nw(5)] : []),
  ]
}
const zest =
  (wersja: Wersja): React.FC<{ probki: number; skala: number }> =>
  ({ probki, skala }) => {
    const f = useCurrentFrame()
    const p = useZasoby(wersja, true)
    const L = React.useMemo(() => zestaw(sprzet(wersja)), [])
    if (!p || !L[f]) return null
    return (
      <AbsoluteFill>
        <Plotno plan={p} t={L[f][0]} probki={probki} skala={skala} w={1920} h={1080} poza={L[f][1]} />
        {f === 33 && <PlanszaKoncowa t={9} ad={0} li={2} />}
      </AbsoluteFill>
    )
  }
const WER: Wersja[] = ['GC420d', 'GC420t']
const F = WER.map((w) => widok(w, FOTO, 1200, 1200))
const V = WER.map((w) => widok(w, WIDOK, 1920, 1080))
const D = WER.map((w) => widok(w, FILM, 1920, 1080, true))
const Z = WER.map((w) => zest(w))
const P = WER.map((w) => widok(w, { d: PROBY, t: PROBY }, 1920, 1080, true))
registerRoot(() => (
  <>
    {WER.map((w, i) => (
      <React.Fragment key={w}>
        <Composition id={`Proba-${w}`} component={P[i]} durationInFrames={PROBY.length} fps={60} width={1920} height={1080} defaultProps={{ probki: 12, skala: 1 }} />
        <Composition id={`Foto-${w}`} component={F[i]} durationInFrames={8} fps={60} width={1200} height={1200} defaultProps={{ probki: 12, skala: 1 }} />
        <Composition id={`Film-${w}`} component={D[i]} durationInFrames={24} fps={60} width={1920} height={1080} defaultProps={{ probki: 12, skala: 0.6 }} />
        <Composition id={`Zest-${w}`} component={Z[i]} durationInFrames={60} fps={60} width={1920} height={1080} defaultProps={{ probki: 12, skala: 0.6 }} />
        <Composition id={`Widok-${w}`} component={V[i]} durationInFrames={24} fps={60} width={1920} height={1080} defaultProps={{ probki: 12, skala: 0.6 }} />
      </React.Fragment>
    ))}
  </>
))
