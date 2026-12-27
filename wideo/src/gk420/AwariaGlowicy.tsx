import React from 'react'
import { type Kadr, type V3 } from '../hc100/silnik'
import { IO, OUT, TLO, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { CZERW, SPR, lot, type Kl } from '../zt231/Film'
import { SZER, type DrukarkaFilm } from './film'
import { Blysk } from './kableNakladki'
import type { P2 } from './odm'
import { WN } from './wnetrze'
import { RW as RW_GC } from './wnetrze-gc'
import { RW as RW_GK } from './wnetrze-gk'
import { zarWylotu } from './zarGlowicy'
import { Wzor, ZIEL, ZOLTE, Zakaz, ciag, haslo, kl, led, nazwaNaStart, miesz, oknoSlowa, otworzKlape, scenaKoncowa, swiatlo, utworzFilm, zalane, zamknijKlape, type Budowa, type Koniec, type St } from './Zestaw'

// Awaria głowicy: dioda miga czerwony, czerwony, zielony (GK420d, GK420t, GC420d, GC420t).
// Motyw: rytm r, r, g. Bije w diodzie, w kropkach u góry i kręgami koloru w tle; prowadzi film na tył drukarki i gaśnie razem z włącznikiem,
// stygnięcie i oględziny są bez rytmu, a w scenie 9 wraca dokładnie ten sam wzór: to znak, że potrzebny jest serwis.
// Fakty (instrukcje GK420/GC420): czerwony, czerwony, zielony = krytyczna awaria głowicy albo silnika, naprawia serwis; włącznik jest z tyłu;
// głowica może być gorąca i poparzyć; etykieta potrafi owinąć się wokół wałka.

const RYTM: Exclude<St, null>[] = ['r', 'r', 'g']
const BARWA = { r: CZERW, g: ZIEL, y: ZOLTE } as Record<string, string>
const rytm = (d: DrukarkaFilm, t: number, faza: number, moc = 1) => {
  const [c, m] = ciag(t, faza, RYTM)
  led(d, c, m * moc)
}

/** kropki rytmu u góry; w chwili off prąd znika i wszystkie trzy gasną na szaro */
const Rytm: React.FC<{ t: number; od: number; doo: number; faza: number; off: number; y?: number; r?: number }> = ({ t, od, doo, faza, off, y = 60, r = 40 }) => {
  const we = k(t, od, od + 0.24, SPR)
  const g = k(t, off, off + 0.12)
  const [, moc] = ciag(Math.min(t, off), faza, RYTM)
  const f = (((Math.min(t, off) - faza) % 2) + 2) % 2
  return (
    <div style={{ position: 'absolute', left: 960, top: y, transform: `translate(-50%,0) scale(${lerp(0.8, 1, we)})`, opacity: clamp01(we * 2) * (1 - k(t, doo - 0.2, doo)), display: 'flex', gap: r * 0.72, padding: `${r * 0.62}px ${r * 0.9}px`, background: '#FFFFFF', borderRadius: r * 2, boxShadow: '0 10px 34px rgba(19,32,43,.16)' }}>
      {RYTM.map((s, i) => {
        const m = (Math.floor(f / 0.5) === i ? moc : 0) * (1 - g)
        return <div key={i} style={{ width: 2 * r, height: 2 * r, borderRadius: r, background: miesz(miesz(miesz(BARWA[s], '#FFFFFF', 0.72), BARWA[s], m), '#C3CED5', g), boxShadow: `0 0 ${(38 * m).toFixed(1)}px ${BARWA[s]}` }} />
      })}
    </div>
  )
}

/** zegar bez liczb: wskazówka obiega tarczę od a do b, za nią zamalowuje się pierścień */
const Tarcza: React.FC<{ t: number; od: number; a: number; b: number; doo: number; x: number; y: number; r?: number }> = ({ t, od, a, b, doo, x, y, r = 150 }) => {
  const we = k(t, od, od + 0.34, SPR)
  const wy = k(t, doo - 0.24, doo, IO)
  const u = k(t, a, b, IO)
  const kol = miesz('#E8641F', '#2F7FB8', u)
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: clamp01(we * 3) * (1 - wy), filter: 'drop-shadow(0 12px 24px rgba(19,32,43,.2))' }}>
      <g transform={`translate(${x} ${y}) scale(${lerp(0.7, 1, we) * (1 - 0.1 * wy)})`}>
        <circle r={r} fill="#FFFFFF" />
        <circle r={r - 20} fill="none" stroke="#E1E8EC" strokeWidth={18} />
        <circle r={r - 20} fill="none" stroke={kol} strokeWidth={18} pathLength={1} strokeDasharray={`${u} 1.2`} transform="rotate(-90)" opacity={u > 0 ? 1 : 0} />
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d={`M0 ${-(r - 40)}V${-(r - (i % 3 ? 50 : 60))}`} transform={`rotate(${i * 30})`} stroke={TUSZ} strokeWidth={i % 3 ? 5 : 8} strokeLinecap="round" />
        ))}
        <path d={`M0 14V${-(r - 66)}`} transform={`rotate(${360 * u})`} stroke={TUSZ} strokeWidth={11} strokeLinecap="round" />
        <circle r={13} fill={TUSZ} />
      </g>
    </svg>
  )
}

