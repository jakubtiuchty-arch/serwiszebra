import React from 'react'
import { type Kadr, type V3 } from '../hc100/silnik'
import { IO, OUT, TLO, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { CZERW, SPR, lot, type Kl } from '../zt231/Film'
import { type DrukarkaFilm } from './film'
import { Blysk } from './kableNakladki'
import { zarGlowicy } from './zarGlowicy'
import { ZIEL, ZOLTE, Zakaz, haslo, kl, miesz, nazwaNaStart, oknoSlowa, otworzKlape, scenaKoncowa, stan, swiatlo, trzymaj, utworzFilm, wBok, wcis, zalane, zamknijKlape, type Budowa, type Koniec } from './Zestaw'

// Awaria głowicy (ZD620d, ZD620t, ZD621d, ZD621t): pierwsza i druga dioda migają naraz na czerwono, drukarka sama wyłączyła głowicę.
// Motyw: para błysków w jednym rytmie. Bije w obu diodach i dwoma czerwonymi kręgami, które rozchodzą się z nich na tło; prowadzi film do wyłączenia,
// gaśnie razem z diodami, stygnięcie jest bez rytmu, a na końcu wraca dokładnie ta sama para: to znak, że potrzebny jest serwis.
// Fakty (instrukcje ZD620 i ZD621): STATUS i PAUSE migają na czerwono = głowica wyłączona, krytyczna temperatura albo awaria jej zasilania;
// przytrzymać POWER 5 s, poczekać, aż wszystko zgaśnie, kilka minut na ostygnięcie, włączyć; gdy wraca, serwis. ZD620 pokazuje PRINTHEAD SHUTDOWN,
// dla ZD621 Zebra nie podaje napisu, więc na ekranie jest samo czerwone tło.

const GOR = '#E8501A'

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

/** schemat: zasilanie głowicy; w chwili b przewód pęka */
const Zasilanie: React.FC<{ t: number; od: number; b: number; doo: number; x: number; y: number }> = ({ t, od, b, doo, x, y }) => {
  const we = k(t, od, od + 0.34, SPR)
  const p = k(t, b, b + 0.2, OUT)
  const u = k(t, b + 0.08, b + 0.26, OUT)
  const l = k(t, b + 0.18, b + 0.36, OUT)
  const kol = miesz(ZIEL, '#AEBBC4', p)
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: clamp01(we * 2) * (1 - k(t, doo - 0.18, doo)), filter: 'drop-shadow(0 12px 24px rgba(19,32,43,.18))' }}>
      <g transform={`translate(${x} ${y}) scale(${lerp(0.88, 1, we)})`}>
        <rect x={-250} y={-330} width={500} height={660} rx={34} fill="#FFFFFF" />
        <text y={-272} textAnchor="middle" fontSize={32} fontWeight={600} fill="#7C8A94">schemat</text>
        <rect x={-92} y={-232} width={184} height={124} rx={22} fill={TUSZ} />
        <path d="M12 -218L-28 -162H-4L-14 -122L28 -180H4Z" fill={ZOLTE} />
        <path d={`M0 -108V${lerp(20, -46, p)}`} stroke={kol} strokeWidth={14} strokeLinecap="round" />
        <path d={`M0 ${lerp(20, 86, p)}V150`} stroke={kol} strokeWidth={14} strokeLinecap="round" />
        {[[-1, u], [1, l]].map(([s, m]) => m > 0 && <path key={s} d={`M${-34 * s} -14L${-34 * s + 68 * s * m} ${-14 + 68 * m}`} stroke={CZERW} strokeWidth={20} strokeLinecap="round" />)}
        <rect x={-190} y={150} width={380} height={64} rx={14} fill={TUSZ} />
        <rect x={-164} y={192} width={328} height={10} rx={5} fill={miesz(GOR, '#5B6872', p)} />
        <text y={278} textAnchor="middle" fontSize={46} fontWeight={700} letterSpacing="-0.02em" fill={TUSZ}>zasilanie głowicy</text>
      </g>
    </svg>
  )
}

