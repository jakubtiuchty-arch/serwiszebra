import React from 'react'
import { AbsoluteFill, useCurrentFrame } from 'remotion'
import * as THREE from 'three'
import type { Kadr, Ustawienia, V3 } from '../hc100/silnik'
import { ciemno } from '../zt231/Film'
import { plotno, tekstura } from '../zt231/model'
import { SKOK, type Wstega } from '../zt610/model'
import { GILZA_T, ROLKA_R } from './etykiety'
import { torPrzez as torGC } from './etykiety-gc'
import { torPrzez as torGK } from './etykiety-gk'
import { SZER, type DrukarkaFilm } from './film'
import type { Wersja } from './model'
import * as OGC from './opcje-gc'
import * as OGK from './opcje-gk'
import { RW as RW_GC } from './wnetrze-gc'
import { zarGlowicy } from './zarGlowicy'
import { Plotno, useZasoby } from './Zasoby'
import { led, nadCzujnikiem, sprzet, uniesTasme, wBok } from './Zestaw'

// Podkłady do miniatur YouTube serii GK420 i GC420: sam element omawiany w filmie, z bliska, bez napisów (klatka = kadr).
// Element stoi po prawej, lewa strona zostaje ciemna i pusta na napis. Wzór: zd220/Miniatury.tsx i zd62x/Miniatury.tsx.
// Wszystkie miejsca z H (Zestaw.tsx), więc ten sam kod działa dla czterech obudów.

type Kol = 'r' | 'y' | 'g'
/** zanik = od i do jakiej części szerokości obudowa wychodzi z cienia; kod = ciąg błysków diody pokazany na płytce jak w filmach */
type Min = { kadr: Kadr; ust: Ustawienia; zanik?: [number, number]; kod?: Kol[] }
type PozaM = (d: DrukarkaFilm, t: number) => Min
const orb = (cel: V3, d: number, az: number, el: number, fov = 28, dy = 0): Kadr => {
  const a = (az * Math.PI) / 180
  const e = (el * Math.PI) / 180
  return { poz: [cel[0] + d * Math.sin(a) * Math.cos(e), cel[1] + d * Math.sin(e), cel[2] + d * Math.cos(a) * Math.cos(e)], cel, fov, dy }
}
const TLO = '#0B0D10'
/** łagodne przejście z cienia (0) do pełnego światła (1) */
const ZANIK = Array.from({ length: 13 }, (_, i) => [i / 12, +(1 - (i / 12) ** 2 * (3 - i / 6)).toFixed(3)])
const swiatlo = (cel: V3, r: number, klucz: V3 = [-14, 58, 40], sila = 2.2, p: Partial<Ustawienia> = {}) => ciemno({ tlo: TLO, cienR: r, cienCel: cel, klucz, kluczSila: sila, niebo: 1.2, otoczenie: 1.0, ...p })

// ───────────────────────── nadruki etykiet ─────────────────────────