/**
 * Kabel zasilania w linii prostej do tyłu. Dopóki kamera c widzi przód, jest krótki i chowa się za drukarką;
 * od boku i od tyłu ciągnie się poza kadr, więc jego końca nie widać. x = wsunięcie wtyczki jak w d.zasilanie.
 */
const kabel = (d: DrukarkaFilm, H: Budowa['H'], x: number, c: Kadr) => {
  const az = (Math.atan2(Math.abs(c.poz[0] - c.cel[0]), c.poz[2] - c.cel[2]) * 180) / Math.PI
  const [px, , pz] = H.ZL.zas
  const z = pz - 9.3 - 7 * (1 - x)
  const L = lerp(8, 260, clamp01((az - 33) / 2))
  d.zasilanie(x, [0.12, 0.3, 0.6, 1].map((u): V3 => [px - 0.6 - 1.2 * u, 0.3, z - 2 - L * u]))
}

/** promień wałka w cm: w GC420 jest grubszy niż w GK420 */
const promWalka = (H: Budowa['H']) => (H.gk ? RW_GK : RW_GC) / 10

/**
 * Etykieta nawijająca się na wałek: D = ile cm wyszło z końca taśmy w miejscu s0. Najpierw ciągnie się z taśmy, po DL cm odrywa się
 * i cała ląduje na gumie; początek leży najgłębiej, wolny koniec odstaje. Czarne linijki to druk, żeby było widać, że to etykieta.
 */
const DL = 5.6
const owiniete = (d: DrukarkaFilm, H: Budowa['H'], s0: number, D: number) => {
  const [Cy, Cz] = [WN[H.odm].wal[1] / 10, H.WALEK[2]]
  const R = promWalka(H) + 0.03
  const gl = s0 + D
  const og = Math.max(s0, gl - DL)
  const luz = k(og - s0, 0.4, 2, (q) => q) // koniec odstaje dopiero po oderwaniu
  const aG = Math.max(0, gl - d.tor.druk) / R
  const pkt = (s: number, h: number): P2 => {
    if (s < d.tor.druk) { const q = d.tor.p(s); return [q[0], q[1] + h + 0.01] }
    const a = (s - d.tor.druk) / R
    const u = clamp01(1 - (s - og) / 1.5)
    const r = R + (0.06 * (aG - a)) / (2 * Math.PI) + h + 0.42 * luz * u * u
    return [Cz + r * Math.sin(a), Cy + r * Math.cos(a)]
  }
  const pas = (a: number, b: number, h: number): P2[] => Array.from({ length: 81 }, (_, i) => pkt(lerp(Math.max(og, a), Math.min(gl, b), i / 80), h))
  if (D < 0.05) return
  d.dod.wstega(0, pas(og, gl, 0), -SZER / 2, SZER, '#FBFAF5')
  // linijki druku: [od i do początku etykiety (cm), część szerokości]; dwie ostatnie zostają na wierzchu zwoju
  for (const [i, a, b, c] of [[1, 0.8, 1.08, 0.72], [2, 4.42, 4.7, 0.46], [3, 4.98, 5.26, 0.72]] as const) if (gl - b > s0) d.dod.wstega(i, pas(gl - b, gl - a, 0.012), -SZER / 2 + 0.9, (SZER - 1.8) * c, '#0B0F13')
}