/** minutnik: kolejne kreski zapełniają się, wskazówka dochodzi do s (0..1 obrotu) */
const Minutnik: React.FC<{ t: number; od: number; b: number; doo: number; x: number; y: number; s?: number; r?: number }> = ({ t, od, b, doo, x, y, s = 0.6, r = 178 }) => {
  const we = k(t, od, od + 0.34, SPR)
  const wy = k(t, doo - 0.22, doo, IO)
  const v = s * k(t, od + 0.2, b, (q) => 1 - (1 - q) ** 1.6)
  const a = 2 * Math.PI * v
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: clamp01(we * 3) * (1 - wy), filter: 'drop-shadow(0 12px 24px rgba(19,32,43,.2))' }}>
      <g transform={`translate(${x} ${y}) scale(${lerp(0.7, 1, we) * (1 - 0.1 * wy)})`}>
        <rect x={-24} y={-r - 46} width={48} height={50} rx={12} fill={TUSZ} />
        <circle r={r} fill="#FFFFFF" />
        <circle r={r - 11} fill="none" stroke={TUSZ} strokeWidth={22} />
        {v > 0.002 && <path d={`M0 0V${-(r - 52)}A${r - 52} ${r - 52} 0 ${v > 0.5 ? 1 : 0} 1 ${((r - 52) * Math.sin(a)).toFixed(2)} ${(-(r - 52) * Math.cos(a)).toFixed(2)}Z`} fill="#BFD9EA" />}
        {Array.from({ length: 10 }, (_, i) => (
          <path key={i} d={`M0 ${-(r - 34)}V${-(r - 58)}`} transform={`rotate(${i * 36})`} stroke={TUSZ} strokeWidth={9} strokeLinecap="round" />
        ))}
        <path d={`M0 18V${-(r - 66)}`} transform={`rotate(${(360 * v).toFixed(2)})`} stroke={TUSZ} strokeWidth={14} strokeLinecap="round" />
        <circle r={17} fill={TUSZ} />
      </g>
    </svg>
  )
}

