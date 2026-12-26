import React from 'react'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IO, OUT, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { CZERW, IOQ, SPR, bieg, lot, type Kl } from '../zt231/Film'
import { type DrukarkaFilm } from './film'
import { Obwod } from './kableNakladki'
import { ZIEL, ZOLTE, haslo, kl, miesz, nazwaNaStart, oknoSlowa, otworzKlape, scenaKoncowa, stan, trzymaj, utworzFilm, wBok, wcis, zalane, type Budowa, type Koniec, type Sprzet } from './Zestaw'

// Zimna głowica (ZD620d, ZD620t, ZD621d, ZD621t): komunikat HEAD UNDER TEMP / Head Under Temp, pierwsza dioda miga na żółto.
// Motyw: temperatura. Kolor całego tła przechodzi z ciepłego w chłodny błękit i z powrotem, a termometr z progiem 5 °C rośnie razem z nim.
// Komunikat drukarki zalewa kadr na żółto, dalej prowadzi temperatura: przeniesienie przez granicę stref, ogrzanie samo, nagłe ogrzanie i woda w środku.
// Na końcu termometr kłamie: tło jest ciepłe, a słupek spada, bo uszkodzony jest czujnik w głowicy (ZD620: komunikat THERMISTOR).
// Fakty (instrukcje ZD620 i ZD621): wyłącz, przenieś w cieplejsze miejsce, niech ogrzeje się sama; przy szybkiej zmianie temperatury skrapla się wilgoć.

/** kolor tła przy danej temperaturze (°C) */
const SKALA: [number, string][] = [[-4, '#17558C'], [0, '#2A74AC'], [3.5, '#7DB3D3'], [5.5, '#D3E0E2'], [9, '#F1E5CE'], [20, '#F5CF98'], [34, '#EE8A2E']]
const kolT = (st: number) => {
  if (st <= SKALA[0][0]) return SKALA[0][1]
  for (let i = 1; i < SKALA.length; i++) if (st <= SKALA[i][0]) return miesz(SKALA[i - 1][1], SKALA[i][1], (st - SKALA[i - 1][0]) / (SKALA[i][0] - SKALA[i - 1][0]))
  return SKALA[SKALA.length - 1][1]
}
/** kolor słupka: poniżej progu niebieski, powyżej pomarańczowy */
const slupek = (st: number) => miesz(miesz('#1668B0', '#3C9AD8', k(st, -4, 4.5, (x) => x)), miesz('#F29A3A', '#E4521B', k(st, 6, 32, (x) => x)), k(st, 4.6, 5.6, (x) => x))

const TX = 150 // oś termometru na ekranie
const yT = (st: number) => lerp(810, 286, (st + 10) / 40)
/**
 * Termometr przy lewym brzegu kadru. st = wskazanie, wj = wjazd zza brzegu 0..1, pl = tabliczka progu 0..1,
 * co = rozwinięcie do „co najmniej 5 °C” 0..1, uderz = chwila przejścia przez próg, sk = powiększenie, zly = czerwone przekreślenie 0..1
 */
const Termometr: React.FC<{ t: number; st: number; wj: number; pl?: number; co?: number; uderz?: number[]; sk?: number; zly?: number }> = ({ t, st, wj, pl = 1, co = 0, uderz = [], sk = 1, zly = 0 }) => {
  const y = yT(st)
  const y5 = yT(5)
  const kol = slupek(st)
  const ud = uderz.reduce((s, a) => s + Math.abs(drga(t, a, 2.2, 4.5)), 0)
  const ok = k(st, 4.9, 5.4, (x) => x)
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, transform: `translateX(${(-430 * (1 - wj)).toFixed(1)}px) scale(${sk.toFixed(4)})`, transformOrigin: `${TX}px 900px` }}>
      {/* tabliczka progu wysuwa się zza termometru */}
      {pl > 0.004 && (
        <div style={{ position: 'absolute', left: TX, top: y5 - 48, height: 96, display: 'flex', alignItems: 'center', clipPath: 'inset(-30px -60px -30px 0px)' }}>
          <div style={{ display: 'flex', alignItems: 'center', height: 96, paddingLeft: 66, paddingRight: 28, background: miesz('#FFFFFF', ZIEL, ok), color: miesz(TUSZ, '#FFFFFF', ok), borderRadius: 18, fontSize: 58, fontWeight: 700, letterSpacing: '-0.022em', whiteSpace: 'pre', transform: `translateX(${(-430 * (1 - pl)).toFixed(1)}px) scale(${(1 + 0.12 * ud).toFixed(4)})`, transformOrigin: '0 50%', opacity: clamp01(pl * 6) }}>
            <span style={{ display: 'inline-block', overflow: 'hidden', width: 322 * co, opacity: k(co, 0.86, 1), height: 80, lineHeight: '76px' }}>co najmniej </span>
            <span style={{ lineHeight: '76px', height: 80 }}>5 °C</span>
          </div>
        </div>
      )}
      <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible', filter: 'drop-shadow(0 10px 22px rgba(19,32,43,.22))' }}>
        <rect x={TX - 46} y={222} width={92} height={690} rx={46} fill="#FFFFFF" />
        <circle cx={TX} cy={904} r={80} fill="#FFFFFF" />
      </svg>
      <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
        <rect x={TX - 20} y={248} width={40} height={650} rx={20} fill="#DAE3E8" />
        <rect x={TX - 20} y={y} width={40} height={904 - y} rx={5} fill={kol} />
        <circle cx={TX} cy={904} r={56} fill={kol} />
        <path d={`M${TX - 30} 872A46 46 0 0 0 ${TX - 38} 916`} fill="none" stroke="#FFFFFF" strokeOpacity={0.55} strokeWidth={9} strokeLinecap="round" />
        {[-5, 0, 10, 15, 20, 25, 30].map((v) => (
          <path key={v} d={`M${TX - 40} ${yT(v)}h14`} stroke={TUSZ} strokeOpacity={0.55} strokeWidth={5} strokeLinecap="round" />
        ))}
        <path d={`M${TX - 40} ${y5}h80`} stroke={TUSZ} strokeWidth={9 * (1 + 0.5 * ud)} strokeLinecap="round" />
        {zly > 0 && (
          <>
            <path d={`M${TX - 92} 876L${TX + 92} 692`} pathLength={1} stroke="#FFFFFF" strokeWidth={42} strokeLinecap="round" strokeDasharray={`${zly} 2`} />
            <path d={`M${TX - 92} 876L${TX + 92} 692`} pathLength={1} stroke={CZERW} strokeWidth={26} strokeLinecap="round" strokeDasharray={`${zly} 2`} />
          </>
        )}
      </svg>
    </div>
  )
}

