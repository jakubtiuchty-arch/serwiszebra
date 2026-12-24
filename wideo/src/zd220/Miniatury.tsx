import React from 'react'
import { zarGlowicy } from './zarGlowicy'
import { AbsoluteFill, useCurrentFrame } from 'remotion'
import * as THREE from 'three'
import type { Kadr, V3 } from '../hc100/silnik'
import { ciemno } from '../zt231/Film'
import { plotno, tekstura } from '../zt231/model'
import { SKOK, type Wstega } from '../zt610/model'
import { GILZA_T } from './etykiety'
import { SZER, type DrukarkaFilm } from './film'
import type { Wersja } from './model'
import { Plotno, useZasoby, type Poza } from './Zasoby'
import { bezEtykiety, czujnikNa, led, nadCzujnikiem, sprzet, uniesTasme, wBok } from './Zestaw'

// Podkłady do miniatur YouTube serii ZD220 i ZD230: sam element omawiany w filmie, z bliska, bez napisów (klatka = kadr).
// Element stoi po prawej, lewa strona zostaje ciemna i pusta na napis. Wzór: zt610/Miniatury.tsx.

const orb = (cel: V3, d: number, az: number, el: number, fov = 28): Kadr => {
  const a = (az * Math.PI) / 180
  const e = (el * Math.PI) / 180
  return { poz: [cel[0] + d * Math.sin(a) * Math.cos(e), cel[1] + d * Math.sin(e), cel[2] + d * Math.cos(a) * Math.cos(e)], cel, fov, dy: 0 }
}
const TLO = '#0B0D10'
const swiatlo = (cel: V3, r: number, klucz: V3 = [-14, 58, 40], sila = 2.2) => ciemno({ tlo: TLO, cienR: r, cienCel: cel, klucz, kluczSila: sila, niebo: 1.2, otoczenie: 1.0 })

// ── nadruki: etykieta blada i etykieta z pasem oraz belką, na której białą linię widać od razu
const TX = new Map<string, THREE.Texture>()
const etykieta = (rodz: 'blada' | 'linie') => {
  const kl = rodz
  const jest = TX.get(kl)
  if (jest) return jest
  const SK = 150
  const [W, HH] = [Math.round(SZER * SK), SKOK * SK]
  const kn = plotno(W, HH)
  const c = kn.getContext('2d')!
  c.fillStyle = '#E7D9B4'
  c.fillRect(0, 0, W, HH)
  const m = 0.2 * SK
  c.save()
  c.shadowColor = 'rgba(70,50,10,.45)'
  c.shadowBlur = 5
  c.fillStyle = '#FBFBF8'
  c.beginPath()
  c.roundRect(m, 0.15 * SK, W - 2 * m, HH - 0.3 * SK, 0.16 * SK)
  c.fill()
  c.restore()
  // druk osobno, żeby blady wydruk mógł mieć nierówną gęstość tylko na farbie
  const dr = plotno(W, HH)
  const f = dr.getContext('2d')!
  f.fillStyle = '#15171A'
  const L = m + 0.35 * SK
  const R = W - L
  const KR: number[] = []
  let x = 11
  const N = 101
  for (let i = 0; i < N; i++) KR.push(1 + ((x = (x * 31 + 17) % 101) % 4))
  const j = (R - L) / KR.reduce((a, b) => a + b, 0)
  const kreski = (y: number, h: number) => {
    let u = L
    KR.forEach((g, i) => {
      if (i % 2 === 0) f.fillRect(u, y, g * j, h)
      u += g * j
    })
  }
  if (rodz === 'linie') {
    f.fillRect(L, 0.45 * SK, R - L, 1.45 * SK)
    f.fillStyle = '#FBFBF8'
    f.font = `800 ${0.78 * SK}px InterHC, Inter, Arial, sans-serif`
    f.fillText('PALETA 0417', L + 0.28 * SK, 1.455 * SK)
    f.textAlign = 'right'
    f.fillText('A12', R - 0.28 * SK, 1.455 * SK)
    f.fillStyle = '#15171A'
    kreski(2.2 * SK, 1.85 * SK)
    f.fillRect(L, 4.35 * SK, R - L, 0.5 * SK)
  } else {
    kreski(0.55 * SK, 2.95 * SK)
    f.font = `600 ${0.72 * SK}px InterHC, Inter, Arial, sans-serif`
    f.textAlign = 'center'
    f.fillText('5 901234 123457', W / 2, 4.55 * SK)
    // nierówny, słaby druk: drobne przerwy i chmury bez farby
    let z = 7
    const los = () => (z = (z * 16807) % 2147483647) / 2147483647
    f.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 5200; i++) {
      f.fillStyle = `rgba(0,0,0,${0.25 + 0.6 * los()})`
      f.fillRect(los() * W, los() * HH, 2 + 26 * los() ** 3, 2 + 4 * los())
    }
    f.globalCompositeOperation = 'source-over'
    c.globalAlpha = 0.66
  }
  c.drawImage(dr, 0, 0)
  c.globalAlpha = 1
  const t = tekstura(kn, true)
  TX.set(kl, t)
  return t
}
const nadruk = (t: Wstega, tx: THREE.Texture) => {
  ;(t as unknown as { matG: THREE.MeshStandardMaterial }).matG.map = tx
}