const awaria = (B: Budowa): Koniec => {
  const { T, H } = B
  const { K } = H
  const [s2, s3, s4, s5, s6, s7, s8, s9] = [2, 3, 4, 5, 6, 7, 8, 9].map((n) => B.S(n))
  const PARA = [H.LEDY.status, H.LEDY.pause]
  const SR: V3 = [0, 1, 2].map((i) => (PARA[0][i] + PARA[1][i]) / 2) as V3
  const DIO: V3 = [K.diody.cel[0], K.diody.cel[1], K.diody.cel[2] - (H.z620 ? 1.85 : 1.5)]

  /** dwa czerwone kręgi naraz, po jednym z każdej migającej diody, co sekundę od chwili a */
  const kregi = (a: number, ile: number, r = 230) => {
    for (let i = 0; i < ile; i++) PARA.forEach((p) => B.N.push({ od: a + i, doo: a + i + 0.8, el: (t, c) => <Blysk t={t} a={a + i} kadr={c} p={p} kol={CZERW} r={r} dl={0.72} /> }))
  }
  const bicie = (a: number, b: number, faza: number, gl = 0.5) => {
    for (let x = faza + Math.ceil(a - faza); x < b; x++) B.dz('dotyk', x, gl)
  }
  const pusto = (d: DrukarkaFilm) => {
    d.barwiaca({})
    d.etykiety({ posuw: 0, wystaje: 0.5, druk: 'puste' })
  }

  // ═════ 1. Obie diody biją od pierwszej klatki; na „diody” błysk zalewa kadr na czerwono ═════
  const F0 = T(1, 'czerwono') - 1 // kolejny błysk trafia w „czerwono”
  const ZAL = F0
  const dru2 = T(2, 'drukarka')
  /** ZD621t: listwa diod leży wysoko, więc panel schodzi niżej, żeby podpis jej nie dotykał */
  const NIZ = H.t && !H.z620 ? 0.05 : 0
  const nz = nazwaNaStart(B, T(1, 'dwie') - 0.1)
  const k1: Kl[] = [
    ...nz.kad,
    { ...kl(nz.N + 0.6, K.panel, { dm: 1.16 }), dy: NIZ },
    { ...kl(ZAL, K.panel, { az: -3, dm: 1.04 }), dy: NIZ },
    { ...kl(T(1, 'czerwono'), K.panel, { az: -8, dm: 0.96 }), dy: NIZ },
    ...(H.z620
      ? [kl(T(2, 'print') - 0.7, K.panel, { az: -9, dm: 1.0 }), { ...kl(T(2, 'print') - 0.1, K.ekran, { dm: 1.2 }), dy: 0.08 }, { ...kl(dru2 - 0.46, K.ekran, { dm: 1.1 }), dy: 0.08 }]
      : [kl(T(2, 'pierwsza') - 0.12, K.diody, { az: 3, dm: 1.02, cel: DIO }), kl(dru2 - 0.46, K.diody, { az: -2, dm: 0.92, cel: DIO })]),
    kl(dru2 + 0.1, K.przod, { az: -11, el: 9, dm: 1.44, cel: [0, H.YG * 0.69, 0] }),
    kl(s3 + 0.2, K.przod, { az: -8.5, el: 9, dm: 1.38, cel: [0, H.YG * 0.69, 0] }),
  ]
  const s2w = haslo({ tx: 'GŁOWICA WYŁĄCZONA', ref: lot((dru2 + s3) / 2, k1, { dryf: 0 }), szer: 0.81 })
  const p1 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k1)
    pusto(d)
    stan(d, H, 'stop', t, { faza: F0 })
    nz.rys(d, c, t)
    s2w(d, c, oknoSlowa(t, dru2 + 0.02, s3 - 0.02), '#FFFFFF', { dy: -0.9 * (1 - k(t, dru2 + 0.02, dru2 + 0.26, OUT)) })
    return c
  }
  B.ujecie({ od: 0, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: swiatlo(c) } } })
  const F00 = F0 - Math.floor(F0)
  kregi(F00, 1, 110)
  kregi(F00 + 1, 1, 110)
  kregi(F00 + 2, Math.round(ZAL - F00) - 2, 230)
  B.ujecie({ od: ZAL, krag: { p: SR, dl: 0.4 }, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: zalane(CZERW, c) } } })
  B.napis('dwie diody migają naraz', ZAL + 0.1, s2 + 0.06)
  if (!H.z620) {
    B.podpis('pierwsza: czerwona', H.LEDY.status, T(2, 'pierwsza') - 0.04, dru2 - 0.44, -80, -250)
    B.podpis('druga: czerwona', H.LEDY.pause, T(2, 'druga') - 0.04, dru2 - 0.44, 290, -250)
  }
  bicie(0.1, s3 - 0.2, F0)
  B.dz('uderzenie', ZAL + 0.12, 1)
  B.dz('szum', (H.z620 ? T(2, 'print') : T(2, 'pierwsza')) - 0.5, 0.35)
  B.dz('uderzenie', dru2 + 0.06, 1)

  // ═════ 3. Klapa w górę: głowica mocno przegrzana; na schemacie pęka jej zasilanie; głowicy nie wolno dotykać ═════
  const moc = T(3, 'mocno')
  const prze = T(3, 'przegrzana')
  const zep = T(3, 'zepsuło')
  const zas = T(3, 'zasilanie')
  const nie = T(3, 'nie')
  const bo = T(3, 'bo')
  const GLO: V3 = H.t ? [5.72, H.GLOW[1] - 0.15, H.GLOW[2]] : [1.6, H.GLOW[1], H.GLOW[2]]
  const k3: Kl[] = [
    kl(s3 - 0.1, K.otwarta, { az: -30, dm: 1.0 }),
    kl(moc + 0.1, K.glowica, { az: -16, dm: 1.16 }),
    kl(zep, K.glowica, { az: -10, dm: 1.1 }),
    kl(nie - 0.3, K.glowica, { az: -14, dm: 1.22 }),
    kl(nie + 0.2, K.glowica, { az: -8, dm: 1.04 }),
    kl(s4 + 0.3, K.glowica, { az: 2, dm: 0.92 }),
  ]
  const zar3 = (t: number) => 1.05 * k(t, moc - 0.4, prze + 0.2, IO) * (1 + 0.05 * Math.sin(t * 6))
  B.ujecie({
    od: s3 - 0.04,
    krag: { p: SR, dl: 0.36 },
    poza: (d, t) => {
      const c = wBok(lot(t, k3), -0.165 * k(t, zep - 0.45, zep, IO) * (1 - k(t, nie - 0.4, nie + 0.05, IO)))
      pusto(d)
      stan(d, H, 'stop', t, { faza: F0 })
      otworzKlape(d, t, s3 + 0.08, s3 + 0.7)
      zarGlowicy(d, zar3(t))
      d.zar(0.35 * k(t, moc - 0.4, prze + 0.2, IO))
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  B.podpis('mocno przegrzana', GLO, prze - 0.06, zep - 0.2, H.t ? 90 : 330, H.t ? 262 : 200)
  B.N.push({ od: zep - 0.3, doo: nie - 0.08, el: (t) => <Zasilanie t={t} od={zep - 0.28} b={zas} doo={nie - 0.1} x={1580} y={580} /> })
  B.napis('nie dotykaj głowicy', nie - 0.02, bo - 0.02)
  B.napis('może poparzyć', T(3, 'może') - 0.06, s4 - 0.06)
  B.N.push({ od: nie + 0.1, doo: s4 + 0.1, el: (t, c) => <Zakaz t={t} od={nie + 0.14} doo={s4 + 0.08} kadr={c} p={[0, H.GLOW[1] - 0.1, H.GLOW[2]]} r={196} /> })
  B.dz('klik', s3 + 0.06, 0.7)
  B.dz('pokrywa', s3 + 0.28, 0.7)
  B.dz('syk', moc, 0.5)
  B.dz('dotyk', zep - 0.24, 0.5)
  B.dz('uderzenie', zas + 0.06, 0.8)
  B.dz('uderzenie', nie + 0.16, 0.7)

  // ═════ 4. Para błysków bije przy panelu; przycisk zasilania przez pięć sekund, ostatni błysk gaśnie razem z ekranem ═════
  const prz = T(4, 'przytrzymaj')
  const OFF = T(4, 'sekund') + 0.3
  const OST = F0 + Math.round(T(4, 'zgaśnie') - 0.1 - F0) // ostatni czerwony błysk
  const k4: Kl[] = [
    { ...kl(s4 - 0.1, K.panel, { dm: 1.08 }), dy: 0.1 + NIZ },
    { ...kl(prz + 0.3, K.panel, { dm: 1.02 }), dy: 0.115 + NIZ },
    { ...kl(OFF, K.panel, { az: -2, dm: 0.96 }), dy: 0.115 + NIZ },
    { ...kl(s5 + 0.2, K.panel, { az: -5, dm: 0.88 }), dy: 0.06 + NIZ },
  ]
  B.ujecie({
    od: s4 - 0.02,
    krag: { p: H.GLOW, dl: 0.36 },
    poza: (d, t) => {
      pusto(d)
      d.wcisnij('moc', trzymaj(t, prz, OFF))
      stan(d, H, 'stop', t, { faza: F0, moc: 1 - k(t, OST + 0.06, OST + 0.46, IO) })
      const c = lot(t, k4)
      return { kadr: c, ust: swiatlo(c) }
    },
  })
  const R4 = F0 + Math.ceil(s4 + 0.3 - F0)
  kregi(R4, Math.round(OST - R4), 170)
  B.napis('przytrzymaj 5 sekund', prz - 0.03, OFF + 0.24)
  B.napis('poczekaj, aż wszystko zgaśnie', T(4, 'poczekaj') - 0.04, s5 - 0.02)
  B.R.push({ i: 'moc', od: prz, doo: OFF })
  B.N.push({ od: prz - 0.1, doo: OFF + 0.36, el: (t) => <Sekundy t={t} od={prz} doo={OFF} kon={OFF + 0.36} /> })
  bicie(s4 + 0.2, OST + 0.01, F0, 0.4)
  B.dz('szum', s4, 0.4)
  B.dz('klik', prz, 0.8)
  B.dz('przelacznik', OST + 0.4, 0.8)

  // ═════ 5. Cisza: żar gaśnie, tło stygnie razem z nim, minutnik odlicza kilka minut ═════
  const kil = T(5, 'kilka')
  // ═════ 6. Klapa opada w tym samym ujęciu, krótkie naciśnięcie; na zielonej diodzie GOTOWE ═════
  const ZAM = s6 + 0.34
  const wla = T(6, 'włącz')
  const NAC = T(6, 'naciśnięciem') + 0.04
  const MOC = s7 + 0.56
  const ZG = MOC - 0.44
  const pro = T(7, 'wydrukuj')
  const jed = T(7, 'jedną')
  const k5: Kl[] = [
    kl(s5 - 0.1, K.glowica, { az: 8, dm: 1.2 }),
    kl(kil, K.glowica, { az: 0, dm: 1.24 }),
    kl(s6 - 0.42, K.glowica, { az: -8, dm: 1.16 }),
    kl(ZAM + 0.02, K.przod, { az: -14, el: 20, dm: 1.16 }),
    { ...kl(wla + 0.4, K.panel, { dm: 1.0 }), dy: NIZ },
    { ...kl(MOC - 0.34, K.panel, { az: -4, dm: 0.94 }), dy: NIZ },
    kl(MOC + 0.16, K.przod, { el: 8, dm: 1.45, cel: [0, H.YG * 0.7, 0] }),
    kl(pro - 0.02, K.przod, { az: -8, el: 8, dm: 1.41, cel: [0, H.YG * 0.7, 0] }),
    { ...kl(jed + 0.15, K.wylot, { az: -26, el: 22, dm: 1.24 }), dy: -0.02 },
    { ...kl(s8 + 0.3, K.wylot, { az: -18, el: 20, dm: 1.12 }), dy: -0.02 },
  ]
  const s7w = haslo({ tx: 'GOTOWE', ref: lot((MOC + pro) / 2 + 0.1, k5, { dryf: 0 }), szer: 0.74 })
  const zar5 = (t: number) => 1.05 * (1 - k(t, s5 + 0.1, s6 - 0.35, (x) => x ** 0.8)) ** 1.1
  const DRU: [number, number] = [jed - 0.35, jed + 0.62]
  const p5 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = wBok(lot(t, k5), -0.1 * k(t, s5 + 0.1, kil, IO) * (1 - k(t, s6 - 0.42, ZAM, IO)))
    const p = 5.4 * k(t, DRU[0], DRU[1], (x) => x)
    d.barwiaca({ posuw: p })
    d.etykiety({ posuw: p, wystaje: 0.5 + p, druk: 'druk' })
    zarGlowicy(d, zar5(t))
    d.zar(0.35 * zar5(t))
    if (t < ZAM + 0.4) zamknijKlape(d, t, s6 - 0.28, ZAM)
    d.wcisnij('moc', wcis(t, NAC))
    stan(d, H, 'gotowa', t, { moc: k(t, ZG - 0.14, ZG) })
    s7w(d, c, oknoSlowa(t, MOC - 0.02, pro - 0.02), '#FFFFFF', { dy: -0.9 * (1 - k(t, MOC - 0.02, MOC + 0.2, OUT)) })
    return c
  }
  B.ujecie({ od: s5, krag: { p: SR, dl: 0.5 }, poza: (d, t) => { const c = p5(d, t); return { kadr: c, ust: swiatlo(c, { tlo: miesz(TLO, '#F0A183', clamp01(zar5(t))) }) } } })
  B.ujecie({ od: MOC - 0.38, krag: { p: H.LED, dl: 0.4 }, poza: (d, t) => { const c = p5(d, t); return { kadr: c, ust: zalane(ZIEL, c) } } })
  B.napis('kilka minut na ostygnięcie', kil - 0.1, s6 - 0.36)
  B.N.push({ od: kil - 0.36, doo: s6 - 0.24, el: (t) => <Minutnik t={t} od={kil - 0.34} b={s6 - 0.4} doo={s6 - 0.26} x={1580} y={600} /> })
  B.napis('włącz drukarkę', wla - 0.05, T(6, 'krótkim') - 0.12)
  B.napis('krótkie naciśnięcie', T(6, 'krótkim') - 0.02, s7 + 0.06)
  B.R.push({ i: 'moc', od: NAC - 0.26, doo: NAC + 0.3 })
  B.napis('jedna etykieta na próbę', jed - 0.05, s8 - 0.06)
  B.dz('syk', s5 + 0.3, 0.3)
  B.dz('pokrywa', s6 - 0.18, 0.6)
  B.dz('klik', ZAM, 0.9)
  B.dz('klik', NAC, 0.9)
  B.dz('lampka', ZG - 0.04, 0.9)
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
    stan(d, H, 'gotowa', t)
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

  // ═════ 9. Ta sama para błysków wraca, drugi błysk zalewa kadr na czerwono; plansza serwisu ═════
  const zgl = T(9, 'zgłoś')
  const F9 = T(9, 'same') - 0.02
  const CZ = F9 + 1
  const k9: Kl[] = [
    { ...kl(s9 - 0.1, K.panel, { az: 2, dm: 1.2 }), dy: NIZ },
    { ...kl(CZ, K.panel, { az: -4, dm: 1.08 }), dy: NIZ },
    { ...kl(zgl + 0.3, K.panel, { az: -10, dm: 1.0 }), dy: NIZ },
  ]
  const p9 = (d: DrukarkaFilm, t: number): Kadr => {
    pusto(d)
    stan(d, H, 'stop', t, { z: 'gotowa', x: k(t, F9 - 0.08, F9), faza: F9 })
    return lot(t, k9)
  }
  B.ujecie({ od: s9, krag: { p: H.LED, dl: 0.36 }, poza: (d, t) => { const c = p9(d, t); return { kadr: c, ust: swiatlo(c) } } })
  kregi(F9, 1, 230)
  B.ujecie({ od: CZ, krag: { p: SR, dl: 0.4 }, poza: (d, t) => { const c = p9(d, t); return { kadr: c, ust: zalane(CZERW, c) } } })
  B.napis('te same diody', T(9, 'te') - 0.02, T(9, 'głowicy') - 0.1)
  B.napis('potrzebny serwis', T(9, 'głowicy') + 0.02, zgl - 0.12)
  B.dz('szum', s9 + 0.02, 0.4)
  bicie(F9 - 0.01, zgl, F9, 0.7)
  B.dz('uderzenie', CZ + 0.12, 0.9)
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: H.LED })
  return q
}

export const Zd620dAwariaGlowicy = utworzFilm('ZD620d', awaria)
export const Zd620tAwariaGlowicy = utworzFilm('ZD620t', awaria)
export const Zd621dAwariaGlowicy = utworzFilm('ZD621d', awaria)
export const Zd621tAwariaGlowicy = utworzFilm('ZD621t', awaria)