/** duży wydruk = 12 etykiet; w chwili a pasek dzieli się na trzy grupy, każda zielenieje, gdy drukarka skończy ją drukować */
const Zadania: React.FC<{ t: number; od: number; a: number; G: number[]; dl: number; doo: number; y?: number }> = ({ t, od, a, G, dl, doo, y = 300 }) => {
  const [W, WYS, OD] = [114, 90, 10]
  const roz = k(t, a, a + 0.42, SPR)
  const caly = 12 * W + 11 * OD
  return (
    <>
      {G.map((g, j) => {
        const we = k(t, od + j * 0.05, od + 0.32 + j * 0.05, OUT)
        const wy = k(t, doo - 0.34 + j * 0.07, doo - 0.06 + j * 0.07, IO)
        const x0 = 960 - caly / 2 + j * 4 * (W + OD) + (j - 1) * 78 * roz
        const got = k(t, g + dl - 0.04, g + dl + 0.12, OUT)
        const ud = Math.abs(drga(t, g + dl, 2.4, 6))
        return (
          <div key={j} style={{ position: 'absolute', left: x0 - 14, top: y - WYS / 2 - 14, display: 'flex', gap: OD, padding: 14, borderRadius: 18, background: `rgba(255,255,255,${(0.9 * roz).toFixed(3)})`, boxShadow: `0 10px 26px rgba(19,32,43,${(0.14 * roz).toFixed(3)})`, opacity: we * (1 - wy), transform: `translateY(${(-130 * (1 - we) - 60 * wy).toFixed(1)}px) scale(${(1 + 0.05 * ud).toFixed(4)})` }}>
            {[0, 1, 2, 3].map((i) => {
              const m = clamp01(k(t, g, g + dl, (x) => x) * 4 - i)
              return (
                <svg key={i} width={W} height={WYS} viewBox="0 0 94 74">
                  <rect x={1.5} y={1.5} width={91} height={71} rx={9} fill={miesz('#FFFFFF', '#E4F4EA', got)} stroke={miesz(miesz('#B9C5CD', TUSZ, m), ZIEL, got)} strokeWidth={3} />
                  <path d="M14 16h40M14 28h26" stroke={miesz(miesz('#B9C5CD', TUSZ, m), ZIEL, got)} strokeWidth={6} strokeLinecap="round" />
                  <path d="M16 42v18M24 42v18M31 42v18M42 42v18M48 42v18M58 42v18M65 42v18M76 42v18" stroke={miesz(miesz('#B9C5CD', TUSZ, m), ZIEL, got)} strokeWidth={5} />
                </svg>
              )
            })}
          </div>
        )
      })}
    </>
  )
}

/** okrągły znak ze słońcem, w chwili b przekreślony */
const Slonce: React.FC<{ t: number; od: number; b: number; doo: number; x: number; y: number; r?: number }> = ({ t, od, b, doo, x, y, r = 184 }) => {
  const we = k(t, od, od + 0.32, SPR)
  const wy = k(t, doo - 0.2, doo, IO)
  const u = k(t, b, b + 0.3, OUT)
  const l = k(t, b + 0.14, b + 0.34, OUT)
  const q = (r - 12) * Math.SQRT1_2
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: clamp01(we * 3) * (1 - wy), filter: 'drop-shadow(0 12px 24px rgba(19,32,43,.22))' }}>
      <g transform={`translate(${x} ${y}) scale(${lerp(0.7, 1, we) * (1 - 0.12 * wy)})`}>
        <circle r={r} fill="#FFFFFF" />
        <circle r={54} fill="#F59A00" />
        <g transform={`rotate(${((t - od) * 14).toFixed(2)})`}>
          {Array.from({ length: 10 }, (_, i) => (
            <path key={i} d="M0 -76V-112" transform={`rotate(${i * 36})`} stroke="#F59A00" strokeWidth={17} strokeLinecap="round" />
          ))}
        </g>
        <circle r={r - 12} fill="none" stroke={CZERW} strokeWidth={24} pathLength={1} strokeDasharray={`${u} 1.2`} transform="rotate(-90)" opacity={u > 0 ? 1 : 0} />
        <line x1={-q} y1={-q} x2={-q + 2 * q * l} y2={-q + 2 * q * l} stroke={CZERW} strokeWidth={l > 0 ? 24 : 0} />
      </g>
    </svg>
  )
}

