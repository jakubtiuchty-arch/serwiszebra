import React from 'react'
import type { Kadr, V3 } from '../hc100/silnik'
import { IN, OUT, TUSZ, clamp01, k, lerp } from '../hc100/wspolne'
import { SPR } from '../zt231/Film'
import { azK, odl, type Budowa } from './Zestaw'

// Okrągłe okno z podglądem diody i pierścień czasu wokół niego (filmy „świeci na żółto”, „porządkuje pamięć”, „pamięć FLASH”).

/** ile pikseli kadru ma 1 cm w odległości celu kamery */
export const pxNaCm = (c: Kadr) => 1080 / (2 * odl(c) * Math.tan(((c.fov ?? 26) * Math.PI) / 360))
/** ten sam obraz przesunięty tak, że środek kadru wypada w punkcie (x, y) */
export const wPunkt = (c: Kadr, x: number, y: number): Kadr => {
  const a = azK(c)
  const e = Math.asin((c.poz[1] - c.cel[1]) / odl(c))
  const q = 1 / pxNaCm(c)
  const [dx, dy] = [-(x - 960) * q, (y - 540) * q]
  const v: V3 = [Math.cos(a) * dx - Math.sin(e) * Math.sin(a) * dy, Math.cos(e) * dy, -Math.sin(a) * dx - Math.sin(e) * Math.cos(a) * dy]
  const g = (p: V3): V3 => [p[0] + v[0], p[1] + v[1], p[2] + v[2]]
  return { ...c, poz: g(c.poz as V3), cel: g(c.cel as V3) }
}
/** ścieżka koła w pikselach kadru; r < 1 = nic */
export const kolo = (x: number, y: number, r: number) => (r < 1 ? 'M0 0Z' : `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0Z`)
/** koło zakrywa cały kadr */
export const pelne = (x: number, y: number) => Math.hypot(Math.max(x, 1920 - x), Math.max(y, 1080 - y)) + 4

export const Svg: React.FC<{ children: React.ReactNode; op?: number }> = ({ children, op = 1 }) => (
  <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: op }}>{children}</svg>
)
/** łuk o środku (x, y): ułamki obwodu a..b, od góry zgodnie z ruchem wskazówek zegara */
const luk = (x: number, y: number, r: number, a: number, b: number) => {
  const p = (u: number) => [x + r * Math.sin(u * 2 * Math.PI), y - r * Math.cos(u * 2 * Math.PI)].map((v) => v.toFixed(2)).join(' ')
  const m = (a + b) / 2
  return `M${p(a)}A${r.toFixed(2)} ${r.toFixed(2)} 0 0 1 ${p(m)}A${r.toFixed(2)} ${r.toFixed(2)} 0 0 1 ${p(b)}`
}
/** pierścień czasu: n pól (sekundy albo minuty), u = ile czasu minęło (0..1); rama = biała obwódka okna */
export const Zegar: React.FC<{ x: number; y: number; r: number; n: number; u: number; kol: string; op?: number; gr?: number; rama?: boolean; tor?: string }> = ({ x, y, r, n, u, kol, op = 1, gr = 26, rama = true, tor = '#CBD5DB' }) => {
  if (op <= 0.003 || r < 2) return null
  const od = Math.min(0.012, 5 / (2 * Math.PI * r)) + gr / 2 / (2 * Math.PI * r) * 0.35
  return (
    <Svg op={op}>
      {rama && <circle cx={x} cy={y} r={r} fill="none" stroke="#FFFFFF" strokeWidth={gr + 22} />}
      {Array.from({ length: n }, (_, i) => {
        const [a, b] = [i / n + od, (i + 1) / n - od]
        const f = clamp01(u * n - i)
        return (
          <g key={i} fill="none" strokeWidth={gr}>
            <path d={luk(x, y, r, a, b)} stroke={tor} />
            {f > 0.01 && <path d={luk(x, y, r, a, lerp(a, b, f))} stroke={kol} />}
          </g>
        )
      })}
    </Svg>
  )
}
/** licznik na białej płytce: liczba i jednostka; (x, y) = środek */
export const Licznik: React.FC<{ t: number; od: number; doo: number; x: number; y: number; n: number; jedn: string; rozm?: number }> = ({ t, od, doo, x, y, n, jedn, rozm = 120 }) => {
  const we = k(t, od, od + 0.26, SPR)
  return (
    <div style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) scale(${lerp(0.7, 1, we)})`, opacity: k(t, od, od + 0.1) * (1 - k(t, doo - 0.14, doo, IN)), background: '#FFFFFF', color: TUSZ, borderRadius: 26, padding: `0 ${rozm * 0.3}px`, height: rozm * 1.3, display: 'flex', alignItems: 'baseline', justifyContent: 'center', gap: rozm * 0.14, whiteSpace: 'pre' }}>
      <span style={{ fontSize: rozm, fontWeight: 780, lineHeight: `${rozm * 1.28}px`, letterSpacing: '-0.03em', fontVariantNumeric: 'tabular-nums' }}>{n}</span>
      <span style={{ fontSize: rozm * 0.56, fontWeight: 700 }}>{jedn}</span>
    </div>
  )
}
/** pierścień rozchodzący się od punktu na ekranie */
export const Fala: React.FC<{ t: number; a: number; x: number; y: number; r0: number; r1: number; kol: string; dl?: number }> = ({ t, a, x, y, r0, r1, kol, dl = 0.5 }) => {
  if (t < a || t > a + dl) return null
  const u = k(t, a, a + dl, OUT)
  return <Svg op={1 - k(t, a + dl * 0.35, a + dl)}><circle cx={x} cy={y} r={lerp(r0, r1, u)} fill="none" stroke={kol} strokeWidth={lerp(24, 6, u)} /></Svg>
}
/** chwila, w której lektor wymawia nazwę modelu w scenie 1 (różnie zapisana w slowa.json) */
export const chwilaModelu = (B: Budowa) => {
  for (const s of ['gie', 'gk', 'gc', B.H.w.toLowerCase()]) {
    try {
      return B.T(1, s)
    } catch { /* następny zapis */ }
  }
  return 1
}