const SK = 150
const TUSZ = '#15171A'
const TX = new Map<string, THREE.Texture>()
type C2 = CanvasRenderingContext2D
/** czyste etykiety na podkładzie: ile sztuk pod sobą */
const czyste = (ile = 1) => {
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
  return { kn, c, W, H1 }
}
const kreski = (f: C2, L: number, R: number, y: number, h: number, n: number, dod = 0) => {
  const KR: number[] = []
  let x = 11
  for (let i = 0; i < n; i++) KR.push(1 + ((x = (x * 31 + 17) % 101) % 4))
  const j = (R - L) / KR.reduce((a, b) => a + b, 0)
  let u = L
  KR.forEach((g, i) => {
    if (i % 2 === 0) f.fillRect(u - dod, y, g * j + 2 * dod, h)
    u += g * j
  })
}
const losuj = () => {
  let z = 7
  return () => (z = (z * 16807) % 2147483647) / 2147483647
}
const pismo = (f: C2, g: number, cm: number, al: CanvasTextAlign = 'left') => {
  f.font = `${g} ${cm * SK}px InterHC, Inter, Arial, sans-serif`
  f.textAlign = al
}
type Nadruk = 'blada' | 'linie' | 'coDruga' | 'zlany' | 'rozmazany' | 'znaki'
/** tryb diagnostyczny: te same dane co w filmie, znak i pod nim jego kod szesnastkowy */
const DANE = ['36,20^FDRE', 'GAL 12^FS^', 'FO48,150^B', '3N,N,90,Y^', 'FDMAG2-A12']
/** etykieta z nadrukiem pokazującym usterkę; druk na osobnym płótnie, żeby uszkodzić samą farbę */
const etykieta = (rodz: Nadruk) => {
  const jest = TX.get(rodz)
  if (jest) return jest
  const ile = rodz === 'coDruga' ? 2 : 1
  const { kn, c, W, H1 } = czyste(ile)
  const dr = plotno(W, H1)
  const f = dr.getContext('2d')!
  f.fillStyle = TUSZ
  const L = 0.55 * SK
  const R = W - L
  const los = losuj()
  if (rodz === 'linie') {
    f.fillRect(L, 0.45 * SK, R - L, 1.45 * SK)
    f.fillStyle = '#FBFBF8'
    pismo(f, 800, 0.78)
    f.fillText('PALETA 0417', L + 0.28 * SK, 1.455 * SK)
    pismo(f, 800, 0.78, 'right')
    f.fillText('A12', R - 0.28 * SK, 1.455 * SK)
    f.fillStyle = TUSZ
    kreski(f, L, R, 2.2 * SK, 1.85 * SK, 101)
    f.fillRect(L, 4.35 * SK, R - L, 0.5 * SK)
    c.drawImage(dr, 0, 0)
  }
  if (rodz === 'blada') {
    kreski(f, L, R, 0.55 * SK, 2.95 * SK, 101)
    pismo(f, 600, 0.72, 'center')
    f.fillText('5 901234 123457', W / 2, 4.55 * SK)
    f.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 5200; i++) {
      f.fillStyle = `rgba(0,0,0,${0.25 + 0.6 * los()})`
      f.fillRect(los() * W, los() * H1, 2 + 26 * los() ** 3, 2 + 4 * los())
    }
    c.globalAlpha = 0.66
    c.drawImage(dr, 0, 0)
  }
  if (rodz === 'coDruga') {
    pismo(f, 800, 0.86)
    f.fillText('A12-04', L + 0.1 * SK, 1.22 * SK)
    kreski(f, L + 0.1 * SK, R - 0.1 * SK, 1.55 * SK, 2.2 * SK, 67)
    pismo(f, 600, 0.6, 'center')
    f.fillText('5 901234 123457', W / 2, 4.5 * SK)
    c.drawImage(dr, 0, 0)
  }
  if (rodz === 'zlany') {
    // za ciemny druk: kreski grubsze niż powinny, wąskie przerwy zalane; czerwona linia skanera
    f.filter = 'blur(2px)'
    kreski(f, L + 0.25 * SK, R - 0.25 * SK, 0.6 * SK, 3.05 * SK, 67, 0.032 * SK)
    f.filter = 'none'
    pismo(f, 800, 0.72, 'center')
    f.strokeStyle = TUSZ
    f.lineWidth = 0.07 * SK
    f.lineJoin = 'round'
    f.strokeText('5 901234 123457', W / 2, 4.62 * SK)
    f.fillText('5 901234 123457', W / 2, 4.62 * SK)
    c.drawImage(dr, 0, 0)
    const y = 2.1 * SK
    for (const [h, a] of [[0.46, 0.16], [0.28, 0.3], [0.13, 1]]) {
      c.fillStyle = `rgba(255,26,20,${a})`
      c.fillRect(0, y - (h * SK) / 2, W, h * SK)
    }
  }
  if (rodz === 'znaki') {
    const [n, dx] = [DANE[0].length, 0.5 * SK]
    f.strokeStyle = TUSZ
    f.lineWidth = 0.045 * SK
    const x = (i: number) => dx + ((i + 0.5) / n) * (W - 2 * dx)
    f.textAlign = 'center'
    DANE.forEach((w, r) => {
      const y = (0.88 + r * 0.98) * SK
      ;[...w].forEach((z, i) => {
        f.font = `800 ${0.8 * SK}px Menlo, Consolas, monospace`
        f.strokeText(z, x(i), y)
        f.fillText(z, x(i), y)
        f.font = `600 ${0.26 * SK}px Menlo, Consolas, monospace`
        f.fillText(z.charCodeAt(0).toString(16).toUpperCase(), x(i), y + 0.3 * SK)
      })
    })
    c.drawImage(dr, 0, 0)
  }
  if (rodz === 'rozmazany') {
    pismo(f, 800, 0.8)
    f.fillText('PALETA 0417', L, 1.3 * SK)
    pismo(f, 800, 0.8, 'right')
    f.fillText('A12', R, 1.3 * SK)
    kreski(f, L, R, 1.75 * SK, 2.0 * SK, 81)
    pismo(f, 600, 0.6, 'center')
    f.fillText('0417 2231 0098', W / 2, 4.5 * SK)
    c.save()
    c.beginPath()
    c.roundRect(0.2 * SK, 0.15 * SK, W - 0.4 * SK, H1 - 0.3 * SK, 0.16 * SK)
    c.clip()
    const n = 46
    for (let i = n; i > 0; i--) {
      c.globalAlpha = 0.085 * (1 - i / (n + 6))
      c.drawImage(dr, 0.02 * i, (i / n) * 1.25 * SK)
    }
    c.globalAlpha = 0.92
    c.drawImage(dr, 0, 0)
    c.globalAlpha = 1
    for (const [x, y, sz, wys] of [[1.0, 0.3, 1.5, 4.7], [6.9, 0.2, 1.0, 4.9]]) {
      const g = c.createLinearGradient(0, y * SK, 0, (y + wys) * SK)
      g.addColorStop(0, 'rgba(21,23,26,0)')
      g.addColorStop(0.3, 'rgba(21,23,26,.6)')
      g.addColorStop(1, 'rgba(21,23,26,0)')
      c.fillStyle = g
      for (let i = 0; i < 9; i++) c.fillRect((x + (sz * i) / 9 + 0.03 * Math.sin(i * 7)) * SK, y * SK, (sz / 9) * (0.45 + 0.4 * Math.abs(Math.sin(i * 3.7))) * SK, wys * SK)
    }
    c.restore()
  }
  c.globalAlpha = 1
  const t = tekstura(kn, true)
  t.repeat.set(1, 1 / ile)
  TX.set(rodz, t)
  return t
}
const nadruk = (d: DrukarkaFilm, r: Nadruk) => {
  ;(d.wydruk as Wstega as unknown as { matG: THREE.MeshStandardMaterial }).matG.map = etykieta(r)
}