const awaria = (B: Budowa): Koniec => {
  const { T, H } = B
  const { K } = H
  const [s2, s3, s4, s5, s6, s7, s8, s9] = [2, 3, 4, 5, 6, 7, 8, 9].map((n) => B.S(n))

  /** pierścienie w kolorze błysku rozchodzące się z diody w rytmie r, r, g; tło zostaje jasne (w filmie mruga tylko dioda) */
  const kregi = (a: number, ile: number, r = 250, kon = 1e9) => {
    for (let i = 0; i < ile; i++) {
      const x = a + i * 0.5
      if (x + 0.3 > kon) continue
      B.N.push({ od: x, doo: x + 0.8, el: (t, c) => <Blysk t={t} a={x} kadr={c} p={H.LED} kol={BARWA[RYTM[i % 3]]} r={r} dl={0.72} /> })
    }
  }
  const blyski = (a: number, b: number, faza: number, gl = 0.5) => {
    for (let n = Math.ceil((a - faza) / 2) - 1; faza + 2 * n < b; n++) for (let i = 0; i < 3; i++) { const x = faza + 2 * n + i * 0.5; if (x >= a && x < b) B.dz(i < 2 ? 'dotyk' : 'lampka', x, gl) }
  }

  // ═════ 1. Dioda z bliska: czerwony, czerwony, zielony; przy słowach lektora kolory rozchodzą się z niej na całe tło ═════
  const F0 = T(1, 'zielono') - 1 // czerwony trafia w „czerwono”, zielony w „zielono”
  const ZAL = F0 + 2 // następny czerwony błysk zalewa kadr na początku sceny 2
  const zep = T(2, 'zepsuła')
  const glo = T(2, 'głowica')
  const sil = T(2, 'silnik')
  const GLO: V3 = H.t ? [5.72, H.GLOW[1] - 0.15, H.GLOW[2]] : [1.6, H.GLOW[1], H.GLOW[2]]
  const ZEB: V3 = [WN[H.odm].zebX / 10, WN[H.odm].wal[1] / 10, H.WALEK[2]]
  const KLAPA = zep - 0.06
  const nz = nazwaNaStart(B, null, { N: Math.min(1.5, F0 - 1.5) })
  const k1: Kl[] = [
    ...nz.kad,
    kl(nz.N + 0.5, K.dioda, { dm: 0.86 }),
    kl(F0 - 0.9, K.dioda, { az: -8, dm: 1.0 }),
    kl(F0 + 0.1, K.przod, { az: -12, el: 11, dm: 1.42, cel: [0, H.YG * 0.7, 0] }),
    kl(ZAL + 0.2, K.przod, { az: -8, el: 10, dm: 1.42, cel: [0, H.YG * 0.7, 0] }),
    kl(KLAPA - 0.06, K.przod, { az: -5, el: 9, dm: 1.38, cel: [0, H.YG * 0.7, 0] }),
    kl(lerp(KLAPA, glo, 0.6), K.otwarta, { dm: 0.96 }),
    kl(glo + 0.08, K.glowica, { dm: 1.0 }),
    kl(T(2, 'albo') + 0.05, K.glowica, { az: -8, dm: 0.92 }),
    { t: sil - 0.02, az: -46, el: 34, d: 17 * H.F, cel: [ZEB[0] + 1.6, ZEB[1] + 0.3, ZEB[2] - 0.6], fov: 26 },
    { t: s3 + 0.3, az: -40, el: 32, d: 14.5 * H.F, cel: [ZEB[0] + 1.4, ZEB[1] + 0.3, ZEB[2] - 0.5], fov: 26 },
  ]
  // napis stoi od pełnego zalania do otwarcia klapy
  const s2w = haslo({ tx: 'POWAŻNY BŁĄD', ref: lot(KLAPA - 0.5, k1, { dryf: 0 }), szer: 0.86 })
  const eti = T(2, 'etykiety')
  const pos2 = (t: number) => 3.6 * k(t, sil - 0.35, eti - 0.1, (x) => x) + 0.1 * drga(t, eti - 0.1, 9, 5) + 0.22 * k(t, eti + 0.28, eti + 0.36) + 0.08 * drga(t, eti + 0.36, 10, 6)
  const p1 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k1)
    d.barwiaca({})
    d.etykiety({ posuw: 4 + pos2(t), wystaje: 0.5 + pos2(t), druk: 'puste' })
    rytm(d, t, F0)
    otworzKlape(d, t, KLAPA, KLAPA + 0.6)
    // napęd wałka przesuwa etykiety, szarpie i staje
    d.w.wal.rotation.x = pos2(t) / promWalka(H)
    nz.rys(d, c, t)
    s2w(d, c, oknoSlowa(t, ZAL + 0.32, KLAPA + 0.02), '#FFFFFF', { dy: -0.9 * (1 - k(t, ZAL + 0.32, ZAL + 0.58, OUT)) })
    return c
  }
  B.ujecie({ od: 0, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: swiatlo(c) } } })
  kregi(F0, 3)
  B.ujecie({ od: ZAL, krag: { p: H.LED, dl: 0.34 }, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: zalane(CZERW, c) } } })
  B.N.push({ od: nz.N + 0.3, doo: ZAL + 0.1, el: (t) => <Wzor t={t} od={nz.N + 0.35} doo={ZAL + 0.1} L={RYTM} faza={F0} /> })
  B.podpis('głowica', GLO, glo - 0.02, sil - 0.22, H.t ? 90 : 330, H.t ? 262 : 200)
  B.N.push({ od: glo, doo: glo + 0.7, el: (t, c) => <Blysk t={t} a={glo} kadr={c} p={[0, H.GLOW[1], H.GLOW[2]]} kol={CZERW} r={300} dl={0.62} /> })
  B.N.push({ od: eti - 0.1, doo: eti + 0.6, el: (t, c) => <Blysk t={t} a={eti - 0.1} kadr={c} p={[ZEB[0], ZEB[1] - 0.3, ZEB[2]]} kol={CZERW} r={260} dl={0.62} /> })
  // GC420t: obudowa zasłania górę koła zębatego, więc kropka wskazuje odsłonięte zęby niżej
  B.podpis('napęd wałka', !H.gk && H.t ? [ZEB[0] + 0.1, ZEB[1] - 0.05, ZEB[2] + 0.62] : [ZEB[0] + 0.1, ZEB[1] + 0.35, ZEB[2] + 0.3], sil + 0.02, s3 + 0.02, 420, 190)
  blyski(nz.N + 0.2, ZAL - 0.1, F0)
  B.dz('szum', F0 - 0.5, 0.4)
  B.dz('uderzenie', ZAL + 0.05, 1)
  B.dz('klik', KLAPA, 0.7)
  B.dz('pokrywa', KLAPA + 0.2, 0.7)
  B.dz('dotyk', glo, 0.7)
  B.napis('głowica albo silnik', sil - 0.02, s3 - 0.08)
  B.dz('druk', sil - 0.35, 0.45, { dl: eti - 0.1 - sil + 0.35 })
  B.dz('uderzenie', eti - 0.08, 0.8)
  B.dz('klik', eti + 0.36, 0.6)

  // ═════ 3. Rytm bije dalej, drukarka stoi; kamera okrąża ją do włącznika z tyłu, prąd znika i kropki gasną ═════
  const wyl = T(3, 'wyłącz')
  const OFF = T(3, 'przełącznikiem') + 0.22
  const WLA = H.ZL.wlacznik
  const ZAS = H.ZL.zas
  const stoi = (d: DrukarkaFilm) => {
    d.barwiaca({})
    d.etykiety({ posuw: 0, wystaje: 0.5, druk: 'puste' })
  }
  // ═════ 4. Wtyczka wychodzi z gniazda, potem kilka minut przerwy: zegar obiega, ciepło w szczelinie i na tle gaśnie ═════
  const wyj = T(4, 'wyjmij')
  const daj = T(4, 'daj')
  const mie = T(4, 'minut')
  const srZl: V3 = [lerp(WLA[0], ZAS[0], 0.6), lerp(WLA[1], ZAS[1], 0.6) + 0.4, ZAS[2]]
  const k3: Kl[] = [
    { ...kl(s3, K.przod, { az: 8, el: 13, dm: 1.34, cel: [0, H.YG * 0.6, 0] }), dy: 0.1 },
    { ...kl(wyl - 0.1, K.przod, { az: 13, el: 14, dm: 1.24, cel: [0, H.YG * 0.58, 0] }), dy: 0.09 },
    kl(lerp(wyl, OFF, 0.42), K.calosc, { az: 104, el: 17, dm: 1.12 }),
    kl(OFF - 0.16, K.wlacznik, { dm: 1.06 }),
    kl(OFF + 0.5, K.wlacznik, { az: 162, dm: 0.96 }),
    kl(wyj + 0.2, K.zlacza, { az: 154, el: 20, dm: 1.16, cel: srZl }),
    kl(daj + 0.3, K.zlacza, { az: 150, el: 22, dm: 1.24, cel: srZl }),
  ]
  const R3 = F0 + 2 * Math.ceil((s3 + 0.15 - F0) / 2)
  B.ujecie({
    od: s3,
    krag: { p: H.LED, dl: 0.4 },
    poza: (d, t) => {
      const c = lot(t, k3)
      stoi(d)
      if (t < OFF) rytm(d, t, F0)
      d.wlacznik(1 - k(t, OFF - 0.07, OFF + 0.05, IO))
      kabel(d, H, 1 - k(t, wyj + 0.02, wyj + 0.72, IO), c)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  kregi(R3, 3, 250, wyl - 0.3)
  B.N.push({ od: s3 + 0.05, doo: OFF + 0.75, el: (t) => <Rytm t={t} od={s3 + 0.1} doo={OFF + 0.75} faza={F0} off={OFF} /> })
  B.napis('sama nie ruszy', T(3, 'sama') - 0.05, wyl - 0.14, { y: 214 })
  B.napis('przełącznik z tyłu', wyl - 0.02, s4 - 0.06, { y: 214 })
  B.napis('wyjmij kabel zasilania', wyj - 0.03, daj - 0.1)
  blyski(s3, OFF - 0.1, F0)
  B.dz('szum', s3 + 0.05, 0.4)
  B.dz('szum', wyl, 0.4)
  B.dz('przelacznik', OFF, 0.9)
  B.dz('wysun', wyj + 0.1, 0.8)

  const cie = (t: number) => (1 - k(t, daj + 0.35, s5 - 0.15, (x) => x ** 0.8)) ** 1.1
  const k4: Kl[] = [
    kl(daj - 0.02, K.przod, { az: -14, el: 14, dm: 1.2, cel: [6 * H.F, H.YG * 0.5, 0] }),
    kl(s5 + 0.3, K.przod, { az: -4, el: 13, dm: 1.12, cel: [6 * H.F, H.YG * 0.5, 0] }),
  ]
  B.ujecie({
    od: daj - 0.02,
    krag: { p: ZAS, dl: 0.4 },
    poza: (d, t) => {
      const c = lot(t, k4)
      stoi(d)
      d.wlacznik(0)
      zarWylotu(d, 0.9 * cie(t))
      return { kadr: c, ust: swiatlo(c, { tlo: miesz(TLO, '#F0A183', clamp01(cie(t))) }) }
    },
  })
  B.napis('poczekaj kilka minut', daj + 0.04, s5 - 0.08)
  B.N.push({ od: daj + 0.1, doo: s5 + 0.06, el: (t) => <Tarcza t={t} od={daj + 0.16} a={daj + 0.4} b={s5 - 0.2} doo={s5 + 0.04} x={1440} y={600} r={190} /> })
  B.dz('licznik', daj + 0.4, 0.45)
  B.dz('dotyk', mie, 0.4)
  B.dz('syk', daj + 0.3, 0.3)

  // ═════ 5. Klapa w górę: głowicy nie dotykamy; na wałek nawija się etykieta i zaraz z niego schodzi ═════
  const otw = T(5, 'otwórz')
  const dot = T(5, 'dotykaj')
  const zob = T(5, 'zobacz')
  const owi = T(5, 'owinęły')
  const wal = T(5, 'wałka')
  const k5: Kl[] = [
    kl(s5, K.calosc, { az: -28, el: 20, dm: 1.0 }),
    kl(otw + 0.1, K.calosc, { az: -30, el: 21, dm: 0.98 }),
    kl(otw + 0.72, K.otwarta, { dm: 0.9 }),
    kl(dot - 0.02, K.glowica, { az: -8, dm: 1.12 }),
    kl(zob - 0.12, K.glowica, { az: -14, dm: 1.04 }),
    kl(zob + 0.55, K.walek, { az: -30, el: 30, dm: 0.92 }),
    kl(wal, K.walek, { az: -36, el: 24, dm: 0.74 }),
    kl(s6 + 0.2, K.walek, { az: -38, el: 26, dm: 0.72 }),
  ]
  const NAW = [T(5, 'etykiety') - 0.1, Math.max(owi + 0.45, wal - 0.25)]
  const zwoj = (t: number) => k(t, NAW[0], NAW[1], (x) => x)
  B.ujecie({
    od: s5,
    krag: { p: H.WYL, dl: 0.4 },
    poza: (d, t) => {
      const c = lot(t, k5)
      d.wlacznik(0)
      d.barwiaca({})
      otworzKlape(d, t, otw + 0.02, otw + 0.74)
      const s0 = d.tor.druk - 1.45
      const D = zwoj(t) * (1.45 + DL + 0.1)
      // koniec taśmy cofa się za wałek, zanim kamera do niego zjedzie; potem z taśmy schodzi jedna etykieta
      const kon = lerp(0.5, s0, k(t, zob - 0.1, NAW[0] - 0.05, IO))
      d.etykiety({ posuw: 5.4 + kon + Math.min(D, DL), wystaje: kon, druk: 'puste' })
      d.w.wal.rotation.x = D / promWalka(H)
      owiniete(d, H, s0, D)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('otwórz pokrywę', otw - 0.05, dot - 0.34)
  B.napis('nie dotykaj głowicy', dot - 0.28, zob - 0.1)
  B.N.push({ od: dot - 0.1, doo: zob - 0.04, el: (t, c) => <Zakaz t={t} od={dot - 0.06} doo={zob - 0.04} kadr={c} p={[0, H.GLOW[1] - 0.1, H.GLOW[2]]} r={196} /> })
  B.napis('sprawdź wałek', zob - 0.02, owi - 0.1)
  B.napis('etykieta owinięta na wałku', owi - 0.02, s6 - 0.08)
  B.dz('klik', otw, 0.7)
  B.dz('pokrywa', otw + 0.15, 0.8)
  B.dz('uderzenie', dot - 0.04, 0.6)
  B.dz('szum', zob, 0.35)
  B.dz('marszcz', NAW[0] + 0.15, 0.7)
  B.dz('klik', NAW[1], 0.6)

  // ═════ 6. Klapa opada, wtyczka wraca do gniazda, włącznik na „włączone”; wszystko jednym lotem od tyłu ═════
  const pod = T(6, 'podłącz')
  const wla = T(6, 'włącz')
  const ZAM = Math.min(s6 + 0.72, pod - 0.1)
  const ON = wla + 0.3
  const k6: Kl[] = [
    kl(s6 - 0.05, K.otwarta, { az: 118, el: 24, dm: 0.98 }),
    kl(ZAM, K.calosc, { az: 128, el: 22, dm: 0.98 }),
    kl(pod + 0.3, K.zlacza, { az: 150, el: 20, dm: 1.2, cel: srZl }),
    kl(wla + 0.05, K.wlacznik, { az: 156, dm: 1.02 }),
    kl(s7 + 0.2, K.wlacznik, { az: 162, dm: 0.94 }),
  ]
  B.ujecie({
    od: s6,
    krag: { p: H.WALEK, dl: 0.4 },
    poza: (d, t) => {
      const c = lot(t, k6)
      stoi(d)
      if (t < ZAM + 0.4) zamknijKlape(d, t, s6 + 0.16, ZAM)
      d.blokada(k(t, s6 + 0.06, s6 + 0.2)) // GC420t: dźwignia podpierająca pokrywę musi ustąpić, zanim pokrywa opadnie
      kabel(d, H, k(t, pod - 0.05, pod + 0.55, IO), c)
      d.wlacznik(k(t, ON - 0.07, ON + 0.05, IO))
      led(d, 'y', k(t, ON + 0.1, ON + 0.2))
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.napis('zamknij pokrywę', T(6, 'zamknij') - 0.05, pod - 0.1)
  B.napis('podłącz kabel', pod - 0.02, wla - 0.1)
  B.napis('włącz drukarkę', wla - 0.02, s7 - 0.06)
  B.dz('pokrywa', s6 + 0.3, 0.6)
  B.dz('klik', ZAM, 0.9)
  B.dz('kaseta', pod + 0.5, 0.7)
  B.dz('przelacznik', ON, 0.9)

  // ═════ 7. Dioda z żółtej na zieloną: zalanie, GOTOWE, jedna etykieta na próbę ═════
  const MOC = s7 + 0.6
  const ZG = MOC - 0.42
  const jed = T(7, 'jedną')
  const JED = jed - 0.12 // GOTOWE stoi do tej chwili, potem zjazd do wylotu
  // GC420: znaczek modelu leży wysoko z lewej, na linii napisu, więc drukarka schodzi niżej
  const NIZ = H.gk ? -0.02 : H.t ? 0.19 : 0.1
  const k7: Kl[] = [
    kl(s7 - 0.05, K.dioda, { dm: 1.3 }),
    kl(MOC - 0.38, K.dioda, { dm: 1.12 }),
    kl(MOC + 0.12, K.przod, { el: 8, dm: 1.45, cel: [0, H.YG * 0.7, 0] }),
    kl(JED - 0.02, K.przod, { az: -6, el: 8, dm: 1.41, cel: [0, H.YG * 0.7, 0] }),
    { ...kl(JED + 0.45, K.wylot, { az: -26, el: 22, dm: H.gk ? 1.24 : 1.3 }), dy: NIZ },
    { ...kl(s8 + 0.3, K.wylot, { az: -18, el: 20, dm: H.gk ? 1.12 : 1.22 }), dy: NIZ },
  ]
  const s7w = haslo({ tx: 'GOTOWE', ref: lot(JED - 0.4, k7, { dryf: 0 }), szer: 0.74 })
  const DRU: [number, number] = [JED + 0.1, JED + 0.95]
  const p7 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k7)
    const p = 5.4 * k(t, DRU[0], DRU[1], (x) => x)
    d.barwiaca({ posuw: p })
    d.etykiety({ posuw: p, wystaje: 0.5 + p, druk: 'druk' })
    led(d, t < ZG ? 'y' : 'g')
    s7w(d, c, oknoSlowa(t, MOC - 0.02, JED), '#FFFFFF', { dy: -0.9 * (1 - k(t, MOC - 0.02, MOC + 0.2, OUT)) })
    return c
  }
  B.ujecie({ od: s7, krag: { p: WLA, dl: 0.3 }, poza: (d, t) => { const c = p7(d, t); return { kadr: c, ust: swiatlo(c) } } })
  B.ujecie({ od: MOC - 0.4, krag: { p: H.LED, dl: 0.36 }, poza: (d, t) => { const c = p7(d, t); return { kadr: c, ust: zalane(ZIEL, c) } } })
  B.napis('jedna etykieta na próbę', JED + 0.16, s8 - 0.06)
  B.dz('lampka', ZG, 0.9)
  B.dz('uderzenie', MOC, 1)
  B.dz('druk', DRU[0], 0.5, { dl: DRU[1] - DRU[0] })
  B.dz('oderwij', DRU[1] + 0.05, 0.5)

  // ═════ 8. Duże zadanie dzieli się na trzy mniejsze i drukarka drukuje je z przerwami; potem słońce ═════
  const dzi = T(8, 'dziel')
  const sta = T(8, 'nie')
  const slo = T(8, 'słońcu')
  const DLG = 0.22
  const GR = [dzi + 0.1, dzi + 0.4, dzi + 0.7]
  const k8: Kl[] = [
    { ...kl(s8, K.przod, { az: -16, el: 13, dm: 1.34 }), dy: 0.16 },
    { ...kl(sta - 0.12, K.przod, { az: -10, el: 12, dm: 1.32 }), dy: 0.155 },
    { ...kl(sta + 0.42, K.przod, { az: -24, el: 15, dm: 1.26, cel: [6.6 * H.F, H.YG * 0.44, 0] }), dy: 0.06 },
    { ...kl(s9 + 0.3, K.przod, { az: -20, el: 14, dm: 1.2, cel: [6.6 * H.F, H.YG * 0.44, 0] }), dy: 0.06 },
  ]
  const p8 = (d: DrukarkaFilm, t: number): Kadr => {
    const p = GR.reduce((s, g) => s + 2.75 * k(t, g, g + DLG, (x) => x), 0)
    d.barwiaca({ posuw: p })
    d.etykiety({ posuw: p, wystaje: 0.5 + p, druk: 'druk' })
    led(d, 'g')
    return lot(t, k8)
  }
  B.ujecie({ od: s8, krag: { p: H.WYL, dl: 0.4 }, poza: (d, t) => { const c = p8(d, t); return { kadr: c, ust: swiatlo(c) } } })
  B.ujecie({ od: sta + 0.02, krag: { p: [21 * H.F, H.YG, 0], dl: 0.5 }, poza: (d, t) => { const c = p8(d, t); return { kadr: c, ust: zalane('#F9C64B', c) } } })
  B.N.push({ od: s8 + 0.1, doo: sta + 0.42, el: (t) => <Zadania t={t} od={s8 + 0.2} a={dzi - 0.02} G={GR} dl={DLG} doo={sta + 0.3} /> })
  B.napis('duże zadanie', T(8, 'duże') - 0.05, dzi - 0.1)
  B.napis('mniejsze zadania', dzi - 0.02, sta - 0.06)
  B.napis('nie stawiaj w słońcu', sta + 0.06, s9 - 0.04)
  B.N.push({ od: sta + 0.1, doo: s9 + 0.05, el: (t) => <Slonce t={t} od={sta + 0.18} b={slo - 0.04} doo={s9 + 0.03} x={1452} y={500} /> })
  B.dz('szum', s8 + 0.05, 0.4)
  B.dz('ciecie', dzi, 0.7)
  GR.forEach((g) => B.dz('druk', g, 0.5, { dl: DLG }))
  GR.forEach((g) => B.dz('dotyk', g + DLG, 0.5))
  B.dz('szum', sta + 0.1, 0.4)
  B.dz('uderzenie', slo, 0.7)

  // ═════ 9. Ten sam rytm wraca, drugi czerwony na słowie „błyski”; ostatni czerwony zostaje na tle ═════
  const F9 = T(9, 'błyski') - 0.5
  const CZ = F9 + 2
  const zgl = T(9, 'zgłoś')
  const k9: Kl[] = [
    { ...kl(s9, K.przod, { az: -4, el: 14, dm: 1.28 }), dy: 0.16 },
    { ...kl(CZ, K.przod, { az: -9, el: 15, dm: 1.22 }), dy: 0.165 },
    { ...kl(zgl + 0.3, K.przod, { az: -11, el: 15, dm: 1.17 }), dy: 0.17 },
  ]
  const p9 = (d: DrukarkaFilm, t: number): Kadr => {
    d.barwiaca({})
    d.etykiety({ posuw: 0, wystaje: 0.5, druk: 'puste' })
    if (t < F9 - 0.05) led(d, null)
    else rytm(d, t, F9)
    return lot(t, k9)
  }
  B.ujecie({ od: s9, krag: { p: H.LED, dl: 0.36 }, poza: (d, t) => { const c = p9(d, t); return { kadr: c, ust: swiatlo(c) } } })
  kregi(F9, 3, 125)
  B.ujecie({ od: CZ, krag: { p: H.LED, dl: 0.42 }, poza: (d, t) => { const c = p9(d, t); return { kadr: c, ust: zalane(CZERW, c) } } })
  B.N.push({ od: s9 + 0.05, doo: zgl - 0.02, el: (t) => <Wzor t={t} od={s9 + 0.1} doo={zgl - 0.04} L={RYTM} faza={F9} y={60} r={40} /> })
  B.napis('te same błyski', T(9, 'same') - 0.08, T(9, 'tego') - 0.1, { y: 214 })
  B.napis('potrzebny serwis', T(9, 'tego') + 0.02, zgl - 0.12, { y: 214 })
  B.dz('szum', s9 + 0.02, 0.4)
  blyski(F9 - 0.01, CZ - 0.1, F9, 0.7)
  B.dz('uderzenie', CZ + 0.04, 0.9)
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: H.LED })
  return q
}

export const Gk420dAwariaGlowicy = utworzFilm('GK420d', awaria)
export const Gk420tAwariaGlowicy = utworzFilm('GK420t', awaria)
export const Gc420dAwariaGlowicy = utworzFilm('GC420d', awaria)
export const Gc420tAwariaGlowicy = utworzFilm('GC420t', awaria)
