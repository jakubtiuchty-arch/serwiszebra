import React from 'react'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, OUT, TUSZ, k, lerp } from '../hc100/wspolne'
import { SPR } from '../zt231/Film'

// Nakładki 2D do filmów o kablach (nie widzi USB, brak sieci): rozbłysk przy wtyczce, numer kolejności, kursor na monitorze, wymiar wzdłuż kabla.

const SVG: React.FC<{ children: React.ReactNode; opacity?: number }> = ({ children, opacity = 1 }) => (
  <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity }}>{children}</svg>
)
/** pierścień rozchodzący się z punktu, w którym sygnał doszedł albo zgasł; dl = czas trwania */
export const Blysk: React.FC<{ t: number; a: number; kadr: Kadr; p: V3; kol: string; r?: number; dl?: number }> = ({ t, a, kadr, p, kol, r = 90, dl = 0.42 }) => {
  if (t < a || t > a + dl) return null
  const [x, y] = naEkran(kadr, p)
  const u = k(t, a, a + dl, OUT)
  return (
    <SVG opacity={1 - k(t, a + dl * 0.45, a + dl)}>
      <circle cx={x} cy={y} r={lerp(r * 0.25, r, u)} fill="none" stroke={kol} strokeWidth={lerp(20, 7, u)} />
    </SVG>
  )
}
/** duża cyfra w kole i podpis na płytce: kolejność czynności; p = punkt, nad którym stoi */
export const Numer: React.FC<{ t: number; od: number; doo: number; kadr: Kadr; p: V3; nr: number; tx: string; dy?: number }> = ({ t, od, doo, kadr, p, nr, tx, dy = 0 }) => {
  const [x, y] = naEkran(kadr, p)
  const we = k(t, od, od + 0.28, SPR)
  const op = k(t, od, od + 0.1) * (1 - k(t, doo - 0.14, doo, IN))
  return (
    <div style={{ position: 'absolute', left: x, top: y + dy, transform: `translate(-50%,-50%) scale(${lerp(0.7, 1, we)})`, opacity: op, display: 'flex', alignItems: 'center' }}>
      <div style={{ width: 112, height: 112, borderRadius: 56, background: TUSZ, color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 74, fontWeight: 800, zIndex: 1 }}>{nr}</div>
      <div style={{ marginLeft: -34, padding: '9px 32px 13px 54px', background: '#FFFFFF', color: TUSZ, borderRadius: '0 18px 18px 0', fontSize: 58, fontWeight: 700, letterSpacing: '-0.022em', lineHeight: 1.1, whiteSpace: 'pre' }}>{tx}</div>
    </div>
  )
}
/** strzałka od punktu do punktu (łuk w górę), rysuje się od od do od + 0,4 */
export const Strzalka: React.FC<{ t: number; od: number; doo: number; a: [number, number]; b: [number, number]; luk?: number }> = ({ t, od, doo, a, b, luk = 90 }) => {
  const u = k(t, od, od + 0.42, OUT)
  const [cx, cy] = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - luk]
  const q = (x: number): [number, number] => [(1 - x) ** 2 * a[0] + 2 * x * (1 - x) * cx + x * x * b[0], (1 - x) ** 2 * a[1] + 2 * x * (1 - x) * cy + x * x * b[1]]
  const [gx, gy] = q(u)
  const [hx, hy] = q(Math.max(0, u - 0.05))
  const al = Math.atan2(gy - hy, gx - hx)
  const P = Array.from({ length: 41 }, (_, i) => q((i / 40) * u))
  const gr = (d: number) => `${gx - 34 * Math.cos(al + d)} ${gy - 34 * Math.sin(al + d)}`
  return (
    <SVG opacity={k(t, od, od + 0.06) * (1 - k(t, doo - 0.14, doo))}>
      {[['#FFFFFF', 22], [TUSZ, 11]].map(([c, w]) => (
        <path key={c} d={`M${P.map((z) => z.map((v) => v.toFixed(1)).join(' ')).join('L')}M${gr(0.62)}L${gx} ${gy}L${gr(-0.62)}`} fill="none" stroke={c as string} strokeWidth={w as number} strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </SVG>
  )
}
/** zwykły kursor strzałkowy; p = punkt na ekranie monitora, klik = chwile kliknięć */
export const Kursor: React.FC<{ t: number; od: number; doo: number; kadr: Kadr; p: V3; klik?: number[]; sk?: number }> = ({ t, od, doo, kadr, p, klik = [], sk = 1 }) => {
  const [x, y] = naEkran(kadr, p)
  const w = klik.reduce((m, a) => Math.max(m, k(t, a - 0.08, a, IN) * (1 - k(t, a + 0.05, a + 0.2, OUT))), 0)
  return (
    <SVG opacity={k(t, od, od + 0.12) * (1 - k(t, doo - 0.12, doo))}>
      <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${(sk * (1 - 0.16 * w)).toFixed(4)})`}>
        <path d="M0 0V74L18 58L31 88L45 82L32 52H56Z" fill={TUSZ} stroke="#FFFFFF" strokeWidth={7} strokeLinejoin="round" />
      </g>
    </SVG>
  )
}
/** wymiar biegnący wzdłuż kabla: linia odsunięta o ods px od rzutu punktów P, kreski na końcach i podpis pośrodku */
export const Wymiar: React.FC<{ t: number; od: number; doo: number; kadr: Kadr; P: V3[]; ods: number; tx: string; dx?: number; dy?: number }> = ({ t, od, doo, kadr, P, ods, tx, dx = 0, dy = 0 }) => {
  const E = P.map((p) => naEkran(kadr, p))
  let Q = E.map(([x, y], i) => {
    const [a, b] = [E[Math.max(0, i - 2)], E[Math.min(E.length - 1, i + 2)]]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    return [x + (ods * (b[1] - a[1])) / l, y - (ods * (b[0] - a[0])) / l]
  })
  // po wewnętrznej stronie łuku odsunięta linia łamie się w róg: mocne wygładzenie tylko przy drugim końcu (tam jest ten łuk), reszta trzyma odstęp od kabla
  for (let w = 0; w < 90; w++)
    Q = Q.map((q, i) => {
      if (i === 0 || i === Q.length - 1) return q
      const f = 0.5 * k(i / Q.length, 0.52, 0.72)
      return [q[0] + f * ((Q[i - 1][0] + Q[i + 1][0]) / 2 - q[0]), q[1] + f * ((Q[i - 1][1] + Q[i + 1][1]) / 2 - q[1])]
    })
  const O = Q.map(([x, y], i) => {
    const [a, b] = [Q[Math.max(0, i - 2)], Q[Math.min(Q.length - 1, i + 2)]]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    return { x, y, nx: (b[1] - a[1]) / l, ny: -(b[0] - a[0]) / l }
  })
  const u = k(t, od, od + 0.6, OUT)
  const d = `M${O.map((q) => `${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join('L')}`
  const kr = (q: (typeof O)[0]) => `M${q.x - 22 * q.nx} ${q.y - 22 * q.ny}L${q.x + 22 * q.nx} ${q.y + 22 * q.ny}`
  const s = O[Math.floor(O.length / 2)]
  const z = k(t, od + 0.2, od + 0.46, SPR)
  return (
    <div style={{ opacity: 1 - k(t, doo - 0.14, doo) }}>
      <SVG>
        {[['#FFFFFF', 15], [TUSZ, 6]].map(([c, w]) => (
          <g key={c} fill="none" stroke={c as string} strokeWidth={w as number} strokeLinecap="round" strokeLinejoin="round">
            <path d={d} pathLength={1} strokeDasharray={`${u} 1.2`} opacity={u > 0.01 ? 1 : 0} />
            <path d={kr(O[0])} opacity={k(t, od, od + 0.08)} />
            <path d={kr(O[O.length - 1])} opacity={k(t, od + 0.3, od + 0.4)} />
          </g>
        ))}
      </SVG>
      <div style={{ position: 'absolute', left: s.x + dx, top: s.y + dy, transform: `translate(-50%,-50%) scale(${lerp(0.7, 1, z)})`, opacity: k(t, od + 0.2, od + 0.32), background: '#FFFFFF', color: TUSZ, borderRadius: 18, padding: '10px 30px 14px', fontSize: 64, fontWeight: 750, letterSpacing: '-0.022em', lineHeight: 1.1, whiteSpace: 'pre' }}>{tx}</div>
    </div>
  )
}
/** ramka wokół prostokąta w przestrzeni (rogi po kolei), rysuje się od od */
export const Obwod: React.FC<{ t: number; od: number; doo: number; kadr: Kadr; P: V3[]; kol?: string; ods?: number }> = ({ t, od, doo, kadr, P, kol = TUSZ, ods = 12 }) => {
  const E = P.map((p) => naEkran(kadr, p))
  const [sx, sy] = [E.reduce((a, q) => a + q[0], 0) / E.length, E.reduce((a, q) => a + q[1], 0) / E.length]
  const O = E.map(([x, y]) => [x + Math.sign(x - sx) * ods, y + Math.sign(y - sy) * ods])
  const u = k(t, od, od + 0.42, OUT)
  return (
    <SVG opacity={k(t, od, od + 0.06) * (1 - k(t, doo - 0.14, doo))}>
      <path d={`M${O.map((q) => q.map((v) => v.toFixed(1)).join(' ')).join('L')}Z`} pathLength={1} strokeDasharray={`${u} 1.2`} fill="none" stroke={kol} strokeWidth={8} strokeLinejoin="round" strokeLinecap="round" />
    </SVG>
  )
}
/** dwie diody gniazda sieciowego na płytce, w tej kolejności co z tyłu drukarki (żółta, zielona); z, zo = 0..1 */
export const DwieDiody: React.FC<{ t: number; od: number; doo: number; kadr: Kadr; p: V3; dx: number; dy: number; zie: number; zol: number }> = ({ t, od, doo, kadr, p, dx, dy, zie, zol }) => {
  const [x, y] = naEkran(kadr, p)
  const we = k(t, od, od + 0.28, SPR)
  const op = k(t, od, od + 0.1) * (1 - k(t, doo - 0.14, doo, IN))
  const dioda = (kol: string, m: number) => (
    <div style={{ position: 'relative', width: 104, height: 58, borderRadius: 14, background: '#2A2F2C', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, background: kol, opacity: m }} />
    </div>
  )
  return (
    <div style={{ opacity: op }}>
      <SVG>
        <line x1={x} y1={y} x2={x + dx * we} y2={y + dy * we} stroke="#FFFFFF" strokeWidth={11} strokeLinecap="round" />
        <line x1={x} y1={y} x2={x + dx * we} y2={y + dy * we} stroke={TUSZ} strokeWidth={5} strokeLinecap="round" />
        <circle cx={x} cy={y} r={9} fill="#FFFFFF" stroke={TUSZ} strokeWidth={5} />
      </SVG>
      <div style={{ position: 'absolute', left: x + dx, top: y + dy, transform: `translate(-50%,-50%) scale(${lerp(0.7, 1, we)})`, display: 'flex', gap: 20, padding: '22px 26px', background: '#FFFFFF', borderRadius: 24 }}>
        {dioda('#FFB01F', zol)}
        {dioda('#2CD15A', zie)}
      </div>
    </div>
  )
}

// ───────────────────────── plansze: kalendarz, opcje sieciowe, hasło ─────────────────────────

/** kartka kalendarza: miesiąc na górze, dzień wchodzi w chwili dz, rok dosuwa się w chwili rk; x = przesunięcie środka (px) */
export const Kalendarz: React.FC<{ t: number; od: number; dz: number; doo: number; x: number; y: number; mies: string; rok: string; rk: number; dzien: string }> = ({ t, od, dz, doo, x, y, mies, rok, rk, dzien }) => {
  const we = k(t, od, od + 0.4, SPR)
  const wy = k(t, doo - 0.34, doo, IN)
  const d = k(t, dz, dz + 0.3, SPR)
  return (
    <div style={{ position: 'absolute', left: x, top: y - 900 * (1 - we) - 1000 * wy, transform: 'translate(-50%,-50%)', width: 620, height: 640, borderRadius: 40, background: '#FFFFFF', overflow: 'hidden', boxShadow: '0 26px 60px rgba(19,32,43,.20)', color: TUSZ }}>
      <div style={{ height: 168, background: TUSZ, color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 68, fontWeight: 750, letterSpacing: '-0.01em', whiteSpace: 'pre' }}>
        {mies}
        <span style={{ display: 'inline-block', overflow: 'hidden', width: 214 * k(t, rk, rk + 0.3, OUT), opacity: k(t, rk + 0.04, rk + 0.24) }}>{` ${rok}`}</span>
      </div>
      <div style={{ height: 472, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 400, fontWeight: 800, lineHeight: 1, transform: `translateY(${(260 * (1 - d)).toFixed(1)}px)`, opacity: k(t, dz, dz + 0.08) }}>{dzien}</div>
    </div>
  )
}
/** karta z przełącznikami: wyl = chwile wyłączenia kolejnych wierszy (null = zostaje włączony), wl = kiedy znów się włączają */
export const Opcje: React.FC<{ t: number; od: number; doo: number; x: number; y: number; tyt: string; wyl: (number | null)[]; wl: number }> = ({ t, od, doo, x, y, tyt, wyl, wl }) => {
  const we = k(t, od, od + 0.42, SPR)
  const wy = k(t, doo - 0.3, doo, IN)
  return (
    <div style={{ position: 'absolute', left: x, top: y + 1000 * (1 - we) + 1000 * wy, transform: 'translate(-50%,-50%)', width: 600, height: 560, borderRadius: 40, background: '#FFFFFF', boxShadow: '0 26px 60px rgba(19,32,43,.20)', color: TUSZ, padding: '44px 52px', boxSizing: 'border-box' }}>
      <div style={{ fontSize: 62, fontWeight: 750, letterSpacing: '-0.02em', lineHeight: 1.1, marginBottom: 34 }}>{tyt}</div>
      {wyl.map((a, i) => {
        const m = a === null ? 1 : 1 - k(t, a, a + 0.2) * (1 - k(t, wl + i * 0.1, wl + i * 0.1 + 0.2))
        return (
          <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 122, borderTop: '4px solid #E3E8EB' }}>
            <div style={{ width: 250 - i * 34, height: 30, borderRadius: 15, background: '#C3CED5' }} />
            <div style={{ position: 'relative', width: 132, height: 72, borderRadius: 36, background: '#AEB9C1', overflow: 'hidden' }}>
              <div style={{ position: 'absolute', inset: 0, background: '#15994A', opacity: m }} />
              <div style={{ position: 'absolute', top: 8, left: 8 + 60 * m, width: 56, height: 56, borderRadius: 28, background: '#FFFFFF' }} />
            </div>
          </div>
        )
      })}
    </div>
  )
}
/** kłódka z polem hasła: kropki wchodzą od ha do otw, w chwili otw pałąk idzie w górę */
export const KlodkaHaslo: React.FC<{ t: number; od: number; ha: number; otw: number; doo: number; x: number; y: number; n?: number }> = ({ t, od, ha, otw, doo, x, y, n = 6 }) => {
  const we = k(t, od, od + 0.36, SPR)
  const wy = k(t, doo - 0.3, doo, IN)
  const o = k(t, otw, otw + 0.24, SPR)
  return (
    <SVG>
      <g transform={`translate(${x} ${(y + 1000 * (1 - we) + 1000 * wy).toFixed(1)}) scale(0.9)`}>
        {/* lewe ramię pałąka jest dłuższe: po otwarciu zostaje w korpusie */}
        <path d="M-118 60V-150A118 118 0 0 1 118 -150V-40" fill="none" stroke="#7F8B96" strokeWidth={52} transform={`translate(0 ${(-84 * o).toFixed(1)})`} />
        <rect x={-240} y={-70} width={480} height={330} rx={44} fill={TUSZ} />
        <rect x={-192} y={34} width={384} height={122} rx={22} fill="#FFFFFF" />
        {Array.from({ length: n }, (_, i) => {
          const a = lerp(ha, otw - 0.18, i / (n - 1))
          return <circle key={i} cx={-140 + (i * 280) / (n - 1)} cy={95} r={19 * k(t, a, a + 0.12, SPR)} fill={TUSZ} />
        })}
      </g>
    </SVG>
  )
}