/** pięć sekund przytrzymania: kolejne liczby wypełniają się razem z ramką wokół przycisku */
const Sekundy: React.FC<{ t: number; od: number; doo: number; kon: number; y?: number; r?: number }> = ({ t, od, doo, kon, y = 204, r = 41 }) => (
  <div style={{ position: 'absolute', left: 960, top: y, transform: `translate(-50%,0) scale(${lerp(0.85, 1, k(t, od - 0.1, od + 0.16, SPR))})`, opacity: k(t, od - 0.1, od + 0.02) * (1 - k(t, kon - 0.14, kon)), display: 'flex', gap: r * 0.5, padding: `${r * 0.42}px ${r * 0.56}px`, background: '#FFFFFF', borderRadius: r * 2 }}>
    {[1, 2, 3, 4, 5].map((n) => {
      const a = lerp(od, doo, n / 5)
      const m = k(t, a - 0.09, a, OUT)
      return <div key={n} style={{ width: 2 * r, height: 2 * r, borderRadius: r, background: miesz('#E1E8EC', ZOLTE, m), color: miesz('#8B99A3', TUSZ, m), fontSize: r * 1.24, fontWeight: 800, lineHeight: `${2 * r - 2}px`, textAlign: 'center', transform: `scale(${(1 + 0.16 * Math.abs(drga(t, a, 2, 7))).toFixed(4)})` }}>{n}</div>
    })}
  </div>
)

/** okrągły znak: rysunek suszarki albo grzejnika, w chwili b przekreślony */
const Znak: React.FC<{ t: number; od: number; b: number; doo: number; x: number; y: number; r?: number; i: 'suszarka' | 'grzejnik' }> = ({ t, od, b, doo, x, y, r = 172, i }) => {
  const we = k(t, od, od + 0.3, SPR)
  const wy = k(t, doo - 0.2, doo, IO)
  const u = k(t, b, b + 0.3, OUT)
  const l = k(t, b + 0.14, b + 0.34, OUT)
  const q = (r - 12) * Math.SQRT1_2
  const fala = (px: number, py: number, kat: number, f: number) => <path key={`${px}${py}`} d="M0 0C10 -12 -10 -26 0 -40S10 -66 0 -78" transform={`translate(${px} ${py}) rotate(${kat})`} fill="none" stroke="#E8641F" strokeWidth={11} strokeLinecap="round" pathLength={1} strokeDasharray="0.62 0.38" strokeDashoffset={-(t * 0.9 + f)} />
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: clamp01(we * 3) * (1 - wy), filter: 'drop-shadow(0 12px 24px rgba(19,32,43,.2))' }}>
      <g transform={`translate(${x} ${y + 40 * (1 - we)}) scale(${lerp(0.7, 1, we) * (1 - 0.12 * wy)})`}>
        <circle r={r} fill="#FFFFFF" />
        {i === 'suszarka' ? (
          <g transform="translate(6 -4)">
            {/* dmucha w prawo: wlot z lewej, dysza z prawej, rączka w dół */}
            <path d="M-52 -58H28L52 -40V8L28 26H-52A42 42 0 0 1 -52 -58Z" fill={TUSZ} />
            <path d="M-46 22L-28 98Q-26 106 -18 106H2Q11 106 9 97L-4 22Z" fill={TUSZ} />
            <circle cx={-52} cy={-16} r={20} fill="none" stroke="#FFFFFF" strokeWidth={7} />
            <path d="M14 -48V16" stroke="#FFFFFF" strokeWidth={6} />
            <path d="M-20 52h12" stroke="#FFFFFF" strokeWidth={8} strokeLinecap="round" />
            {[-38, -16, 6].map((py, j) => fala(66, py, 90, j * 0.27))}
          </g>
        ) : (
          <g transform="translate(0 22)">
            {[-80, -48, -16, 16, 48, 80].map((px) => (
              <rect key={px} x={px - 12.5} y={-26} width={25} height={100} rx={11} fill={TUSZ} />
            ))}
            <path d="M-88 -8H88M-88 56H88" stroke={TUSZ} strokeWidth={13} strokeLinecap="round" />
            <path d="M-72 74V90M72 74V90" stroke={TUSZ} strokeWidth={13} strokeLinecap="round" />
            {[-52, 0, 52].map((px, j) => fala(px, -44, 0, j * 0.31))}
          </g>
        )}
        <circle r={r - 12} fill="none" stroke={CZERW} strokeWidth={22} pathLength={1} strokeDasharray={`${u} 1.2`} transform="rotate(-90)" opacity={u > 0 ? 1 : 0} />
        <line x1={-q} y1={-q} x2={-q + 2 * q * l} y2={-q + 2 * q * l} stroke={CZERW} strokeWidth={l > 0 ? 22 : 0} />
      </g>
    </svg>
  )
}

