import React from 'react'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { Easing } from 'remotion'
import { FONT, TUSZ, clamp01, k, lerp } from '../hc100/wspolne'
import { CZERW } from '../zt231/Film'
import { torTasmy } from './etykiety'
import { ZIEL, ZOLTE, bry, type Sprzet } from './Zestaw'

// Nakładki 2D do filmów o taśmie barwiącej („brak taśmy”, „taśma się marszczy”): strzałka kierunku, wymiary na modelu, przekrój zmarszczki, miarka.

export type P2 = [number, number]
/** punkt taśmy barwiącej w świecie przy otwartej klapie: s = cm od zejścia z dolnej rolki, x = cm od osi */
export const naBarwiacej = (H: Sprzet, rz: number, rn: number, s: number, x = 0): V3 => {
  const [z, y] = torTasmy(bry(H.odm), rz, rn).p(s)
  return [x, y, z]
}
/** łuk ze strzałką przez punkty 3D (np. kierunek obrotu pokrętła); u = 0..1 narysowana część */
export const LukStrzalka: React.FC<{ kadr: Kadr; P: V3[]; u: number; kol?: string; gr?: number; o?: number }> = ({ kadr, P, u, kol = TUSZ, gr = 16, o = 1 }) => {
  if (u <= 0.01 || o <= 0.01) return null
  const E = P.map((p) => naEkran(kadr, p))
  const n = E.length - 1
  const w = (f: number) => { const i = Math.min(n - 1, Math.floor(f * n)); const q = f * n - i; return [lerp(E[i][0], E[i + 1][0], q), lerp(E[i][1], E[i + 1][1], q)] }
  const pk = Array.from({ length: 41 }, (_, i) => w((i / 40) * u))
  const [e, f] = [w(u), w(Math.max(0, u - 0.06))]
  const l = Math.hypot(e[0] - f[0], e[1] - f[1]) || 1
  const [x, y] = [(e[0] - f[0]) / l, (e[1] - f[1]) / l]
  const g = gr * 3 * Math.min(1, u * 4)
  const c = [e[0] + x * g * 0.62, e[1] + y * g * 0.62]
  const linia = `M${pk.map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join('L')}`
  const grot = `M${c[0]} ${c[1]}L${c[0] - x * g - y * g * 0.72} ${c[1] - y * g + x * g * 0.72}L${c[0] - x * g + y * g * 0.72} ${c[1] - y * g - x * g * 0.72}Z`
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: o }}>
      <path d={linia} fill="none" stroke="#FFFFFF" strokeWidth={gr + 14} strokeLinecap="round" strokeLinejoin="round" />
      <path d={grot} fill="#FFFFFF" stroke="#FFFFFF" strokeWidth={16} strokeLinejoin="round" />
      <path d={linia} fill="none" stroke={kol} strokeWidth={gr} strokeLinecap="round" strokeLinejoin="round" />
      <path d={grot} fill={kol} />
    </svg>
  )
}
/** łuk nad górnym pokrętłem (lewe żółte koło): od przodu przez wierzch do tyłu; r = promień w cm */
export const lukPokretla = (gora: V3, r = 3.5, a0 = 12, a1 = 128): V3[] => Array.from({ length: 25 }, (_, i) => { const a = (lerp(a0, a1, i / 24) * Math.PI) / 180; return [-7.0, gora[1] + r * Math.sin(a), gora[2] + r * Math.cos(a)] as V3 })