/** osad ma promień wałka GK420; wałek GC420 jest grubszy, więc osad wychodzi tu na jego powierzchnię */
const osadNaWalku = (d: DrukarkaFilm, gk: boolean) => {
  d.brudnyWalek(-9)
  if (gk) return
  const m = (d as unknown as { osad: { m: THREE.Mesh }[] }).osad[2].m
  const r0 = (m.geometry as THREE.CylinderGeometry).parameters.radiusTop
  m.scale.y = m.scale.z = Math.max(1, (RW_GC / 10 + 0.012) / r0)
}

// ───────────────────────── kadry ─────────────────────────

export const kadry = (w: Wersja): Record<string, PozaM> => {
  const H = sprzet(w)
  const n = w.toLowerCase()
  const T = H.t
  /** jasna obudowa GC420 wychodzi z cienia dopiero za końcem napisów, bo litery są białe */
  const zan = (a: number, b: number): [number, number] => (H.gk ? [a, b] : [Math.max(a, 0.47), Math.max(b, 0.6)])
  /** wychodząca etykieta: wystaje w cm, dm = mnożnik odległości, bok = przesunięcie w prawo */
  const druk = (tx: (d: DrukarkaFilm) => void, wystaje = 10.4, az = 16, el = 40, dm = 1, bok = T ? 0.25 : 0.262): PozaM => (d) => {
    d.barwiaca({})
    d.etykiety({ posuw: 2 * SKOK, wystaje, druk: 'kod' })
    tx(d)
    const cel: V3 = [0, H.WYL[1] - 1.6, H.WYL[2] + 3.4]
    return { kadr: wBok(orb(cel, (T ? 33 : 31) * dm, az, el), bok), zanik: H.gk ? [0.36, 0.5] : [0.44, 0.58], ust: swiatlo([0, H.WYL[1], H.WYL[2] + 2], 16) }
  }
  /** głowica przy otwartej klapie */
  const glowica = (f: (d: DrukarkaFilm) => void, d0: number, az: number, el: number, ust: Ustawienia, bok = 0.33): PozaM => (d) => {
    d.otworz(1)
    d.barwiaca(null)
    d.etykiety(null)
    f(d)
    return { kadr: wBok(orb([0, H.GLOW[1] - (T ? 0.6 : 0.3), H.GLOW[2]], d0, az, el), bok), ust, zanik: [0.47, 0.57] }
  }
  /** dioda i przycisk na klapie: x, y = środek kadru względem diody (cm, po panelu), el = kąt nad poziomem */
  type Dioda = { x?: number; y?: number; d?: number; az?: number; el?: number; bok?: number; kod?: Kol[]; zanik?: [number, number]; dy?: number }
  const dioda = (st: Kol, o: Dioda = {}, f?: (d: DrukarkaFilm) => void): PozaM => (d) => {
    const { x = 0, y = 0, az = -14, el = 48, bok = 0.24, kod, zanik = [0.36, 0.56], dy } = o
    d.barwiaca({})
    d.etykiety(null)
    led(d, st)
    f?.(d)
    // pochylenie panelu z dwóch jego punktów: diody i środka przycisku
    const cel: V3 = [H.LED[0] + x, H.LED[1] + 0.35 * y, H.LED[2] - 0.93 * y]
    return { kadr: wBok(orb(cel, o.d ?? 15, az, el, 28, dy), H.gk ? bok : bok + 0.035), ust: swiatlo(cel, 12, [16, 50, 22], 1.5, { niebo: 1, otoczenie: 0.8 }), zanik: zan(...zanik), kod }
  }
  const zl = (q: V3, s = 1): V3[] => [[q[0] - 3 * s, 0.6, q[2] - 14], [q[0] - 14 * s, 0.4, q[2] - 22]]
  const M: Record<string, PozaM> = {
    'otwarta-glowica': (d) => {
      d.barwiaca({})
      d.etykiety({ posuw: 0, wystaje: 0.2, druk: 'puste' })
      d.otworz(0.075)
      const z = H.ZATRZ(1)
      return { kadr: wBok(orb([z[0] - 1.5, z[1] + 0.6, z[2] + 1.2], T ? 29 : 27, 50, 12), 0.34), zanik: zan(0.4, 0.52), ust: swiatlo(z, 16, [40, 46, 40], 2.0) }
    },
    'brak-etykiet': (d) => {
      d.otworz(1)
      d.barwiaca({})
      const tor = uniesTasme(1, T ? 24 : 30)
      d.etykiety({ posuw: 0, wystaje: 1.2, tor })
      const p: V3 = [H.CZUJ[0], H.CZUJ[1] + 0.12, H.CZUJ[2]]
      d.promien(p, nadCzujnikiem(H, tor).h, '#FF1F1F', 1)
      return { kadr: wBok(orb([H.CZUJ[0], p[1] + 1.6, p[2]], T ? 25 : 23, 14, 15), 0.31), zanik: zan(0.4, 0.53), ust: swiatlo(p, 14) }
    },
    'przegrzana-glowica': glowica((d) => {
      d.zar(0.75, '#D81E00')
      zarGlowicy(d, 1)
    }, T ? 24 : 21, 20, T ? 0 : 8, ciemno({ tlo: TLO, cienR: 14, cienCel: H.GLOW, klucz: [10, 40, 60], kluczSila: 0.18, niebo: 0.22, otoczenie: 0.3 }), T ? 0.34 : 0.36),
    'swieci-na-zolto': dioda('y', { x: 0.5, d: 9.5 }),
    'awaria-glowicy': dioda('r', { x: 0.1, y: -0.55, d: 11.5, az: 10, kod: ['r', 'r', 'g'], zanik: [0.5, 0.7] }),
    'pamiec-flash': dioda('r', { x: 0.5, y: -0.55, d: 11.5, kod: ['g', 'r'] }),
    'porzadkuje-pamiec': dioda('y', { x: 0.2, y: -0.55, d: 11.5, az: 14, el: 44, kod: ['r', 'y', 'g'], zanik: [0.5, 0.7] }),
    pauza: dioda('g', { x: 0.9, y: -0.55, d: 11.5, az: -20, kod: ['g', 'g'] }, (d) => d.wcisnij('feed', 1)),
    'nic-nie-drukuje': dioda('g', { x: 0.5, d: 10, az: 18, el: 36, zanik: [0.44, 0.62] }),
    'nie-wlacza-sie': (d) => {
      const z = H.ZL.wlacznik
      d.etykiety(null)
      d.wlacznik(0)
      d.zasilanie(0.88, [[H.ZL.zas[0] - 1.5, 0.4, z[2] - 14], [H.ZL.zas[0] - 9, 0.4, z[2] - 24]])
      // GC420: włącznik i gniazdo nisko przy podstawie, kamera celuje wyżej i między nie
      const cel: V3 = H.gk ? [z[0] + 0.7, z[1] - 0.4, z[2] - 0.6] : [(z[0] + H.ZL.zas[0]) / 2, z[1] + 0.5, z[2] - 0.6]
      return { kadr: wBok(orb(cel, H.gk ? 14.5 : 15.5, 166, H.gk ? 32 : 26), H.gk ? 0.24 : 0.25), ust: swiatlo(z, 14, [24, 46, -50]), zanik: [0.34, 0.54] }
    },
    'nie-pobiera-etykiet': (d) => {
      d.otworz(1)
      d.barwiaca({})
      d.etykiety(null)
      osadNaWalku(d, H.gk)
      return { kadr: wBok(orb([-2.6, H.WALEK[1], H.WALEK[2] - 0.2], T ? 17 : 16.5, 20, 32), 0.32), zanik: zan(0.42, 0.54), ust: swiatlo(H.WALEK, 14, [-14, 50, 50], 2.2) }
    },
    'blady-wydruk': druk((d) => nadruk(d, 'blada')),
    'biale-linie': druk((d) => {
      nadruk(d, 'linie')
      d.wydruk.martwe([3.05, 7.35], 0.075)
    }, 10.4, -12, 44),
    'kody-sie-nie-skanuja': druk((d) => nadruk(d, 'zlany'), 6.2, 20, 46, 0.82, 0.255),
    'puste-etykiety': druk((d) => d.etykiety({ posuw: 0, wystaje: 10.4, druk: 'puste' }), 10.4, -16, 34, 1, 0.25),
    'przesuniety-wydruk': druk((d) => d.etykiety({ posuw: 2 * SKOK, wystaje: 11.5, druk: 'przesuniety' }), 11.5),
    'co-druga-etykieta': druk((d) => nadruk(d, 'coDruga'), 13, -10, 42, 1, 0.25),
    'drukuje-znaki': druk((d) => nadruk(d, 'znaki'), 10.4, 12, 46, 0.92, T ? 0.255 : 0.268),
    'nie-widzi-usb': (d) => {
      const z = H.ZL.usb
      d.etykiety(null)
      d.usb(0.84, zl(z))
      return { kadr: wBok(orb([z[0] - 0.4, z[1] + 0.5, z[2] - 1.6], 16, 152, 20), 0.2), ust: swiatlo(z, 14, [24, 46, -50]), zanik: [0.47, 0.6] }
    },
  }
  // drzwiczki odklejaka otwarte, a etykiety schodzą razem z podkładem zamiast się odkleić
  M['nie-odkleja-etykiet'] = (d) => {
    const O = H.gk ? OGK : OGC
    d.barwiaca({})
    ;(H.gk ? OGK.odklejakGK : OGC.odklejakGC)(d).ustaw({ otwarty: 1 })
    const droga = (H.gk ? torGK : torGC)(d.b as never, d.typ, ROLKA_R[d.odm], O.toryOdklejaka(d.typ).podkladOtw)
    d.etykiety({ tor: (q) => droga.p(q), posuw: SKOK, wystaje: 10, druk: 'kod' })
    const p = O.miejscaOdklejaka(d.typ).krawedz
    return { kadr: wBok(orb([0, p[1] - 1.2, p[2] + 2.4], T ? 32 : 31, 24, 30), 0.26), ust: swiatlo(p, 16, [-14, 50, 50], 2.0), zanik: zan(0.4, 0.53) }
  }
  if (H.gk)
    M['brak-sieci'] = (d) => {
      const z = H.ZL.lan
      d.etykiety(null)
      d.lan(0.84, [0, 0], zl(z))
      return { kadr: wBok(orb([z[0] - 0.2, z[1] + 0.5, z[2] - 1.6], 16, 150, 20), 0.25), ust: swiatlo(z, 14, [24, 46, -50]), zanik: [0.42, 0.56] }
    }
  if (T) {
    M['brak-tasmy'] = (d) => {
      d.otworz(1)
      d.etykiety({ posuw: 0, wystaje: 1.2 })
      // pusta gilza na trzpieniu podającym; w GC420t jest u góry w głębi, więc stara rolka odbiorcza jest już zdjęta, a kamera patrzy z góry
      d.barwiaca({ rz: GILZA_T, rn: 1.95, folia: false, gilza: H.gk })
      return { kadr: wBok(orb([0, H.TRZP.dol[1] + (H.gk ? 2.3 : 0.2), H.TRZP.dol[2]], H.gk ? 34 : 30, 22, H.gk ? 12 : 26), H.gk ? 0.275 : 0.315), ust: swiatlo(H.TRZP.dol, 16, [10, 46, 60]), zanik: H.gk ? undefined : [0.47, 0.57] }
    }
    M['marszczenie-tasmy'] = (d) => {
      d.otworz(1)
      d.etykiety({ posuw: 0, wystaje: 1.2 })
      d.barwiaca({ posuw: 8, zm: 1 })
      return { kadr: wBok(orb([0, H.GLOW[1] + 0.6, H.GLOW[2]], 32, 20, 10), 0.28), ust: swiatlo(H.GLOW, 16, [-20, 46, 50]), zanik: H.gk ? undefined : [0.47, 0.57] }
    }
    M['rozmazuje-sie'] = druk((d) => nadruk(d, 'rozmazany'), 10.4, -14, 42)
  }
  return Object.fromEntries(Object.entries(M).map(([k, v]) => [`${n}-${k}`, v]))
}
const WER: Wersja[] = ['GK420d', 'GK420t', 'GC420d', 'GC420t']
export const MIN = Object.fromEntries(WER.map((w) => [w, kadry(w)])) as Record<Wersja, Record<string, PozaM>>