/** krople wody na częściach w środku: rosną w chwili a, potem lekko spływają; punkty w świecie */
type Kropla = { p: V3; a: number; r: number }
const Krople: React.FC<{ t: number; kadr: Kadr; K: Kropla[]; doo: number }> = ({ t, kadr, K, doo }) => (
  <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
    {K.map(({ p, a, r }, i) => {
      const [x, y] = naEkran(kadr, p)
      const s = r * k(t, a, a + 0.42, SPR) * (1 - k(t, doo - 0.18, doo, IO))
      if (s < 0.5) return null
      const dy = 26 * k(t, a + 0.45, a + 1.7, (q) => q * q)
      return (
        <g key={i} transform={`translate(${x.toFixed(1)} ${(y + dy).toFixed(1)}) scale(${(s / 30).toFixed(4)})`}>
          <path d="M0 -44C10 -24 28 -8 28 10A28 28 0 0 1 -28 10C-28 -8 -10 -24 0 -44Z" fill="#2B93D9" stroke="#FFFFFF" strokeWidth={7} strokeLinejoin="round" />
          <path d="M-14 8A15 15 0 0 0 -2 24" fill="none" stroke="#FFFFFF" strokeOpacity={0.9} strokeWidth={6} strokeLinecap="round" />
        </g>
      )
    })}
  </svg>
)

/** granica strefy na podłodze (x = XB) i na ścianie w głębi: wycinek kadru na prawo od niej */
const strefa = (c: Kadr, XB: number): string | null => {
  const SC = -70
  const [ax, ay] = naEkran(c, [XB, 0, 12])
  const [bx, by] = naEkran(c, [XB, 0, SC])
  const [gx, gy] = naEkran(c, [XB, 60, SC])
  const dol = ax + ((ax - bx) * (1080 - ay)) / (ay - by || 1)
  const gora = gx + ((gx - bx) * (0 - gy)) / (gy - by || 1)
  if (Math.min(dol, bx, gora) >= 1925) return 'M0 0Z'
  if (Math.max(dol, bx, gora) <= -5) return null
  return `M${gora.toFixed(1)} 0L${bx.toFixed(1)} ${by.toFixed(1)}L${dol.toFixed(1)} 1080H${Math.max(1920, dol + 1).toFixed(1)}V0Z`
}

const krople = (H: Sprzet, a: number): Kropla[] => {
  const g = H.GLOW
  const w = H.WALEK
  const P: [V3, number][] = H.t
    ? [[[-3.4, g[1] - 0.6, g[2] + 0.2], 30], [[6.9, 7.2, w[2] - 2.4], 32], [[0.4, g[1] - 0.5, g[2] + 0.2], 36], [[-6.6, 7.2, w[2] - 0.6], 30], [[4.3, g[1] - 0.7, g[2] + 0.2], 27], [[1.2, w[1] + 0.1, w[2] - 1.5], 36], [[-3.2, g[1] - 7.5, g[2] - 3], 27], [[4.6, g[1] - 7.8, g[2] - 3], 32]]
    : [[[-3.4, g[1] - 0.4, g[2]], 30], [[6.7, w[1] - 0.2, w[2] - 2], 32], [[0.4, g[1] - 0.2, g[2]], 36], [[-6.4, w[1] - 0.2, w[2] - 0.4], 30], [[4.3, g[1] - 0.4, g[2]], 27], [[1.2, w[1] + 0.1, w[2] - 1.2], 36], [[-4.8, g[1] - 5.5, g[2] - 1.5], 30], [[1.4, g[1] - 7.6, g[2] - 1.8], 25], [[5.4, g[1] - 6, g[2] - 1.5], 32]]
  return P.map(([p, r], i) => ({ p, r, a: a + i * 0.12 }))
}