/** etykieta z poszarpanym kodem i linią skanera (nieczytelny kod) oraz pas, na którym co druga etykieta jest pusta */
const pasek2 = (rodz: 'poszarpany' | 'coDruga') => {
  const kl = rodz
  const jest = TX.get(kl)
  if (jest) return jest
  const SK = 150
  const ile = rodz === 'coDruga' ? 2 : 1
  const [W, H1] = [Math.round(SZER * SK), SKOK * SK]
  const kn = plotno(W, H1 * ile)
  const c = kn.getContext('2d')!
  c.fillStyle = '#E7D9B4'
  c.fillRect(0, 0, W, H1 * ile)
  const m = 0.2 * SK
  for (let i = 0; i < ile; i++) {
    c.save()
    c.shadowColor = 'rgba(70,50,10,.45)'
    c.shadowBlur = 5
    c.fillStyle = '#FBFBF8'
    c.beginPath()
    c.roundRect(m, i * H1 + 0.15 * SK, W - 2 * m, H1 - 0.3 * SK, 0.16 * SK)
    c.fill()
    c.restore()
  }
  const dr = plotno(W, H1)
  const f = dr.getContext('2d')!
  f.fillStyle = '#15171A'
  const L = m + 0.45 * SK
  const R = W - L
  const KR: number[] = []
  let x = 11
  const N = 67
  for (let i = 0; i < N; i++) KR.push(1 + ((x = (x * 31 + 17) % 101) % 4))
  const j = (R - L) / KR.reduce((p, q) => p + q, 0)
  let u = L
  KR.forEach((g, i) => {
    if (i % 2 === 0) f.fillRect(u, (rodz === 'coDruga' ? 1.55 : 0.6) * SK, g * j, (rodz === 'coDruga' ? 2.2 : 3.0) * SK)
    u += g * j
  })
  f.textAlign = 'center'
  f.font = `600 ${(rodz === 'coDruga' ? 0.6 : 0.72) * SK}px InterHC, Inter, Arial, sans-serif`
  f.fillText('5 901234 123457', W / 2, (rodz === 'coDruga' ? 4.5 : 4.62) * SK)
  if (rodz === 'coDruga') {
    f.textAlign = 'left'
    f.font = `800 ${0.86 * SK}px InterHC, Inter, Arial, sans-serif`
    f.fillText('A12-04', L, 1.22 * SK)
  } else {
    // za jasny druk: kreski z dziurami i poszarpanym brzegiem
    let z = 7
    const los = () => (z = (z * 16807) % 2147483647) / 2147483647
    f.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < (1700); i++) {
      const [w, h] = [3 + 15 * los() ** 2, 4 + 20 * los() ** 2]
      f.beginPath()
      f.ellipse(los() * W, 0.5 * SK + los() * 3.2 * SK, w, h, los() * 3, 0, 7)
      f.fill()
    }
    f.globalCompositeOperation = 'source-over'
  }
  c.drawImage(dr, 0, 0)
  const t = tekstura(kn, true)
  t.repeat.set(1, 1 / ile)
  TX.set(kl, t)
  return t
}


