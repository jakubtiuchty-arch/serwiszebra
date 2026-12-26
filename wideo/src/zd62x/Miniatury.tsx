import React from 'react'
import { AbsoluteFill, useCurrentFrame } from 'remotion'
import * as THREE from 'three'
import type { Kadr, Ustawienia, V3 } from '../hc100/silnik'
import { ciemno } from '../zt231/Film'
import { plotno, tekstura } from '../zt231/model'
import { SKOK, type Wstega } from '../zt610/model'
import { GILZA_T } from './etykiety'
import { SZER, type DrukarkaFilm } from './film'
import type { Wersja } from './model'
import { DOT, UI, type StanDotyku, type StanWysw } from './ekrany'
import { zarGlowicy } from './zarGlowicy'
import { Plotno, useZasoby } from './Zasoby'
import { czujnikNa, nadCzujnikiem, sprzet, stan, torOpcji, uniesTasme, wBok, type OpcjeStanu, type Sprzet, type Stan } from './Zestaw'

// Podkłady do miniatur YouTube serii ZD620 i ZD621: sam element omawiany w filmie, z bliska, bez napisów (klatka = kadr).
// Element stoi po prawej, lewa strona zostaje ciemna i pusta na napis. Wzór: zd220/Miniatury.tsx (ta sama budowa wnętrza).