/** ciąg błysków diody na białej płytce, jak w filmach tej serii */
const Kod: React.FC<{ L: Kol[] }> = ({ L }) => {
  const [r, s] = [54, 146]
  const w = L.length * s + 36
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', filter: 'drop-shadow(0 10px 18px rgba(0,0,0,.6))' }}>
      <g transform={`translate(${1440 - w / 2} 830)`}>
        <rect width={w} height={164} rx={82} fill="#FFFFFF" />
        {L.map((q, i) => <circle key={i} cx={18 + s * (i + 0.5)} cy={82} r={r} fill={{ r: '#E3231C', y: '#F5A800', g: '#21A84F' }[q]} />)}
      </g>
    </svg>
  )
}

const min =
  (w: Wersja): React.FC<{ probki: number; skala: number; slug?: string }> =>
  ({ probki, skala, slug }) => {
    const f = useCurrentFrame()
    const plan = useZasoby(w, true)
    const K = Object.values(MIN[w])
    const [o, ustaw] = React.useState<Pick<Min, 'zanik' | 'kod'>>({})
    const poza = (slug && MIN[w][slug]) || K[f % K.length]
    React.useLayoutEffect(() => {
      if (!plan) return
      plan.d.zeruj()
      const { zanik, kod } = poza(plan.d, 0)
      ustaw({ zanik, kod })
    }, [plan, poza])
    const zan = o.zanik
    return (
      <AbsoluteFill style={{ background: TLO }}>
        {plan && <Plotno plan={plan} t={f} poza={poza} probki={probki} skala={skala} migawka={0} />}
        {zan && <AbsoluteFill style={{ background: `linear-gradient(90deg, ${ZANIK.map(([x, a]) => `rgba(11,13,16,${a}) ${((zan[0] + (zan[1] - zan[0]) * x) * 100).toFixed(2)}%`).join(', ')})` }} />}
        {o.kod && <Kod L={o.kod} />}
      </AbsoluteFill>
    )
  }
export const MiniaturyGK = WER.map((w) => ({ id: `${w}-Miniatury`, w, C: min(w) }))