export const kadry = (w: Wersja): Record<string, Poza> => {
  const H = sprzet(w)
  const n = w.toLowerCase()
  const T = H.t
  const wyl = (dy = 0, dz = 0): V3 => [0, H.WYL[1] + dy, H.WYL[2] + dz]
  const druk = (tx: (d: DrukarkaFilm) => void, wystaje = 10.4): Poza => (d) => {
    d.barwiaca({})
    d.etykiety({ posuw: 2 * SKOK, wystaje, druk: 'kod' })
    tx(d)
    return { kadr: wBok(orb(wyl(-1.6, 3.4), T ? 34 : 31, 16, 40), 0.23), ust: swiatlo(wyl(0, 2), 16) }
  }
  const M: Record<string, Poza> = {
    [`${n}-brak-etykiet`]: (d) => {
      d.otworz(1)
      d.barwiaca({})
      const tor = uniesTasme(1, T ? 24 : 30)
      d.etykiety({ posuw: 0, wystaje: 1.2, tor })
      const p = czujnikNa(d, H, 0)
      d.promien(p, nadCzujnikiem(H, tor).h, '#FF1F1F', 1)
      return { kadr: wBok(orb([0, p[1] + 1.6, p[2]], T ? 25 : 23, 14, 15), 0.24), ust: swiatlo(p, 14) }
    },
    [`${n}-otwarta-pokrywa`]: (d) => {
      d.barwiaca({})
      d.etykiety({ posuw: 0, wystaje: 1.2, druk: 'puste' })
      d.otworz(0.075)
      const z = H.ZATRZ(1)
      return { kadr: wBok(orb([z[0] - 1.5, z[1] + 0.6, z[2] + 1.2], T ? 33 : 30, 52, 12), 0.22), ust: swiatlo(z, 16, [40, 46, 40]) }
    },
    [`${n}-puste-etykiety`]: druk((d) => d.etykiety({ posuw: 0, wystaje: 10.4, druk: 'puste' })),
    [`${n}-blady-wydruk`]: druk((d) => nadruk(d.wydruk, etykieta('blada'))),
    [`${n}-biale-linie`]: druk((d) => {
      nadruk(d.wydruk, etykieta('linie'))
      d.wydruk.martwe([3.05, 7.35], 0.075)
    }),
    [`${n}-co-druga-etykieta`]: druk((d) => nadruk(d.wydruk, pasek2('coDruga')), 13),
    [`${n}-przesuniety-wydruk`]: druk((d) => d.etykiety({ posuw: 2 * SKOK, wystaje: 11.5, druk: 'przesuniety' }), 11.5),
    [`${n}-przegrzana-glowica`]: (d) => {
      d.otworz(1)
      d.barwiaca(null)
      d.etykiety(null)
      d.zar(0.75, '#D81E00')
      zarGlowicy(d, 1)
      return { kadr: wBok(orb([0, H.GLOW[1] - (T ? 0.6 : 0.3), H.GLOW[2]], T ? 24 : 21, 20, T ? 0 : 8), 0.25), ust: ciemno({ tlo: TLO, cienR: 14, cienCel: H.GLOW, klucz: [10, 40, 60], kluczSila: 0.18, niebo: 0.22, otoczenie: 0.3 }) }
    },
    [`${n}-zimna-glowica`]: (d) => {
      d.otworz(1)
      d.barwiaca(null)
      d.etykiety(null)
      return { kadr: wBok(orb([0, H.GLOW[1] - (T ? 0.6 : 0.3), H.GLOW[2]], T ? 24 : 21, 20, T ? 0 : 8), 0.25), ust: { ...swiatlo(H.GLOW, 14, [-10, 40, 60], 1.5), tlo: '#0B2338' } }
    },
    [`${n}-awaria-glowicy`]: (d) => {
      d.barwiaca({})
      led(d, 'r')
      return { kadr: wBok(orb([H.LED[0] - 0.75, H.LED[1], H.LED[2]], 16, 10, 44), 0.27), ust: swiatlo(H.LED, 12) }
    },
    [`${n}-zawieszona`]: (d) => {
      d.barwiaca({})
      led(d, 'y')
      return { kadr: wBok(orb([H.LED[0] - 0.9, H.LED[1], H.LED[2]], 15.5, -16, 36), 0.24), ust: swiatlo(H.LED, 12) }
    },
    [`${n}-nie-widzi-usb`]: (d) => {
      const z = H.ZL.usb
      d.usb(0.84, [[z[0] + 1, 0.6, z[2] - 14], [z[0] + 12, 0.4, z[2] - 22]])
      return { kadr: wBok(orb([z[0] - 0.4, z[1] + 0.5, z[2] - 1.6], 15, 150, 20), 0.24), ust: swiatlo(z, 14, [24, 46, -50]) }
    },
  }
  if (T) {
    M[`${n}-brak-tasmy`] = (d) => {
      d.otworz(1)
      d.etykiety({ posuw: 0, wystaje: 1.2 })
      d.barwiaca({ rz: GILZA_T, rn: 1.95, folia: false })
      return { kadr: wBok(orb([0, H.TRZP.dol[1] + 1.6, H.TRZP.dol[2]], 32, 22, 12), 0.22), ust: swiatlo(H.TRZP.dol, 16, [10, 46, 60]) }
    }
    M[`${n}-marszczenie-tasmy`] = (d) => {
      d.otworz(1)
      d.etykiety({ posuw: 0, wystaje: 1.2 })
      d.barwiaca({ posuw: 8, zm: 1 })
      return { kadr: wBok(orb([0, H.GLOW[1] + 0.6, H.GLOW[2]], 30, 20, 10), 0.22), ust: swiatlo(H.GLOW, 16, [-20, 46, 50]) }
    }
  }
  if (H.z230) {
    M[`${n}-blad-obcinaka`] = (d) => {
      d.barwiaca({})
      // nóż zatrzymany w szczelinie: światło nisko z przodu wchodzi do środka
      d.obetnij(true, 0.4)
      d.etykiety(null)
      return { kadr: wBok(orb([-1.6, H.OBC[1] - 0.1, H.OBC[2]], 13.5, 14, 3), 0.25), ust: swiatlo(H.OBC, 14, [-6, 12, 60], 2.6) }
    }
    M[`${n}-brak-sieci`] = (d) => {
      const z = H.ZL.lan
      d.lan(0.84, [0, 0], [[z[0] + 1, 0.6, z[2] - 14], [z[0] + 12, 0.4, z[2] - 22]])
      return { kadr: wBok(orb([z[0] - 0.2, z[1] + 0.5, z[2] - 1.6], 15, 150, 20), 0.24), ust: swiatlo(z, 14, [24, 46, -50]) }
    }
  }
  return M
}
const WER: Wersja[] = ['ZD220d', 'ZD220t', 'ZD230d', 'ZD230t']
export const MIN = Object.fromEntries(WER.map((w) => [w, kadry(w)])) as Record<Wersja, Record<string, Poza>>

const min =
  (w: Wersja): React.FC<{ probki: number; skala: number }> =>
  ({ probki, skala }) => {
    const f = useCurrentFrame()
    const plan = useZasoby(w, true)
    const K = Object.values(MIN[w])
    return <AbsoluteFill style={{ background: TLO }}>{plan && <Plotno plan={plan} t={f} poza={K[f % K.length]} probki={probki} skala={skala} migawka={0} />}</AbsoluteFill>
  }
export const MiniaturyZD = WER.map((w) => ({ id: `${w}-Miniatury`, w, C: min(w) }))