/** zanik = od i do jakiej części szerokości obudowa wychodzi z cienia: panel z bliska wypełnia kadr, a pod napisem jest ciemno */
type Min = { kadr: Kadr; ust: Ustawienia; zanik?: [number, number] }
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
type Nadruk = 'blada' | 'linie' | 'coDruga' | 'zlany' | 'rozmazany' | 'ustawienia'
/** etykieta z ustawieniami (wartość, nazwa): te same wiersze co w filmie, większe i pogrubione */
const USTAW: [string, string][] = [['+10.0', 'DARKNESS'], ['4.0 IPS', 'PRINT SPEED'], ['TEAR OFF', 'PRINT MODE'], ['GAP/NOTCH', 'MEDIA TYPE'], ['832', 'PRINT WIDTH']]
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
  if (rodz === 'ustawienia') {
    const mono = (cm: number, al: CanvasTextAlign) => {
      f.font = `700 ${cm * SK}px Menlo, Consolas, monospace`
      f.textAlign = al
    }
    mono(0.56, 'center')
    f.fillText('PRINTER CONFIGURATION', W / 2, 0.92 * SK, W - 1.1 * SK)
    f.fillRect(L, 1.14 * SK, R - L, 0.06 * SK)
    mono(0.54, 'left')
    USTAW.forEach(([a, b], i) => {
      f.fillText(a, L + 0.1 * SK, (1.86 + i * 0.74) * SK)
      f.fillText(b, L + 4.7 * SK, (1.86 + i * 0.74) * SK)
    })
    c.drawImage(dr, 0, 0)
    c.drawImage(dr, 0.035 * SK, 0)
    c.drawImage(dr, 0.018 * SK, 0.02 * SK)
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

/** menu System > Settings z pozycją „Set Password” (kolejność z instrukcji ZD621); układ ekranu z prawdziwego zrzutu listy System */
const ekranHasla = (d: DrukarkaFilm) => {
  const q = d as unknown as { ekranK: HTMLCanvasElement; ekranT: THREE.Texture; ekranKl: string }
  const c = q.ekranK.getContext('2d')!
  const s = q.ekranK.width / DOT.w
  c.setTransform(s, 0, 0, s, 0, 0)
  ;['Display Time Format', 'Password Level', 'Set Password', 'Power Up Action', 'Head Close Action'].forEach((a, i) => {
    const y = 46.5 + i * 44.2
    c.fillStyle = i === 2 ? UI.zol : '#FFFFFF'
    c.fillRect(48, y - (i ? 2 : 0), 203, i ? 43 : 41)
    c.font = `700 15.5px InterHC, Inter, Arial, sans-serif`
    c.textAlign = 'left'
    c.textBaseline = 'alphabetic'
    c.fillStyle = '#1B1B1B'
    c.fillText(a, 51, y + 26.5)
  })
  q.ekranKl = 'haslo'
  q.ekranT.needsUpdate = true
}

// ───────────────────────── panel z diodami i ekranem ─────────────────────────

/** punkt panelu: x = cm od osi, v = cm w górę panelu od środka ekranu */
const naPanelu = (H: Sprzet, x: number, v: number): V3 => {
  const [g, , , b] = H.EKR.rogi
  const l = Math.hypot(g[1] - b[1], g[2] - b[2])
  return [x, H.EKR.sr[1] + ((g[1] - b[1]) / l) * v, H.EKR.sr[2] + ((g[2] - b[2]) / l) * v]
}
type Ujecie = { x: number; v: number; d: number; az: number; el: number; bok: number; dy?: number; zanik?: [number, number] }
/** el = kąt patrzenia względem prostopadłej do panelu (0 = prosto na ekran, minus = niżej, od strony wylotu etykiet) */
const panel = (H: Sprzet, n: Stan, o: OpcjeStanu, U: Ujecie | { z620: Ujecie; dotyk: Ujecie }, f?: (d: DrukarkaFilm) => void): PozaM => (d) => {
  const u = 'z620' in U ? (H.z620 ? U.z620 : U.dotyk) : U
  d.etykiety(null)
  stan(d, H, n, 0.25, { jasnosc: 1, ...o })
  f?.(d)
  const cel = naPanelu(H, u.x, u.v)
  const EL = (H.K.ekran.el ?? 78) + 3
  return { kadr: wBok(orb(cel, u.d, u.az, EL + u.el, 28, u.dy ?? 0), u.bok), ust: swiatlo(cel, 14, [16, 50, 22], 1.05, { niebo: 0.75, otoczenie: 0.5 }), zanik: u.zanik }
}

export const kadry = (w: Wersja): Record<string, PozaM> => {
  const H = sprzet(w)
  const n = w.toLowerCase()
  const T = H.t
  const wyl = (dy = 0, dz = 0): V3 => [0, H.WYL[1] + dy, H.WYL[2] + dz]
  /** wychodząca etykieta: wystaje w cm, dm = mnożnik odległości, bok = przesunięcie w prawo */
  const druk = (tx: (d: DrukarkaFilm) => void, wystaje = 10.4, az = 16, el = 40, dm = 1, bok = 0.245): PozaM => (d) => {
    d.barwiaca({})
    d.etykiety({ posuw: 2 * SKOK, wystaje, druk: 'kod' })
    tx(d)
    return { kadr: wBok(orb(wyl(-1.6, 3.4), (T ? 34 : 31) * dm, az, el), bok), ust: swiatlo(wyl(0, 2), 16) }
  }
  /** głowica przy otwartej klapie */
  const glowica = (f: (d: DrukarkaFilm) => void, d0: number, az: number, el: number, ust: Ustawienia, bok = 0.33): PozaM => (d) => {
    d.otworz(1)
    d.barwiaca(null)
    d.etykiety(null)
    f(d)
    return { kadr: wBok(orb([0, H.GLOW[1] - (T ? 0.6 : 0.3), H.GLOW[2]], d0, az, el), bok), ust }
  }
  const zl = (q: V3): V3[] => [[q[0] - 3, 0.6, q[2] - 14], [q[0] - 14, 0.4, q[2] - 22]]
  const M: Record<string, PozaM> = {
    'otwarta-glowica': (d) => {
      d.barwiaca({})
      d.etykiety({ posuw: 0, wystaje: 0.2, druk: 'puste' })
      d.otworz(0.075)
      const z = H.ZATRZ(1)
      return { kadr: wBok(orb([z[0] - 1.5, z[1] + 0.6, z[2] + 1.2], T ? 33 : 30, 52, 12), 0.3), ust: swiatlo(z, 16, [40, 46, 40], 1.6, { niebo: 0.9, otoczenie: 0.7 }) }
    },
    'brak-etykiet': (d) => {
      d.otworz(1)
      d.barwiaca({})
      const tor = uniesTasme(1, T ? 24 : 30)
      d.etykiety({ posuw: 0, wystaje: 1.2, tor })
      const p = czujnikNa(d, H, 0)
      d.promien(p, nadCzujnikiem(H, tor).h, '#FF1F1F', 1)
      return { kadr: wBok(orb([0, p[1] + 1.6, p[2]], T ? 25 : 23, 14, 15), T ? 0.27 : 0.285), ust: swiatlo(p, 14) }
    },
    'przegrzana-glowica': glowica((d) => {
      d.zar(0.75, '#D81E00')
      zarGlowicy(d, 1)
    }, T ? 24 : 21, 20, T ? 0 : 8, ciemno({ tlo: TLO, cienR: 14, cienCel: H.GLOW, klucz: [10, 40, 60], kluczSila: 0.18, niebo: 0.22, otoczenie: 0.3 })),
    'zimna-glowica': glowica(() => {}, T ? 24 : 21, 20, T ? 0 : 8, { ...swiatlo(H.GLOW, 14, [-10, 40, 60], 1.5), tlo: '#0B2338' }),
    'nie-rozpoznaje-glowicy': glowica(() => {}, T ? 21 : 19, 38, T ? 8 : 4, swiatlo(H.GLOW, 14, [-16, 40, 60], 1.9), 0.285),
    'awaria-glowicy': panel(H, 'stop', {}, { z620: { x: -1.7, v: 0.9, d: 18, az: -9, el: -22, bok: 0.24, zanik: [0.32, 0.56] }, dotyk: { x: -1, v: 1.3, d: 20, az: -8, el: -24, bok: 0.26, zanik: [0.33, 0.55] } }),
    'brak-pamieci': panel(H, 'pamiec', {}, { z620: { x: -2.1, v: 0.5, d: 16.8, az: -7, el: -12, bok: 0.25, zanik: [0.32, 0.56] }, dotyk: { x: 0, v: 0.5, d: 23.5, az: -7, el: -14, bok: 0.255, zanik: [0.33, 0.55] } }),
    pauza: panel(H, 'pauza', {}, { z620: { x: 0, v: 0.4, d: 20, az: -9, el: -16, bok: 0.25, zanik: [0.32, 0.56] }, dotyk: { x: -1, v: 1.3, d: 20, az: -9, el: -20, bok: 0.26, zanik: [0.33, 0.55] } }),
    'nie-wlacza-sie': panel(H, 'zgaszona', {}, { z620: { x: -2.4, v: 0.5, d: 20, az: -12, el: -26, bok: 0.24, zanik: [0.32, 0.56] }, dotyk: { x: -0.6, v: 0.5, d: 24, az: -12, el: -26, bok: 0.26, zanik: [0.32, 0.56] } }),
    zawieszona: panel(H, 'wisi', {}, { z620: { x: -1.75, v: 2.7, d: 13.8, az: -8, el: -30, bok: 0.25, zanik: [0.32, 0.56] }, dotyk: { x: -0.15, v: 3.2, d: 12.4, az: -8, el: -30, bok: 0.25, zanik: [0.32, 0.56] } }),
    'nic-nie-drukuje': panel(H, 'daneStop', {}, { z620: { x: -2.1, v: 1.8, d: 15.2, az: 8, el: -26, bok: 0.25, zanik: [0.32, 0.56] }, dotyk: { x: -1.2, v: 1.5, d: 20.5, az: 8, el: -26, bok: 0.262, zanik: [0.33, 0.55] } }),
    // ZD620: kadr kończy się nad adresem IP z ekranu (bez Wi-Fi drukarka go nie ma)
    wifi: panel(H, 'gotowa', { siec: 'r' }, { z620: { x: -1.75, v: 4.3, d: 16.7, az: -8, el: -24, bok: 0.28, zanik: [0.42, 0.56] }, dotyk: { x: -1, v: 1.7, d: 19.2, az: -8, el: -22, bok: 0.265, zanik: [0.33, 0.55] } }),
    'blady-wydruk': druk((d) => nadruk(d, 'blada')),
    'biale-linie': druk((d) => {
      nadruk(d, 'linie')
      d.wydruk.martwe([3.05, 7.35], 0.075)
    }, 10.4, -12, 44),
    'kody-sie-nie-skanuja': druk((d) => nadruk(d, 'zlany'), 6.2, 20, 46, 0.82, 0.255),
    'puste-etykiety': druk((d) => d.etykiety({ posuw: 0, wystaje: 10.4, druk: 'puste' }), 10.4, -16, 34, 1, T ? 0.25 : 0.265),
    'przesuniety-wydruk': druk((d) => d.etykiety({ posuw: 2 * SKOK, wystaje: 11.5, druk: 'przesuniety' }), 11.5),
    'co-druga-etykieta': druk((d) => nadruk(d, 'coDruga'), 13, -10, 42, 1, 0.25),
    'nie-zapisuje-ustawien': druk((d) => nadruk(d, 'ustawienia'), 5.5, 13, 48, 0.84, 0.252),
    'komputer-nie-widzi-drukarki': (d) => {
      const z = H.ZL.usb
      d.etykiety(null)
      d.usb(0.84, zl(z))
      return { kadr: wBok(orb([z[0] - 0.4, z[1] + 0.5, z[2] - 1.6], 17, 156, 20), 0.24), ust: swiatlo(z, 14, [24, 46, -50]), zanik: [0.3, 0.5] }
    },
    'brak-sieci': (d) => {
      const z = H.ZL.lan
      d.etykiety(null)
      d.lan(0.84, [0, 0], zl(z))
      return { kadr: wBok(orb([z[0] - 0.2, z[1] + 0.5, z[2] - 1.6], 17, 152, 20), 0.24), ust: swiatlo(z, 14, [24, 46, -50]), zanik: [0.3, 0.5] }
    },
  }
  if (T) {
    M['brak-tasmy'] = (d) => {
      d.otworz(1)
      d.etykiety({ posuw: 0, wystaje: 1.2 })
      d.barwiaca({ rz: GILZA_T, rn: 1.95, folia: false })
      return { kadr: wBok(orb([0, H.TRZP.dol[1] + 1.6, H.TRZP.dol[2]], 34, 22, 12), 0.275), ust: swiatlo(H.TRZP.dol, 16, [10, 46, 60]) }
    }
    M['marszczenie-tasmy'] = (d) => {
      d.otworz(1)
      d.etykiety({ posuw: 0, wystaje: 1.2 })
      d.barwiaca({ posuw: 8, zm: 1 })
      return { kadr: wBok(orb([0, H.GLOW[1] + 0.6, H.GLOW[2]], 32, 20, 10), 0.265), ust: swiatlo(H.GLOW, 16, [-20, 46, 50]) }
    }
    M['wydruk-sie-rozmazuje'] = druk((d) => nadruk(d, 'rozmazany'), 10.4, -14, 42)
  }
  if (H.dotyk) {
    M['ekran-nie-reaguje'] = panel(H, 'gotowa', { ekran: { e: 'system', traf: 2 } }, { x: 0, v: 0.3, d: 24, az: -8, el: -14, bok: 0.265, zanik: [0.33, 0.55] })
    M['haslo-panelu'] = panel(H, 'gotowa', { ekran: { e: 'system', traf: 2 } }, { x: -1.4, v: 0.5, d: 16.5, az: 6, el: -16, bok: 0.28, zanik: [0.33, 0.55] }, ekranHasla)
  }
  M['blad-obcinaka'] = (d) => {
    d.barwiaca({})
    d.obetnij(true, 0.4)
    d.etykiety(null)
    return { kadr: wBok(orb([-0.8, H.OBC[1] - 0.2, H.OBC[2]], 17.5, 22, 12), 0.29), ust: swiatlo(H.OBC, 14, [-8, 24, 62], 2.6) }
  }
  // drzwiczki odklejaka otwarte: etykieta schodzi razem z podkładem, widać wałek, czujnik i złoty zatrzask
  M['nie-odkleja-etykiet'] = (d) => {
    d.barwiaca({})
    d.op.odklejak({ otwarty: 1 })
    d.etykiety({ T: torOpcji(H, 'podkladOtw'), posuw: SKOK, wystaje: 7, druk: 'kod' })
    const p = H.MO.krawedz
    return { kadr: wBok(orb([0, p[1] - 1.4, p[2] + 2.4], 26, 24, 30), 0.27), ust: swiatlo(p, 16, [-14, 50, 50], 2.0) }
  }
  M['akumulator-nie-laduje'] = (d) => {
    d.etykiety(null)
    const cz = { kolor: '#FF2A1F', moc: 1 }
    const zg = { kolor: '#000000', moc: 0 }
    d.op.bateria({ diody: [cz, zg, zg, zg] })
    const p = H.MO.dioda0
    return { kadr: wBok(orb([p[0] - 0.7, p[1] - 0.8, p[2]], 10.5, 24, 12), 0.22), ust: swiatlo(p, 14, [10, 30, 60], 2.2), zanik: [0.3, 0.56] }
  }
  return Object.fromEntries(Object.entries(M).map(([k, v]) => [`${n}-${k}`, v]))
}
const WER: Wersja[] = ['ZD620d', 'ZD620t', 'ZD621d', 'ZD621t']
export const MIN = Object.fromEntries(WER.map((w) => [w, kadry(w)])) as Record<Wersja, Record<string, PozaM>>

const min =
  (w: Wersja): React.FC<{ probki: number; skala: number; slug?: string }> =>
  ({ probki, skala, slug }) => {
    const f = useCurrentFrame()
    const plan = useZasoby(w, undefined, true)
    const K = Object.values(MIN[w])
    const [zan, ustaw] = React.useState<[number, number] | null>(null)
    const poza = (slug && MIN[w][slug]) || K[f % K.length]
    React.useLayoutEffect(() => {
      if (!plan) return
      plan.d.zeruj()
      ustaw(poza(plan.d, 0).zanik ?? null)
    }, [plan, poza])
    return (
      <AbsoluteFill style={{ background: TLO }}>
        {plan && <Plotno plan={plan} t={f} poza={poza} probki={probki} skala={skala} migawka={0} />}
        {zan && <AbsoluteFill style={{ background: `linear-gradient(90deg, ${ZANIK.map(([x, a]) => `rgba(11,13,16,${a}) ${((zan[0] + (zan[1] - zan[0]) * x) * 100).toFixed(2)}%`).join(', ')})` }} />}
      </AbsoluteFill>
    )
  }
export const MiniaturyZD = WER.map((w) => ({ id: `${w}-Miniatury`, w, C: min(w) }))