const zimna = (B: Budowa): Koniec => {
  const { T, H } = B
  const { K } = H
  const [s2, s3, s4, s5, s6, s7, s8, s9] = [2, 3, 4, 5, 6, 7, 8, 9].map((n) => B.S(n))

  // ═════ temperatura w całym filmie: jeden przebieg dla termometru i dla tła ═════
  const mig = T(1, 'miga')
  const STOP = mig - 0.42 // słupek mija próg: druk staje
  const ZAL = T(1, 'żółto') - 0.1
  const LAD = T(5, 'zostaw') // drukarka stoi w cieplejszym miejscu
  const sam = T(5, 'sama')
  const nag = T(6, 'nagłym')
  const czu = T(8, 'czujnik')
  const st = (t: number) => {
    if (t < s5) return t < STOP ? lerp(15, 5, k(t, 0.35, STOP, (x) => x ** 1.35)) : lerp(5, -1.5, k(t, STOP, STOP + 0.8, (x) => 1 - (1 - x) ** 2)) + 0.25 * Math.sin(t * 2.1) * k(t, STOP + 0.8, STOP + 1.2)
    if (t < nag) return lerp(lerp(-1.5 + 0.25 * Math.sin(Math.min(t, LAD) * 2.1), 5, k(t, LAD + 0.1, sam + 0.05, (x) => x)), 13, k(t, sam + 0.05, sam + 1.1, OUT))
    if (t < s8) return lerp(lerp(13, 33, k(t, nag - 0.02, nag + 0.75, IOQ)), 20, k(t, s7 - 0.12, s7 + 0.5, IO))
    return lerp(20, -1, k(t, czu - 0.05, czu + 0.75, IOQ)) + 0.8 * drga(t, czu + 0.75, 3, 3)
  }
  const ZIMNO = kolT(-1.5)

  // ═════ 1. Ciepło ucieka z kadru, słupek mija 5 °C i druk staje; pierwsza dioda miga i zalewa kadr na żółto, na ekranie komunikat ═════
  const hea = T(1, 'head')
  /** ZD621t: listwa diod leży wysoko, więc panel schodzi niżej, żeby podpis jej nie dotykał */
  const NIZ = H.t && !H.z620 ? 0.05 : 0
  const nz = nazwaNaStart(B, STOP - 0.05)
  const k1: Kl[] = [
    ...nz.kad,
    kl(nz.N + 0.6, K.wylot, { az: -26, el: 22, dm: 0.98 }),
    kl(STOP + 0.02, K.wylot, { az: -24, el: 24, dm: 0.92 }),
    { ...kl(mig + 0.08, K.panel, { dm: 0.86 }), dy: NIZ },
    { ...kl(ZAL + 0.45, K.panel, { az: -4, dm: 0.92 }), dy: NIZ },
    { ...kl(T(1, 'komunikat') - 0.05, K.panel, { az: -8, dm: 1.0 }), dy: NIZ },
    kl(hea - 0.16, K.ekran, { dm: 1.04 }),
    kl(s2 + 0.3, K.ekran, { dm: 0.92 }),
  ]
  const p1 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = wBok(lot(t, k1), 0.05 * k(t, nz.N + 0.2, nz.N + 0.6, IO) * (1 - k(t, STOP, mig, IO)))
    const p = bieg(t, 0.02, STOP, 4.9)
    d.barwiaca({ posuw: p })
    d.etykiety({ posuw: p, wystaje: 0.6 + p, druk: 'druk' })
    stan(d, H, 'zimna', t, { z: 'gotowa', x: k(t, mig - 0.12, mig - 0.02), faza: mig })
    nz.rys(d, c, t)
    return c
  }
  B.ujecie({ od: 0, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: zalane(kolT(st(t)), c) } } })
  B.ujecie({ od: ZAL, krag: { p: H.LED, dl: 0.4 }, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: zalane(ZOLTE, c) } } })
  B.napis('dioda miga na żółto', ZAL + 0.06, T(1, 'komunikat') - 0.04)
  B.dz('druk', 0, 0.45, { dl: STOP })
  B.dz('powietrze', nz.N, 0.5)
  B.dz('uderzenie', STOP, 0.7)
  B.dz('lampka', mig, 0.8)
  B.dz('uderzenie', ZAL + 0.12, 1)
  B.dz('szum', hea - 0.42, 0.35)

  // ═════ 2. ZA ZIMNO na chłodnym tle; klapa w górę, głowica z niebieskim odcieniem; co najmniej 5 °C ═════
  const pot = T(2, 'drukarka')
  const cona = T(2, 'co')
  const pie = T(2, 'pięciu')
  const k2: Kl[] = [
    kl(s2 - 0.1, K.przod, { az: -11, el: 9, dm: 1.45, cel: [0, H.YG * 0.68, 0] }),
    kl(pot - 0.3, K.przod, { az: -9, el: 9, dm: 1.4, cel: [0, H.YG * 0.68, 0] }),
    kl(pot + 0.35, K.otwarta, { dm: 1.0 }),
    kl(cona, K.glowica, { az: H.t ? -10 : -12, dm: 1.12 }),
    kl(s3 + 0.3, K.glowica, { az: -4, dm: 1.0 }),
  ]
  const ZW = s2 + 0.2
  const s2w = haslo({ tx: 'ZA ZIMNO', ref: lot((ZW + pot) / 2, k2, { dryf: 0 }), szer: 0.66 })
  B.ujecie({
    od: s2 - 0.06,
    krag: { p: H.EKR.sr, dl: 0.36 },
    poza: (d, t) => {
      const c = wBok(lot(t, k2), 0.05 * k(t, pot - 0.2, cona, IO))
      d.barwiaca({})
      d.etykiety({ posuw: 0, wystaje: 0.6, druk: 'puste' })
      stan(d, H, 'zimna', t, { faza: mig })
      otworzKlape(d, t, pot - 0.22, pot + 0.5)
      d.zar(0.62 * k(t, pot + 0.1, cona), '#1E8FEA')
      s2w(d, c, oknoSlowa(t, ZW, pot - 0.16), '#FFFFFF', { dy: -0.9 * (1 - k(t, ZW, ZW + 0.24, OUT)) })
      return { kadr: c, ust: zalane(ZIMNO, c) }
    },
  })
  const PG: V3 = H.t ? [5.72, H.GLOW[1] - 0.15, H.GLOW[2]] : [1.6, H.GLOW[1], H.GLOW[2]]
  B.podpis('głowica', PG, cona - 0.1, s3 - 0.1, H.t ? 170 : 340, H.t ? 262 : 200)
  B.dz('uderzenie', ZW + 0.04, 1)
  B.dz('klik', pot - 0.24, 0.6)
  B.dz('pokrywa', pot, 0.7)
  B.dz('dotyk', cona, 0.6)
  B.dz('klik', pie, 0.8)

  // ═════ termometr przy lewym brzegu: sceny z temperaturą; przy ekranie i przycisku chowa się ═════
  const MOC = T(7, 'zielono') - 0.1
  const bla = H.z620 ? T(8, 'thermistor') - 0.08 : T(8, 'wraca') - 0.06
  const zgl = T(9, 'zgłoś')
  const widac: [number, number][] = [[nz.N + 0.2, ZAL], [s2 + 0.9, s3 - 0.05], [s5 + 0.02, MOC - 0.24], [s8 + 0.1, zgl + 0.05]]
  widac.forEach(([a, b], i) =>
    B.N.push({
      od: a,
      doo: b + 0.1,
      el: (t) => (
        <Termometr
          t={t}
          st={st(t)}
          wj={k(t, a, a + 0.42, OUT) * (1 - k(t, b - 0.22, b + 0.08, IO))}
          pl={k(t, a + 0.36, a + 0.74, OUT) * (i === 2 ? 1 - k(t, s6 - 0.1, s6 + 0.2, IO) * (1 - k(t, s7 + 0.3, s7 + 0.7, OUT)) : 1)}
          co={i === 1 ? k(t, cona - 0.12, cona + 0.35, IOQ) : 0}
          uderz={[STOP, pie, sam + 0.05, T(8, 'ciepło')]}
          sk={i === 1 ? 1 + 0.1 * k(t, cona - 0.4, cona, IO) : 1}
          zly={k(t, czu + 0.5, czu + 0.75, OUT)}
        />
      ),
    })
  )

  // ═════ 3. Drukarka bez ekranu: rząd diod, miga tylko pierwsza ═════
  const mi3 = T(3, 'miga')
  const DIO: V3 = [K.diody.cel[0], K.diody.cel[1], K.diody.cel[2] - (H.z620 ? 1.85 : 1.5)]
  const k3: Kl[] = [
    kl(s3 - 0.1, K.diody, { az: H.z620 ? 1 : 6, dm: H.z620 ? 1.12 : 1.06, cel: DIO }),
    kl(T(3, 'pierwsza'), K.diody, { az: -1, dm: H.z620 ? 1.08 : 0.98, cel: DIO }),
    kl(s4 + 0.3, K.diody, { az: -3, dm: H.z620 ? 1.05 : 0.9, cel: DIO }),
  ]
  B.ujecie({
    od: s3 - 0.04,
    krag: { p: H.GLOW, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k3)
      d.barwiaca({})
      d.etykiety({ posuw: 0, wystaje: 0.6, druk: 'puste' })
      stan(d, H, 'zimna', t, { faza: mi3 - 0.02 })
      return { kadr: c, ust: zalane(ZIMNO, c) }
    },
  })
  B.napis('drukarka bez ekranu', T(3, 'nie') - 0.04, mi3 - 0.12)
  B.napis('miga tylko pierwsza dioda', mi3 - 0.02, s4 - 0.08)
  B.podpis('pierwsza', H.LEDY.status, T(3, 'pierwsza') - 0.06, s4 - 0.04, H.z620 ? 70 : 20, -250)
  B.dz('szum', s3, 0.35)
  for (const a of [mi3 - 0.02, mi3 + 0.98]) B.dz('lampka', a, 0.7)

  // ═════ 4. Wyłączenie: przycisk zasilania przez pięć sekund, dioda i ekran gasną ═════
  const prz = T(4, 'przytrzymaj')
  const OFF = T(4, 'sekund') + 0.3
  // ═════ 5. Przeniesienie: drukarka unosi się i jedzie z zimnej strefy do ciepłej; tam ogrzewa się sama ═════
  const JED: [number, number] = [T(5, 'przenieś') + 0.12, LAD - 0.2]
  const jazda = (t: number) => k(t, JED[0], JED[1], (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2))
  const v = (t: number) => (jazda(t + 0.04) - jazda(t - 0.04)) / 0.08
  const gore = (t: number) => k(t, JED[0] - 0.22, JED[0] + 0.2, IO) * (1 - k(t, JED[1] - 0.12, LAD - 0.02, IO))
  /** granice stref względem drukarki (cm): drukarka stoi w środku układu, podłoga przesuwa się pod nią */
  const XB = (t: number) => lerp(62, -150, jazda(t))
  const k4: Kl[] = [
    { ...kl(s4, K.panel, { dm: 1.04 }), dy: 0.1 + NIZ },
    { ...kl(prz + 0.1, K.panel, { dm: 0.98 }), dy: 0.115 + NIZ },
    { ...kl(OFF, K.panel, { az: -4, dm: 0.92 }), dy: 0.115 + NIZ },
    { ...kl(JED[0] + 0.1, K.przod, { az: -14, el: 13, dm: 1.5 }), dy: 0.05 },
    { ...kl(JED[1], K.przod, { az: -20, el: 12, dm: 1.5 }), dy: 0.08 },
    { ...kl(sam, K.przod, { az: -14, el: 13, dm: 1.22 }), dy: 0.05 },
    { ...kl(s6 + 0.35, K.przod, { az: -6, el: 13, dm: 1.26 }), dy: 0.05 },
    { ...kl(nag - 0.15, K.przod, { az: 0, el: 13, dm: 1.22 }), dy: 0.05 },
    { ...kl(nag + 0.85, K.otwarta, { az: -30, dm: 1.06 }), dy: 0.1 },
    { ...kl(s7 + 0.3, K.otwarta, { az: -22, dm: 1.0 }), dy: 0.115 },
  ]
  const kam4 = (t: number): Kadr => wBok(lot(t, k4), 0.045 * k(t, OFF, JED[0], IO) + 0.02 * k(t, s6, s6 + 0.4, IO) + 0.11 * v(t) * (JED[1] - JED[0]) * 0.5)
  const p4 = (d: DrukarkaFilm, t: number) => {
    d.barwiaca({})
    d.etykiety({ posuw: 0, wystaje: 0.5, druk: 'puste' })
    d.wcisnij('moc', trzymaj(t, prz, OFF + 0.04))
    stan(d, H, 'zimna', t, { faza: mig, moc: 1 - k(t, OFF - 0.02, OFF + 0.14) })
    d.g.position.y = 4.6 * gore(t)
    d.g.rotation.z = -0.045 * (v(t + 0.05) - v(t - 0.05)) * 0.35
    if (t > nag - 0.3) otworzKlape(d, t, nag - 0.02, nag + 0.75)
    return kam4(t)
  }
  const cieplo = (t: number) => kolT(t < nag - 0.02 ? lerp(8, 13, k(t, LAD, sam + 1.1, IO)) : st(t))
  B.ujecie({ od: s4, krag: { p: H.LED, dl: 0.36 }, poza: (d, t) => { const c = p4(d, t); return { kadr: c, ust: zalane(ZIMNO, c) } } })
  B.ujecie({ od: JED[0] - 0.3, sc: (t) => strefa(kam4(t), XB(t)), poza: (d, t) => { const c = p4(d, t); return { kadr: c, ust: zalane(kolT(3), c) } } })
  B.ujecie({ od: JED[0] - 0.3, sc: (t) => strefa(kam4(t), XB(t) + 30), poza: (d, t) => { const c = p4(d, t); return { kadr: c, ust: zalane(cieplo(t), c) } } })
  B.napis('wyłącz drukarkę', T(4, 'wyłącz') - 0.05, prz - 0.14)
  B.napis('przytrzymaj 5 sekund', prz - 0.02, OFF + 0.24)
  B.R.push({ i: 'moc', od: prz, doo: OFF })
  B.N.push({ od: prz - 0.1, doo: OFF + 0.36, el: (t) => <Sekundy t={t} od={prz} doo={OFF} kon={OFF + 0.36} /> })
  B.dz('szum', s4 + 0.05, 0.4)
  B.dz('klik', prz, 0.8)
  for (let i = 1; i < 5; i++) B.dz('dotyk', lerp(prz, OFF, i / 5), 0.5)
  B.dz('przelacznik', OFF, 0.8)
  B.napis('cieplejsze miejsce', T(5, 'cieplejsze') - 0.08, LAD + 0.3)
  B.napis('ogrzeje się sama', T(5, 'niech') - 0.04, s6 - 0.02)
  B.dz('szum', JED[0], 0.4)
  B.dz('wysun', (JED[0] + JED[1]) / 2 - 0.1, 0.8)
  B.dz('uderzenie', LAD - 0.02, 0.9)
  B.dz('klik', sam + 0.05, 0.9)

  // ═════ 6. Bez suszarki i grzejnika: przy nagłym ogrzaniu w środku skrapla się woda ═════
  const sus = T(6, 'suszarki')
  const grz = T(6, 'grzejnika')
  B.napis('bez suszarki i grzejnika', T(6, 'nie') - 0.04, nag - 0.2)
  B.N.push({ od: sus - 0.3, doo: nag + 0.12, el: (t) => <Znak t={t} od={sus - 0.28} b={sus + 0.12} doo={nag + 0.1} x={488} y={620} i="suszarka" /> })
  B.N.push({ od: grz - 0.3, doo: nag + 0.12, el: (t) => <Znak t={t} od={grz - 0.26} b={grz + 0.12} doo={nag + 0.1} x={1672} y={620} i="grzejnik" /> })
  const skr = T(6, 'w')
  const KR = krople(H, skr - 0.02)
  B.napis('w środku skrapla się woda', skr - 0.04, s7 - 0.08)
  B.N.push({ od: skr - 0.1, doo: s7 + 0.02, el: (t, c) => <Krople t={t} kadr={c} K={KR} doo={s7} /> })
  B.dz('dotyk', sus - 0.2, 0.5)
  B.dz('uderzenie', sus + 0.16, 0.6)
  B.dz('dotyk', grz - 0.18, 0.5)
  B.dz('uderzenie', grz + 0.16, 0.6)
  B.dz('prad', nag + 0.4, 0.5)
  B.dz('pokrywa', nag + 0.15, 0.6)
  KR.forEach(({ a }, i) => i % 2 || B.dz('dotyk', a + 0.1, 0.45))

  // ═════ 7. Ciepła drukarka, krótkie naciśnięcie, zielona dioda i GOTOWE na „świeci na zielono” ═════
  const cie = T(7, 'ciepłą')
  const wla = T(7, 'włącz')
  const NAC = T(7, 'naciśnięciem') + 0.06
  const ZG = MOC - 0.42 // drukarka gotowa: dioda zielona, ekran świeci
  const k7: Kl[] = [
    kl(s7 - 0.1, K.przod, { az: 16, el: 16, dm: 1.12 }),
    kl(cie + 0.35, K.przod, { az: 6, el: 18, dm: 1.02 }),
    { ...kl(wla + 0.12, K.panel, { dm: 1.0 }), dy: NIZ },
    { ...kl(MOC - 0.34, K.panel, { az: -4, dm: 0.92 }), dy: NIZ },
    kl(MOC + 0.16, K.przod, { el: 8, dm: 1.45, cel: [0, H.YG * 0.7, 0] }),
    kl(s8 + 0.2, K.przod, { az: -8, el: 8, dm: 1.4, cel: [0, H.YG * 0.7, 0] }),
  ]
  const s7w = haslo({ tx: 'GOTOWE', ref: lot((MOC + s8) / 2 + 0.1, k7, { dryf: 0 }), szer: 0.74 })
  const p7 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = wBok(lot(t, k7), 0.045 * (1 - k(t, NAC, MOC + 0.1, IO)))
    const p = Math.min(10.7, bieg(t, MOC + 0.1, s8 + 0.3, 8))
    d.barwiaca({ posuw: p })
    d.etykiety({ posuw: p, wystaje: 0.5 + p, druk: 'druk' })
    d.wcisnij('moc', wcis(t, NAC))
    stan(d, H, 'gotowa', t, { moc: k(t, ZG - 0.1, ZG + 0.02) })
    s7w(d, c, oknoSlowa(t, MOC - 0.02, s8 + 0.02), '#FFFFFF', { dy: -0.9 * (1 - k(t, MOC - 0.02, MOC + 0.2, OUT)) })
    return c
  }
  B.ujecie({ od: s7, krag: { p: H.WALEK, dl: 0.4 }, poza: (d, t) => { const c = p7(d, t); return { kadr: c, ust: zalane(kolT(20), c) } } })
  B.ujecie({ od: MOC - 0.36, krag: { p: H.LED, dl: 0.4 }, poza: (d, t) => { const c = p7(d, t); return { kadr: c, ust: zalane(ZIEL, c) } } })
  B.napis('włącz dopiero ciepłą', cie - 0.06, wla - 0.02)
  B.napis('krótkie naciśnięcie', T(7, 'krótkim') - 0.08, MOC - 0.4)
  B.R.push({ i: 'moc', od: NAC - 0.3, doo: NAC + 0.3 })
  B.dz('szum', s7 + 0.05, 0.4)
  B.dz('klik', NAC, 0.9)
  B.dz('lampka', ZG, 0.9)
  B.dz('uderzenie', MOC, 1)
  B.dz('druk', MOC + 0.1, 0.4, { dl: s8 - MOC })

  // ═════ 8. Ciepła, a na ekranie znowu komunikat; termometr kłamie: w kadrze ciepło, a słupek spada. Winny czujnik w głowicy ═════
  const glo8 = T(8, 'głowicy')
  const OTW = czu - 0.42
  const k8: Kl[] = [
    kl(s8, K.przod, { az: -4, el: 9, dm: 1.36, cel: [0, H.YG * 0.66, 0] }),
    kl(s8 + 0.5, K.przod, { az: -8, el: 14, dm: 1.14, cel: [0, H.YG * 0.6, 0] }),
    { ...kl(bla - 0.16, K.ekran, { dm: H.z620 ? 1.42 : 1.56 }), dy: H.z620 ? 0.07 : 0.125 },
    { ...kl(OTW + 0.5, K.ekran, { dm: H.z620 ? 1.3 : 1.46 }), dy: H.z620 ? 0.07 : 0.125 },
  ]
  const k8b: Kl[] = [
    kl(OTW - 0.1, K.otwarta, { az: -30, dm: 1.12 }),
    kl(czu + 0.3, K.otwarta, { az: -26, dm: 1.04 }),
    kl(glo8 + 0.3, K.glowica, { dm: 1.14 }),
    kl(T(9, 'głowicę'), K.glowica, { az: H.t ? -6 : -8, dm: 1.04 }),
    kl(zgl + 0.3, K.glowica, { az: 2, dm: 0.96 }),
  ]
  const p8 = (d: DrukarkaFilm, t: number, K8 = k8): Kadr => {
    const c = wBok(lot(t, K8), 0.055 + 0.03 * k(t, s8 + 0.5, bla - 0.16, IO) * (K8 === k8 ? 1 : 0) + 0.03 * k(t, s9, s9 + 0.8, IO))
    d.barwiaca({})
    d.etykiety({ posuw: 0, wystaje: 11.2, druk: 'druk' })
    stan(d, H, H.z620 ? 'termistor' : 'zimna', t, { z: 'gotowa', x: k(t, bla - 0.08, bla + 0.02), faza: bla })
    if (K8 !== k8) otworzKlape(d, t, OTW + 0.06, OTW + 0.76)
    d.zar(0.62 * k(t, czu + 0.3, glo8 + 0.2), '#1E8FEA')
    return c
  }
  B.ujecie({ od: s8, krag: { p: H.LED, dl: 0.36 }, poza: (d, t) => { const c = p8(d, t); return { kadr: c, ust: zalane(kolT(20), c) } } })
  B.ujecie({ od: bla + 0.06, krag: { p: H.LED, dl: 0.4 }, poza: (d, t) => { const c = p8(d, t); return { kadr: c, ust: zalane(ZOLTE, c) } } })
  B.ujecie({ od: OTW, krag: { p: H.EKR.sr, dl: 0.5 }, poza: (d, t) => { const c = p8(d, t, k8b); return { kadr: c, ust: zalane(kolT(20), c) } } })
  B.napis('drukarka jest ciepła', T(8, 'jest') - 0.02, bla - 0.24)
  if (!H.z620) B.napis('komunikat wraca', bla + 0.02, OTW - 0.02)
  B.napis('czujnik temperatury w głowicy', czu - 0.06, s9 - 0.02)
  B.podpis('głowica', PG, glo8 - 0.05, zgl - 0.12, H.t ? 230 : 330, H.t ? 230 : 190)
  B.dz('szum', s8 + 0.05, 0.4)
  B.dz('dotyk', T(8, 'ciepło'), 0.5)
  B.dz('lampka', bla, 0.9)
  B.dz('uderzenie', bla + 0.18, 0.7)
  B.dz('klik', OTW + 0.04, 0.6)
  B.dz('pokrywa', OTW + 0.26, 0.7)
  B.dz('licznik', czu + 0.2, 0.6)
  B.dz('uderzenie', czu + 0.55, 0.6)

  // ═════ 9. Głowica do wymiany; plansza serwisu ═════
  B.napis('głowica do wymiany', T(9, 'głowicę') - 0.05, zgl - 0.14)
  const wym = T(9, 'głowicę')
  const [GX, GH] = [H.t ? 5.9 : 5.6, H.t ? 0.95 : 1.0]
  const RAMA: V3[] = [[-GX, H.GLOW[1] + GH, H.GLOW[2]], [GX, H.GLOW[1] + GH, H.GLOW[2]], [GX, H.GLOW[1] - GH, H.GLOW[2]], [-GX, H.GLOW[1] - GH, H.GLOW[2]]]
  B.N.push({ od: wym - 0.05, doo: zgl + 0.02, el: (t, c) => <Obwod t={t} od={wym - 0.05} doo={zgl + 0.02} kadr={c} P={RAMA} kol={CZERW} ods={10} /> })
  B.dz('uderzenie', wym, 0.6)
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: H.GLOW })
  return q
}

export const Zd620dZimnaGlowica = utworzFilm('ZD620d', zimna)
export const Zd620tZimnaGlowica = utworzFilm('ZD620t', zimna)
export const Zd621dZimnaGlowica = utworzFilm('ZD621d', zimna)
export const Zd621tZimnaGlowica = utworzFilm('ZD621t', zimna)
