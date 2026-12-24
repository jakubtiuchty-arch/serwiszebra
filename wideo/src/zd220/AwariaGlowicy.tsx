import React from 'react'
import { type Kadr, type V3 } from '../hc100/silnik'
import { IO, OUT, TLO, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { CZERW, SPR, lot, type Kl } from '../zt231/Film'
import { type DrukarkaFilm } from './film'
import { Blysk } from './kableNakladki'
import { Sekundy } from './ZimnaGlowica'
import { zarGlowicy } from './zarGlowicy'
import { Wzor, ZIEL, ZOLTE, Zakaz, ciag, haslo, kl, led, nazwaNaStart, miesz, oknoSlowa, otworzKlape, scenaKoncowa, swiatlo, trzymaj, utworzFilm, wcis, zalane, zamknijKlape, type Budowa, type Koniec, type St } from './Zestaw'

// Awaria głowicy: dioda miga czerwony, czerwony, zielony (ZD220d, ZD220t, ZD230d, ZD230t).
// Motyw: rytm r, r, g. Bije w diodzie, w kropkach u góry i kręgami koloru w tle; prowadzi film do wyłączenia, gaśnie razem z diodą,
// scena stygnięcia jest bez rytmu, a w scenie 9 wraca dokładnie ten sam wzór: to znak, że potrzebny jest serwis.
// Fakty (instrukcja ZD200): czerwony, czerwony, zielony = awaria głowicy albo silnika, temperatura krytyczna; POWER 5 s, poczekać na pełne wyłączenie,
// włączyć (< 2 s), potem serwis; głowica może być gorąca i poparzyć, pozwolić jej ostygnąć.

const RYTM: Exclude<St, null>[] = ['r', 'r', 'g']
const BARWA = { r: CZERW, g: ZIEL, y: ZOLTE } as Record<string, string>
const rytm = (d: DrukarkaFilm, t: number, faza: number, moc = 1) => {
  const [c, m] = ciag(t, faza, RYTM)
  led(d, c, m * moc)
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
  const kregi = (a: number, ile: number, r = 250) => {
    for (let i = 0; i < ile; i++) {
      const x = a + i * 0.5
      B.N.push({ od: x, doo: x + 0.8, el: (t, c) => <Blysk t={t} a={x} kadr={c} p={H.LED} kol={BARWA[RYTM[i % 3]]} r={r} dl={0.72} /> })
    }
  }
  const blyski = (a: number, b: number, faza: number, gl = 0.5) => {
    for (let n = Math.ceil((a - faza) / 2) - 1; faza + 2 * n < b; n++) for (let i = 0; i < 3; i++) { const x = faza + 2 * n + i * 0.5; if (x >= a && x < b) B.dz(i < 2 ? 'dotyk' : 'lampka', x, gl) }
  }

  // ═════ 1. Dioda z bliska: czerwony, czerwony, zielony; przy słowach lektora kolory rozchodzą się z niej na całe tło ═════
  const F0 = T(1, 'zielono') - 1 // czerwony trafia w „czerwono”, zielony w „zielono”
  const ZAL = F0 + 2 // następny czerwony błysk zalewa kadr na początku sceny 2
  const moc = T(2, 'mocno')
  const prze = T(2, 'przegrzana')
  const zep = T(2, 'zepsuła')
  const sil = T(2, 'silnik')
  const GLO: V3 = H.t ? [5.72, H.GLOW[1] - 0.15, H.GLOW[2]] : [1.6, H.GLOW[1], H.GLOW[2]]
  const ZEB: V3 = [H.t ? -7.4 : -6.7, H.WALEK[1], H.WALEK[2]]
  const nz = nazwaNaStart(B, null)
  const k1: Kl[] = [
    ...nz.kad,
    kl(nz.N + 0.5, K.dioda, { dm: 0.86 }),
    kl(F0 - 0.9, K.dioda, { az: -8, dm: 1.0 }),
    kl(F0 + 0.1, K.przod, { az: -12, el: 11, dm: 1.42, cel: [0, H.YG * 0.7, 0] }),
    kl(ZAL + 0.2, K.przod, { az: -8, el: 10, dm: 1.42, cel: [0, H.YG * 0.7, 0] }),
    kl(moc - 0.78, K.przod, { az: -5, el: 9, dm: 1.38, cel: [0, H.YG * 0.7, 0] }),
    kl(moc - 0.25, K.otwarta, { dm: 0.96 }),
    kl(prze - 0.02, K.glowica, { dm: 1.0 }),
    kl(zep + 0.5, K.glowica, { az: -8, dm: 0.92 }),
    { t: sil - 0.02, az: -46, el: 34, d: 17 * H.F, cel: [ZEB[0] + 1.6, ZEB[1] + 0.3, ZEB[2] - 0.6], fov: 26 },
    { t: s3 + 0.3, az: -40, el: 32, d: 14.5 * H.F, cel: [ZEB[0] + 1.4, ZEB[1] + 0.3, ZEB[2] - 0.5], fov: 26 },
  ]
  const KLAPA = moc - 0.72
  const s2w = haslo({ tx: 'AWARIA GŁOWICY', ref: lot(KLAPA - 0.5, k1, { dryf: 0 }), szer: 0.86 })
  const p1 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k1)
    d.barwiaca({})
    d.etykiety({ posuw: 0, wystaje: 0.5, druk: 'puste' })
    rytm(d, t, F0)
    otworzKlape(d, t, KLAPA, KLAPA + 0.6)
    const z = k(t, moc - 0.3, prze + 0.35, IO)
    zarGlowicy(d, 1.05 * z * (1 + 0.05 * Math.sin(t * 6)))
    d.zar(0.35 * z)
    // napęd wałka: ruszy, szarpnie i staje
    d.w.wal.rotation.x = 1.5 * k(t, sil - 0.5, sil + 0.02, (x) => x) + 0.09 * drga(t, sil + 0.02, 9, 5) + 0.16 * k(t, sil + 0.42, sil + 0.5) + 0.07 * drga(t, sil + 0.5, 10, 6)
    nz.rys(d, c, t)
    s2w(d, c, oknoSlowa(t, ZAL + 0.32, KLAPA + 0.02), '#FFFFFF', { dy: -0.9 * (1 - k(t, ZAL + 0.32, ZAL + 0.58, OUT)) })
    return c
  }
  B.ujecie({ od: 0, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: swiatlo(c) } } })
  kregi(F0, 3)
  B.ujecie({ od: ZAL, krag: { p: H.LED, dl: 0.34 }, poza: (d, t) => { const c = p1(d, t); return { kadr: c, ust: zalane(CZERW, c) } } })
  B.N.push({ od: nz.N + 0.3, doo: ZAL + 0.1, el: (t) => <Wzor t={t} od={nz.N + 0.35} doo={ZAL + 0.1} L={RYTM} faza={F0} /> })
  B.podpis('mocno przegrzana', GLO, prze - 0.06, zep + 0.42, H.t ? 90 : 330, H.t ? 262 : 200)
  B.podpis('napęd wałka', [ZEB[0] + 0.1, ZEB[1] + 0.35, ZEB[2] + 0.3], sil + 0.02, s3 + 0.02, 420, 190)
  blyski(nz.N + 0.2, ZAL - 0.1, F0)
  B.dz('szum', F0 - 0.5, 0.4)
  B.dz('uderzenie', ZAL + 0.05, 1)
  B.dz('klik', KLAPA, 0.7)
  B.dz('pokrywa', KLAPA + 0.2, 0.7)
  B.dz('syk', moc, 0.5)
  B.dz('guziki', sil - 0.45, 0.5)
  B.dz('uderzenie', sil + 0.03, 0.8)
  B.dz('klik', sil + 0.5, 0.6)

  // ═════ 3–4. Rytm bije dalej, drukarka stoi; przycisk zasilania przez pięć sekund, ostatni czerwony błysk powoli gaśnie ═════
  const trz = T(3, 'trzeba')
  const prz = T(4, 'przytrzymaj')
  const OFF = T(4, 'sekund') + 0.3
  const pocz = T(4, 'poczekaj')
  const OST = F0 + 2 * Math.round((T(4, 'zgaśnie') - 0.17 - F0) / 2) // ostatni czerwony błysk
  const k3: Kl[] = [
    kl(s3, K.przod, { az: 10, el: 12, dm: 1.32, cel: [0, H.YG * 0.62, 0] }),
    kl(trz, K.przod, { az: 2, el: 14, dm: 1.24, cel: [0, H.YG * 0.6, 0] }),
    kl(prz - 0.15, K.panel, { dm: 1.0 }),
    kl(OFF, K.panel, { dm: 0.88 }),
    kl(s5 + 0.2, K.panel, { az: -4, dm: 0.72, cel: [lerp(K.panel.cel[0], H.LED[0], 0.6), H.LED[1], lerp(K.panel.cel[2], H.LED[2], 0.6)] }),
  ]
  const p3 = (d: DrukarkaFilm, t: number): Kadr => {
    d.barwiaca({})
    d.etykiety({ posuw: 0, wystaje: 0.5, druk: 'puste' })
    d.wcisnij('moc', trzymaj(t, prz, OFF))
    if (t < OST) rytm(d, t, F0)
    else led(d, 'r', k(t, OST, OST + 0.04) * (1 - k(t, OST + 0.12, OST + 0.55, IO)))
    return lot(t, k3)
  }
  const R3 = F0 + 2 * Math.ceil((s3 + 0.3 - F0) / 2)
  B.ujecie({ od: s3, krag: { p: H.LED, dl: 0.4 }, poza: (d, t) => { const c = p3(d, t); return { kadr: c, ust: swiatlo(c) } } })
  kregi(R3, 3)
  B.napis('sama nie wznowi pracy', T(3, 'sama') - 0.05, trz - 0.12)
  B.napis('wyłącz drukarkę', trz - 0.02, prz - 0.16)
  B.napis('przytrzymaj 5 sekund', prz - 0.03, OFF + 0.24)
  B.napis('poczekaj, aż dioda zgaśnie', pocz - 0.04, s5 - 0.02)
  B.R.push({ i: 'moc', od: prz, doo: OFF })
  B.N.push({ od: prz - 0.1, doo: OFF + 0.36, el: (t) => <Sekundy t={t} od={prz} doo={OFF} kon={OFF + 0.36} /> })
  blyski(s3, prz - 0.1, F0)
  B.dz('szum', s3 + 0.05, 0.4)
  B.dz('klik', prz, 0.8)
  for (let i = 1; i < 5; i++) B.dz('dotyk', lerp(prz, OFF, i / 5), 0.5)
  B.dz('przelacznik', OST + 0.45, 0.8)

  // ═════ 5. Prawie cisza: żar gaśnie, tło stygnie razem z nim; głowicy nie wolno dotykać ═════
  const ost = T(5, 'ostygnąć')
  const nie = T(5, 'nie')
  const dot = T(5, 'dotykaj')
  // ═════ 6. Klapa opada w tym samym ujęciu, krótkie naciśnięcie, dioda żółta, potem zielona ═════
  const ZAM = s6 + 0.32
  const wla = T(6, 'włącz')
  const NAC = T(6, 'naciśnięciem') + 0.04
  const MOC = s7 + 0.5
  const ZG = MOC - 0.42
  const pro = T(7, 'wydrukuj')
  const jed = T(7, 'jedną')
  const k5: Kl[] = [
    kl(s5 - 0.1, K.glowica, { az: 8, dm: 1.2 }),
    kl(nie - 0.1, K.glowica, { az: -4, dm: 1.06 }),
    kl(s6 - 0.42, K.glowica, { az: -10, dm: 1.0 }),
    kl(ZAM + 0.02, K.przod, { az: -14, el: 20, dm: 1.16 }),
    kl(wla + 0.35, K.panel, { dm: 0.98 }),
    kl(NAC + 0.35, K.panel, { dm: 0.86 }),
    kl(MOC - 0.38, K.dioda, { dm: 1.15 }),
    kl(MOC + 0.12, K.przod, { el: 8, dm: 1.45, cel: [0, H.YG * 0.7, 0] }),
    kl(pro - 0.02, K.przod, { az: -8, el: 8, dm: 1.41, cel: [0, H.YG * 0.7, 0] }),
    { ...kl(jed + 0.15, K.wylot, { az: -26, el: 22, dm: 1.24 }), dy: -0.02 },
    { ...kl(s8 + 0.3, K.wylot, { az: -18, el: 20, dm: 1.12 }), dy: -0.02 },
  ]
  const s7w = haslo({ tx: 'GOTOWE', ref: lot(pro - 0.4, k5, { dryf: 0 }), szer: 0.74 })
  const zar = (t: number) => 1.05 * (1 - k(t, s5 + 0.2, s6 - 0.2, (x) => x ** 0.8)) ** 1.1
  const DRU: [number, number] = [jed - 0.35, jed + 0.62]
  const p5 = (d: DrukarkaFilm, t: number): Kadr => {
    const c = lot(t, k5)
    const p = 5.4 * k(t, DRU[0], DRU[1], (x) => x)
    d.barwiaca({ posuw: p })
    d.etykiety({ posuw: p, wystaje: 0.5 + p, druk: 'druk' })
    zarGlowicy(d, zar(t))
    d.zar(0.35 * zar(t))
    if (t < ZAM + 0.4) zamknijKlape(d, t, s6 - 0.3, ZAM)
    d.wcisnij('moc', wcis(t, NAC))
    if (t < ZG) led(d, 'y', k(t, NAC + 0.26, NAC + 0.36))
    else led(d, 'g')
    s7w(d, c, oknoSlowa(t, MOC - 0.08, pro - 0.02), '#FFFFFF', { dy: -0.9 * (1 - k(t, MOC - 0.08, MOC + 0.14, OUT)) })
    return c
  }
  B.ujecie({ od: s5, krag: { p: H.LED, dl: 0.5 }, poza: (d, t) => { const c = p5(d, t); return { kadr: c, ust: swiatlo(c, { tlo: miesz(TLO, '#F0A183', clamp01(zar(t))) }) } } })
  B.ujecie({ od: MOC - 0.4, krag: { p: H.LED, dl: 0.4 }, poza: (d, t) => { const c = p5(d, t); return { kadr: c, ust: zalane(ZIEL, c) } } })
  B.napis('poczekaj, aż ostygnie', ost - 0.5, nie - 0.1)
  B.napis('nie dotykaj głowicy', nie, s6 - 0.42)
  B.N.push({ od: dot - 0.1, doo: s6 - 0.38, el: (t, c) => <Zakaz t={t} od={dot - 0.06} doo={s6 - 0.38} kadr={c} p={[0, H.GLOW[1] - 0.1, H.GLOW[2]]} r={196} /> })
  B.napis('włącz drukarkę', wla - 0.05, T(6, 'krótkim') - 0.14)
  B.napis('krótkie naciśnięcie', T(6, 'krótkim') - 0.04, s7 - 0.06)
  B.napis('jedna etykieta na próbę', jed - 0.05, s8 - 0.06)
  B.dz('syk', s5 + 0.3, 0.3)
  B.dz('uderzenie', dot - 0.04, 0.6)
  B.dz('pokrywa', s6 - 0.2, 0.6)
  B.dz('klik', ZAM, 0.9)
  B.dz('klik', NAC, 0.9)
  B.dz('lampka', NAC + 0.3, 0.7)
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

export const Zd220dAwariaGlowicy = utworzFilm('ZD220d', awaria)
export const Zd220tAwariaGlowicy = utworzFilm('ZD220t', awaria)
export const Zd230dAwariaGlowicy = utworzFilm('ZD230d', awaria)
export const Zd230tAwariaGlowicy = utworzFilm('ZD230t', awaria)