export const Svg: React.FC<{ o?: number; children: React.ReactNode }> = ({ o = 1, children }) => (
  <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: o }}>{children}</svg>
)
/** wymiar między dwoma punktami ekranu, z kreskami na końcach; u = 0..1 rysowanie od środka */
export const Wymiar: React.FC<{ a: P2; b: P2; u: number; kol: string; gr?: number }> = ({ a, b, u, kol, gr = 9 }) => {
  if (u <= 0.01) return null
  const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  const p = (q: P2) => [lerp(m[0], q[0], u), lerp(m[1], q[1], u)]
  const [A, C] = [p(a), p(b)]
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
  const n = [(-(b[1] - a[1]) / l) * 24, ((b[0] - a[0]) / l) * 24]
  const d = `M${A[0]} ${A[1]}L${C[0]} ${C[1]}M${A[0] - n[0]} ${A[1] - n[1]}L${A[0] + n[0]} ${A[1] + n[1]}M${C[0] - n[0]} ${C[1] - n[1]}L${C[0] + n[0]} ${C[1] + n[1]}`
  return (
    <>
      <path d={d} fill="none" stroke="#FFFFFF" strokeWidth={gr + 9} strokeLinecap="round" />
      <path d={d} fill="none" stroke={kol} strokeWidth={gr} strokeLinecap="round" />
    </>
  )
}
/** linia pomocnicza przerywana od a do b; u = narysowana część */
export const Pomocnicza: React.FC<{ a: P2; b: P2; u: number; kol: string; gr?: number }> = ({ a, b, u, kol, gr = 6 }) => {
  if (u <= 0.01) return null
  const c: P2 = [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]
  return (
    <>
      <path d={`M${a[0]} ${a[1]}L${c[0]} ${c[1]}`} stroke="#FFFFFF" strokeWidth={gr + 7} strokeLinecap="round" strokeDasharray="20 18" opacity={0.9} />
      <path d={`M${a[0]} ${a[1]}L${c[0]} ${c[1]}`} stroke={kol} strokeWidth={gr} strokeLinecap="round" strokeDasharray="20 18" />
    </>
  )
}
/** prosta gruba strzałka z białą obwódką, rysowana od początku (u 0..1) */
export const Strzala: React.FC<{ a: P2; b: P2; u: number; kol: string; gr?: number }> = ({ a, b, u, kol, gr = 26 }) => {
  if (u <= 0.02) return null
  const e: P2 = [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
  const [x, y] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
  const g = gr * 2.9 * Math.min(1, u * 3)
  const s: P2 = [e[0] - x * g * 0.6, e[1] - y * g * 0.6]
  const d1 = `M${a[0]} ${a[1]}L${s[0]} ${s[1]}`
  const d2 = `M${e[0]} ${e[1]}L${e[0] - x * g - y * g * 0.7} ${e[1] - y * g + x * g * 0.7}L${e[0] - x * g + y * g * 0.7} ${e[1] - y * g - x * g * 0.7}Z`
  return (
    <>
      <path d={d1} stroke="#FFFFFF" strokeWidth={gr + 16} strokeLinecap="round" fill="none" />
      <path d={d2} stroke="#FFFFFF" strokeWidth={18} strokeLinejoin="round" fill="#FFFFFF" />
      <path d={d1} stroke={kol} strokeWidth={gr} strokeLinecap="round" fill="none" />
      <path d={d2} fill={kol} stroke={kol} strokeWidth={3} strokeLinejoin="round" />
    </>
  )
}

/** nakładka przycięta tymi samymi kołami co ujęcia w Zestawie: odsłania się kołem od we (środek a, czas da), znika pod kołem od wy (środek b, czas db) */
export const Kolem: React.FC<{ t: number; we: number; a: P2; da: number; wy: number; b: P2; db: number; children: React.ReactNode }> = ({ t, we, a, da, wy, b, db, children }) => {
  const r = (x: number, [cx, cy]: P2) => Math.max(...[0, 1920].flatMap((q) => [0, 1080].map((w) => Math.hypot(q - cx, w - cy)))) * 1.02 * Easing.inOut(Easing.poly(2.4))(clamp01(x)) + 2
  if (t < we || t >= wy + db) return null
  const R = r((t - wy) / db, b)
  const clip = t < we + da ? `circle(${r((t - we) / da, a)}px at ${a[0]}px ${a[1]}px)` : t >= wy ? `path(evenodd, 'M0 0H1920V1080H0Z M${b[0] - R} ${b[1]}a${R} ${R} 0 1 0 ${2 * R} 0a${R} ${R} 0 1 0 ${-2 * R} 0Z')` : undefined
  return <div style={{ position: 'absolute', inset: 0, clipPath: clip }}>{children}</div>
}
/** biała płytka z tekstem, jak podpisy na modelu */
const Plytka: React.FC<{ x: number; y: number; tx: string; u: number; rozm?: number }> = ({ x, y, tx, u, rozm = 44 }) => {
  const w = tx.length * rozm * 0.545 + 44
  return (
    <g opacity={clamp01(u * 1.6)} transform={`translate(${x} ${y + 14 * (1 - u)})`}>
      <rect x={-w / 2} y={-rozm * 0.8} width={w} height={rozm * 1.6} rx={14} fill="#FFFFFF" />
      <text x={0} y={rozm * 0.35} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={rozm} letterSpacing="-0.02em" fill={TUSZ}>{tx}</text>
    </g>
  )
}
/** przekrój zmarszczki: fa = wysokość fałdy 0..1, luz = zaznaczony odstęp 0..1, zd = taśma podniesiona 0..1 (farba zostaje na etykiecie, pod fałdą jej nie ma), pod = podpis śladu 0..1, sk = skala */
export const Przekroj: React.FC<{ fa: number; luz: number; zd: number; pod: number; opis: number; sk?: number }> = ({ fa, luz, zd, pod, opis, sk = 1 }) => {
  const Y = 706 // wierzch etykiety
  const g = 14 // grubość warstwy
  const W = 170
  const h = 250 * fa
  const linia = (y: number, a: number, b: number) => {
    const pk: string[] = []
    for (let i = 0; i <= 120; i++) {
      const x = lerp(a, b, i / 120)
      const u = (x - 960) / W
      pk.push(`${x.toFixed(1)} ${(y - h * Math.exp(-(u * u) * 1.9)).toFixed(1)}`)
    }
    return `M${pk.join('L')}`
  }
  const up = -250 * zd
  const br = W * 0.86 * clamp01(fa * 1.4) // połowa szerokości miejsca bez farby
  const [L, P] = [250, 1670]
  return (
    <Svg>
      <g transform={`translate(960 600) scale(${sk}) translate(-960 -600)`}>
        <rect x={130} y={Y + 74} width={1660} height={26} rx={6} fill="#E2B866" />
        <rect x={L} y={Y} width={P - L} height={74} rx={10} fill="#FFFFFF" stroke="#C9D2D8" strokeWidth={3} />
        <path d={`M${L + 6} ${Y - g / 2}H${960 - br}M${960 + br} ${Y - g / 2}H${P - 6}`} stroke="#0B0C0E" strokeWidth={g} strokeLinecap="butt" opacity={zd > 0 ? 1 : 0} />
        <g transform={`translate(0 ${up})`}>
          <path d={linia(Y - g * 1.9, 60, 1860)} fill="none" stroke="#7C8B97" strokeWidth={g * 1.1} />
          <path d={linia(Y - g / 2, 60, 1860)} fill="none" stroke="#0B0C0E" strokeWidth={g * 1.15} strokeDasharray={undefined} opacity={zd > 0 ? 0 : 1} />
          {zd > 0 && <path d={linia(Y - g / 2, 960 - br, 960 + br)} fill="none" stroke="#0B0C0E" strokeWidth={g * 1.15} />}
          {zd > 0 && <path d={`${linia(Y - g / 2, 60, L + 6)}${linia(Y - g / 2, P - 6, 1860)}`} fill="none" stroke="#0B0C0E" strokeWidth={g * 1.15} />}
        </g>
        {luz > 0 && <Wymiar a={[960, Y - 6]} b={[960, Y - h + 10 + up * 0]} u={luz} kol={CZERW} gr={11} />}
        <Plytka x={470} y={Y - 110 + up} tx="taśma barwiąca" u={opis} />
        <Plytka x={470} y={Y + 178} tx="etykieta" u={opis} />
        {pod > 0 && (
          <>
            <rect x={960 - br} y={Y - g - 3} width={2 * br * clamp01(pod * 1.5)} height={g + 6} rx={4} fill={ZOLTE} />
            <path d={`M960 ${Y + 6}V${Y + 6 + 130 * clamp01(pod * 1.5)}`} stroke={TUSZ} strokeWidth={5} />
            <Plytka x={960} y={Y + 178} tx="jasny ślad" u={pod} />
          </>
        )}
      </g>
    </Svg>
  )
}
/** miarka 0..20 cm: ile etykiet już przeszło; c = centymetry, o = krycie */
export const Miarka: React.FC<{ c: number; doo?: number; o: number; x?: number; y0?: number; y1?: number }> = ({ c, doo = 20, o, x = 1590, y0 = 300, y1 = 900 }) => {
  if (o <= 0.01) return null
  const y = lerp(y0, y1, clamp01(c / doo))
  const got = c >= doo - 0.05
  return (
    <Svg o={o}>
      <rect x={x - 90} y={y0 - 190} width={330} height={y1 - y0 + 250} rx={28} fill="#FFFFFF" />
      <text x={x + 75} y={y0 - 78} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={86} letterSpacing="-0.03em" fill={TUSZ} style={{ fontVariantNumeric: 'tabular-nums' }}>{Math.min(doo, Math.floor(c + 0.05))} cm</text>
      <path d={`M${x} ${y0}V${y1}`} stroke="#DCE4E7" strokeWidth={26} strokeLinecap="round" />
      <path d={`M${x} ${y0}V${y}`} stroke={got ? ZIEL : TUSZ} strokeWidth={26} strokeLinecap="round" />
      {Array.from({ length: doo / 5 + 1 }, (_, i) => (
        <g key={i} transform={`translate(${x + 44} ${lerp(y0, y1, (i * 5) / doo)})`}>
          <path d="M0 0H30" stroke={TUSZ} strokeWidth={6} strokeLinecap="round" />
          <text x={52} y={15} fontFamily={FONT} fontWeight={650} fontSize={42} fill={TUSZ}>{i * 5}</text>
        </g>
      ))}
    </Svg>
  )
}
