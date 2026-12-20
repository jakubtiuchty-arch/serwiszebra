import React from 'react'
import { Easing } from 'remotion'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TLO, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { CZERW, PR, SPR, bieg, jasno, lerp3, lot, type Kl } from './Film'
import { trybChroniony } from './Siec'
import { LISTA_SIEC } from './ekrany'
import { TYL_Z, ZL } from './dodatki'
import type { Drukarka } from './model'
import { SWIECI, ZIEL, ZOLTE, cien, haslo, lotMenu, miesz, oknoSlowa, panel, scenaKoncowa, utworzFilm, zalane, type Budowa, type Koniec } from './Zestaw'
import type { Poza } from './Zasoby'

// Wi-Fi: dioda NETWORK kolorem i miganiem mówi, na którym etapie drukarka utknęła.
// Motyw: łuki zasięgu. Wychodzą z diody w jej rytmie, urywają się, odbijają, rosną i zalewają kadr następną sceną.

const ANT: V3 = [ZL.sieciowe[0] + 0.3, 21.4, TYL_Z - 0.08] // złącze anteny na pasku z tyłu
const SZARE = '#8A97A2'

// ───────────────────────── łuki ─────────────────────────

const luk = (x: number, y: number, r: number, kat: number, pol: number) => {
  const a = ((kat - pol) * Math.PI) / 180
  const b = ((kat + pol) * Math.PI) / 180
  return `M${(x + r * Math.sin(a)).toFixed(1)} ${(y - r * Math.cos(a)).toFixed(1)}A${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${(x + r * Math.sin(b)).toFixed(1)} ${(y - r * Math.cos(b)).toFixed(1)}`
}
/** jeden płaski łuk: promień i grubość w px, kat = kierunek (0 = w górę, 90 = w prawo), pol = połowa rozwarcia, kr = krycie */
type Luk = { r: number; gr: number; kol: string; kr?: number; pol?: number; kat?: number }
const Luki: React.FC<{ x: number; y: number; L: Luk[] }> = ({ x, y, L }) => (
  <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
    {L.map((l, i) => (l.r > 4 && l.gr > 5 && (l.kr ?? 1) > 0.01 ? <path key={i} d={luk(x, y, l.r, l.kat ?? 0, l.pol ?? 42)} fill="none" stroke={l.kol} strokeWidth={l.gr} strokeLinecap="round" opacity={l.kr ?? 1} /> : null))}
  </svg>
)
/** rytm diody bez ostrych błysków: pół sekundy światła w każdej pełnej sekundzie, zbocza po 0,16 s (dwie zmiany na sekundę) */
const mig = (t: number) => {
  const f = ((t % 1) + 1) % 1
  return k(f, 0, 0.16) * (1 - k(f, 0.5, 0.66))
}
/** NETWORK świeci w kolorze i z mocą m; STATUS zielony jak w gotowej drukarce */
const siecDioda = (d: Drukarka, kol: 'r' | 'y' | 'g' | null, m = 1) => {
  panel(d, ['g', null, null, null, null])
  if (kol) d.dioda('network', SWIECI[kol], m)
}
/** fale wychodzące z diody przy każdym zapaleniu: promień rośnie od r0 do r1 przez dl sekund */
const fale = (t: number, od: number, doo: number, o: { r0: number; r1: number; gr: number; kol: string; dl?: number; kat?: number; pol?: number; ile?: number; urwij?: number }): Luk[] => {
  const { r0, r1, gr, kol, dl = 1.05, kat = 0, pol = 42, ile = 3, urwij = 0.72 } = o
  const L: Luk[] = []
  for (let s = Math.ceil(od - 0.02); s < doo; s++)
    for (let i = 0; i < ile; i++) {
      const u = (t - s - 0.04 - i * 0.16) / dl
      if (u <= 0 || u >= 1) continue
      L.push({ r: lerp(r0, r1, OUT(u) * 0.5 + u * 0.5), gr: gr * (1 - k(u, urwij, 1)), kol, kat, pol: pol * lerp(1, 0.72, k(u, urwij, 1)), kr: (1 - k(t, doo - 0.14, doo)) * (1 - k(u, urwij + 0.1, 1)) })
    }
  return L
}

const ZAL_DL = 0.34
/** następna scena wchodzi falami: dwa szerokie pierścienie i za nimi pełne koło, wszystkie z punktu (x, y) px */
const falami = (a: number, xy: (t: number) => [number, number]) => (t: number) => {
  const R = 2300
  const e = (o: number) => R * Easing.inOut(Easing.poly(2.2))(clamp01((t - a - o) / ZAL_DL))
  const [w, i1, w2, i2, p] = [e(0), e(0.06), e(0.1), e(0.15), e(0.18)]
  if (p >= R * 0.9999) return null
  if (w < 1) return 'M0 0Z'
  const [x, y] = xy(a).map((v) => +v.toFixed(1))
  const kolo = (r: number, s: 0 | 1) => (r < 0.5 ? '' : `M${x - r} ${y}A${r} ${r} 0 1 ${s} ${x + r} ${y}A${r} ${r} 0 1 ${s} ${x - r} ${y}Z`)
  return `${kolo(w, 1)}${kolo(i1, 0)}${kolo(w2, 1)}${kolo(i2, 0)}${kolo(p, 1)}`
}
const PELNE = 0.18 + ZAL_DL // po tylu sekundach nowy kolor zajmuje cały kadr
const fala = (B: Budowa, od: number, xy: (t: number) => [number, number], poza: Poza, g = 0.6) => {
  B.ujecie({ od, sc: falami(od, xy), poza })
  B.dz('powietrze', od + 0.12, 0.5)
  B.dz('uderzenie', od + 0.3, g)
}

// ───────────────────────── karty ─────────────────────────

const KARTA: React.CSSProperties = { position: 'absolute', transform: 'translate(-50%,-50%)', background: '#FFFFFF', color: TUSZ, borderRadius: 26, whiteSpace: 'nowrap', fontWeight: 700, letterSpacing: '-0.02em' }
const PL = 108 // kafelek jednej litery
/** nazwa sieci w routerze i w drukarce, porównywana znak po znaku; ost = chwila, w której wielka litera wskakuje na miejsce */
const Nazwy: React.FC<{ t: number; a: number; por: number; ost: number; doo: number; x: number }> = ({ t, a, por, ost, doo, x }) => {
  const R = 'Magazyn'
  const D = 'magazyn'
  const wy = k(t, doo - 0.18, doo, IN)
  return (
    <>
      {[R, D].map((n, w) => {
        const we = k(t, a + 0.14 * w, a + 0.14 * w + 0.3, SPR)
        return (
          <div key={n} style={{ ...KARTA, left: x, top: w ? 700 : 400, padding: '22px 30px 28px', opacity: clamp01(we * 3) * (1 - wy), transform: `translate(-50%,-50%) scale(${lerp(0.8, 1, we)})` }}>
            <div style={{ fontSize: 40, lineHeight: 1.1, color: '#5B6873', marginBottom: 14 }}>{w ? 'w drukarce' : 'w routerze'}</div>
            <div style={{ display: 'flex', gap: 8 }}>
              {[...n].map((l, i) => {
                const c = por + i * 0.1
                const ok = t > c
                const zle = i === 0 && ok && t < ost
                const dr = zle && w ? 9 * drga(t, c, 8, 6) : 0
                const zm = w && i === 0 ? k(t, ost - 0.1, ost + 0.12, IO) : 0
                const tlo = zle ? CZERW : ok ? '#DDF1E4' : '#E9EEF1'
                return (
                  <div key={i} style={{ width: PL, height: 128, borderRadius: 16, overflow: 'hidden', position: 'relative', background: tlo, color: zle ? '#FFFFFF' : TUSZ, transform: `translateX(${dr}px)`, fontSize: 92, lineHeight: '122px', textAlign: 'center' }}>
                    <div style={{ position: 'absolute', left: 0, right: 0, top: 128 * zm }}>{l}</div>
                    {zm > 0 && <div style={{ position: 'absolute', left: 0, right: 0, top: 128 * (zm - 1) }}>M</div>}
                  </div>
                )
              })}
            </div>
          </div>
        )
      })}
    </>
  )
}
/** hasło (kropki) i rodzaj zabezpieczeń: dwie rzeczy do sprawdzenia, umowne karty zamiast ekranu */
const Logowanie: React.FC<{ t: number; a: number; b: number; doo: number; x: number }> = ({ t, a, b, doo, x }) => {
  const wy = k(t, doo - 0.18, doo, IN)
  const karta = (od: number, y: number, tx: string, pole: React.ReactNode) => {
    const we = k(t, od, od + 0.3, SPR)
    return (
      <div style={{ ...KARTA, left: x, top: y, width: 800, boxSizing: 'border-box', padding: '24px 36px 32px', opacity: clamp01(we * 3) * (1 - wy), transform: `translate(-50%,-50%) scale(${lerp(0.8, 1, we)})` }}>
        <div style={{ fontSize: 56, lineHeight: 1.15, marginBottom: 18 }}>{tx}</div>
        <svg width={728} height={104} viewBox="0 0 728 104" style={{ display: 'block' }}>{pole}</svg>
      </div>
    )
  }
  return (
    <>
      {karta(a - 0.04, 400, 'hasło', (
        <>
          <rect width={728} height={104} rx={18} fill="#E9EEF1" />
          {Array.from({ length: 8 }, (_, i) => <circle key={i} cx={62 + i * 62} cy={52} r={18 * k(t, a + 0.14 + i * 0.07, a + 0.28 + i * 0.07, SPR)} fill={TUSZ} />)}
        </>
      ))}
      {karta(b - 0.04, 700, 'rodzaj zabezpieczeń', (
        <>
          <rect width={728} height={104} rx={18} fill="#E9EEF1" />
          {/* tarcza z ptaszkiem */}
          <g transform="translate(62 52)" fill="none" strokeLinejoin="round" strokeLinecap="round">
            <path d="M0 -36C12 -26 22 -24 32 -24V-2C32 18 16 30 0 38C-16 30 -32 18 -32 -2V-24C-22 -24 -12 -26 0 -36Z" fill={TUSZ} />
            <path d="M-13 1L-3 12L15 -9" stroke="#FFFFFF" strokeWidth={8} pathLength={1} strokeDasharray="1 2" strokeDashoffset={1 - k(t, b + 0.3, b + 0.6)} opacity={t > b + 0.3 ? 1 : 0} />
          </g>
          {[0, 1].map((i) => <rect key={i} x={124} y={i ? 62 : 26} width={(i ? 300 : 460) * k(t, b + 0.12 + i * 0.1, b + 0.42 + i * 0.1, OUT)} height={18} rx={9} fill={i ? '#B4C0C8' : SZARE} />)}
        </>
      ))}
    </>
  )
}

// ───────────────────────── film ─────────────────────────

/** antena na złączu z tyłu; luz = ile obrotów brakuje do końca gwintu */
export const antena = (d: Drukarka, luz = 0) => {
  const A = d.op.antenaWifi
  A.visible = true
  A.position.set(ANT[0], ANT[1], ANT[2] - 0.22 * luz)
  A.rotation.z = -2 * Math.PI * luz
}
const router = (d: Drukarka, x: number, led = 1) => {
  d.dod.router.visible = true
  d.dod.router.position.set(x, 0, 4)
  d.dod.ledRouter(led)
}

const wifi = (B: Budowa): Koniec => {
  const { T, H } = B
  const z = H.z111
  const S = (n: number) => B.S(n)
  const NET = H.LED(4)
  const px = (K: Kl[], p: V3) => (t: number) => naEkran(lot(t, K), p)
  /** dioda NETWORK w makro, nad nią miejsce na łuki */
  const MAK = (t: number, az: number, d = 13): Kl => ({ t, az, el: 3, d, cel: [-5.9, 27.1, 20.4], fov: 27 })
  /** panel zsunięty w lewo, po prawej miejsce na karty */
  const LEWO = (t: number, az: number, d = 20): Kl => ({ t, az, el: 3, d, cel: [NET[0] + 0.212 * d, 25.2, 20.4], fov: 27 })
  const makro = (c: Kadr, p = {}) => ({ ...cien(c), ...p })

  // ═════ 1. Fale z diody, potem cała droga do routera: urywają się w połowie, WI-FI gaśnie w całości ═════
  const s2 = S(2)
  const lac = T(1, 'łączy')
  const GAS = T(1, 'wifi') + (z ? 0.24 : 0.34)
  const RX = 74
  const k1: Kl[] = [
    MAK(0, 18, 9),
    MAK(0.75, 8, 12),
    { t: lac - 0.06, az: 4, el: 4, d: 150, cel: [27, 21, 0], fov: 28 },
    { t: s2 + 0.3, az: -3, el: 4, d: 146, cel: [27, 21, 0], fov: 28 },
  ]
  const refW = lot(lac + 0.4, k1, { dryf: 0 })
  const GORA = 31.6 // czubek anteny: wielkie słowa stoją nad nim
  const wifiW = haslo({ tx: 'WI-FI', ref: refW, szer: 0.6, maxH: 17, gora: GORA })
  B.ujecie({
    od: 0,
    poza: (d, t) => {
      const c = lot(t, k1)
      siecDioda(d, 'r', mig(t))
      d.pokaz({ e: 'home', stan: 'idle' })
      d.etykiety({ wystaje: 1.2, druk: 'druk', ugiecie: 0.8 })
      antena(d)
      router(d, RX)
      wifiW(d, c, k(t, lac, lac + 0.14) * (1 - k(t, GAS + 0.2, GAS + 0.5)), TUSZ)
      return { kadr: c, ust: jasno({ cienR: lerp(cien(c).cienR!, 70, k(t, 0.8, lac)), cienCel: lerp3(cien(c).cienCel!, [30, 10, 0], k(t, 0.8, lac)) }) }
    },
  })
  B.N.push({
    od: 0.02,
    doo: 1.6,
    el: (t, c) => {
      const [x, y] = naEkran(c, NET)
      const u = k(t, 0.9, 1.5, IN)
      return <Luki x={x} y={y} L={[0, 1, 2].map((i) => ({ r: (190 + i * 150) * k(t, 0.06 + i * 0.16, 0.36 + i * 0.16, SPR) * (1 + 3.2 * u), gr: 84 * (1 + 1.4 * u), kol: TUSZ, kr: 1 - k(t, 1.2, 1.5) }))} />
    },
  })
  const brzeg = (c: Kadr) => Math.max(naEkran(c, [12.6, NET[1], 18])[0], naEkran(c, [12.6, NET[1], -20])[0])
  const wDrodze = (t: number, c: Kadr, x1: number, kol: string, od: number, doo: number, o: { ile?: number; doKad?: number } = {}) => {
    const [x, y] = naEkran(c, NET)
    const xd = brzeg(c)
    const [xr] = naEkran(c, [x1 - 10, NET[1], 8])
    return fale(t, od, doo, { r0: xd - x + 60, r1: lerp(xd, xr, o.doKad ?? 0.62) - x, gr: 34, kol, kat: 102, pol: 12, dl: 0.95, ile: o.ile ?? 3 }).map((l) => ({ ...l, x, y }))
  }
  B.N.push({ od: lac - 0.2, doo: s2 + 0.1, el: (t, c) => { const L = wDrodze(t, c, RX, TUSZ, lac - 0.7, s2 + 0.1); return L.length ? <Luki x={L[0].x} y={L[0].y} L={L} /> : null } })
  B.dz('powietrze', 0.2, 0.5)
  for (let i = 0; i < 3; i++) B.dz('klik', 0.2 + i * 0.16, 0.6)
  B.dz('szum', 1.1, 0.5)
  B.dz('uderzenie', lac + 0.04, 0.9)
  B.dz('lampka', GAS + 0.2, 0.7)

  // ═════ 2. NETWORK: trzy łuki to trzy etapy ═════
  const s3 = S(3)
  const net = T(2, 'sieci')
  const ETAP = [T(2, 'pokazuje') - 0.02, T(2, 'którym') - 0.06, T(2, 'etapie') + 0.02]
  const UTK = T(2, 'utknęła')
  const k2: Kl[] = [MAK(s2 - 0.1, -22, 16), MAK(net, -4, 13), MAK(UTK, 6, 12.4), MAK(s3 + 0.5, 10, 12)]
  const p2: Poza = (d, t) => {
    const c = lot(t, k2)
    const e = t < ETAP[0] ? null : t < ETAP[1] ? 'r' : t < ETAP[2] ? 'y' : t < UTK ? 'g' : 'r'
    siecDioda(d, e)
    antena(d)
    d.pokaz({ e: 'home', stan: 'idle' })
    return { kadr: c, ust: jasno(makro(c, { tlo: '#CBD5DB' })) }
  }
  fala(B, s2 - 0.04, px(k1, NET), p2, 0.4)
  B.podpis('NETWORK', NET, net - 0.2, ETAP[0] - 0.12, 430, 150)
  const KOLE = [CZERW, ZOLTE, ZIEL]
  B.N.push({
    od: ETAP[0],
    doo: s3 + 0.6,
    el: (t, c) => {
      const [x, y] = naEkran(c, NET)
      const s = k(t, UTK, UTK + 0.16)
      return <Luki x={x + 8 * drga(t, UTK, 8, 7)} y={y} L={[0, 1, 2].map((i) => ({ r: (150 + i * 124) * k(t, ETAP[i], ETAP[i] + 0.24, SPR), gr: 78, kol: i ? miesz(KOLE[i], '#A9B5BD', s) : KOLE[0], kr: 1 - k(t, s3 + 0.1, s3 + 0.4) }))} />
    },
  })
  B.napis('na którym etapie', T(2, 'którym') - 0.06, UTK - 0.08)
  B.napis('utknęła', UTK - 0.02, s3 - 0.02)
  for (const a of ETAP) B.dz('lampka', a, 0.9), B.dz('klik', a + 0.06, 0.5)
  B.dz('prasa', UTK + 0.04, 0.7)

  // ═════ 3–5. Kadr miga kolorem diody: tylko tło, łagodnie ═════
  const ciem = { r: '#A01812', y: '#CF9A00', g: '#0F7539' }
  const jas = { r: CZERW, y: ZOLTE, g: ZIEL }
  const tloM = (q: 'r' | 'y' | 'g', t: number) => miesz(ciem[q], jas[q], mig(t))
  /** scena migająca: makro diody, potem panel po lewej i karty po prawej */
  const migajaca = (n: number, kol: 'r' | 'y', spr: number) => {
    const a = S(n)
    const K: Kl[] = [MAK(a - 0.1, -16, 15), MAK(a + 1, -2, 12.6), MAK(spr - 0.25, 6, 12.2), LEWO(spr + 0.35, 10, 21), LEWO(S(n + 1) + 0.5, 18, 19)]
    const poza: Poza = (d, t) => {
      const c = lot(t, K)
      siecDioda(d, kol, mig(t))
      d.pokaz({ e: 'home', stan: 'idle' })
      antena(d)
      return { kadr: c, ust: zalane(tloM(kol, t), makro(c)) }
    }
    for (let s = Math.ceil(a); s < S(n + 1); s++) B.dz('lampka', s + 0.03, 0.55)
    return { K, poza }
  }
  // 3: czerwone miganie
  const mi3 = T(3, 'miga')
  const szu = T(3, 'szuka')
  const naz = T(3, z ? 'nazwa' : 'nazwę')
  const ess = T(3, 'sieci', 2)
  const mus = T(3, 'musi')
  const codo = T(3, 'co')
  const r3 = migajaca(3, 'r', naz - 0.3)
  fala(B, s3 + 0.02, px(k2, NET), r3.poza)
  const faleGora = (K: Kl[], od: number, doo: number, kol: string) =>
    B.N.push({ od: od - 0.1, doo, el: (t, c) => { const [x, y] = naEkran(c, NET); return <Luki x={x} y={y} L={fale(t, od, doo, { r0: 90, r1: 500, gr: 44, kol })} /> } })
  faleGora(r3.K, mi3, naz - 0.3, '#FFFFFF')
  B.podpis('miga na czerwono', NET, s3 + 0.02 + PELNE, szu - 0.12, 400, 190)
  B.napis('szuka sieci', szu - 0.02, naz - 0.24)
  B.N.push({ od: naz - 0.04, doo: S(4) + 0.02, el: (t) => <Nazwy t={t} a={naz - 0.02} por={mus} ost={codo + 0.3} doo={S(4) - 0.02} x={1300} /> })
  B.napis('nazwa sieci (ESSID)', ess - 0.04, codo - 0.1, { x: 1300, y: 130 })
  B.napis('co do litery', codo - 0.02, S(4) - 0.04, { x: 1300, y: 130 })
  B.dz('wysun', naz + 0.04, 0.6)
  B.dz('wysun', naz + 0.18, 0.5)
  B.dz('prasa', mus + 0.04, 0.8)
  for (let i = 1; i < 7; i++) B.dz('klik', mus + i * 0.1, 0.3)
  B.dz('licznik', codo + 0.28, 0.7)

  // 4: żółte miganie
  const s4 = S(4)
  const zna = T(4, 'znalazła')
  const nmo = T(4, 'nie')
  const spr4 = T(4, 'sprawdź')
  const r4 = migajaca(4, 'y', spr4)
  fala(B, s4 + 0.02, px(r3.K, NET), r4.poza)
  B.N.push({
    od: s4 + 0.3,
    doo: spr4 + 0.1,
    el: (t, c) => {
      const [x, y] = naEkran(c, NET)
      // pierwszy łuk stoi (sieć znaleziona), drugi w każdej sekundzie próbuje dojść na miejsce i spada
      const f = t % 1
      const pr = t > zna ? 0.82 * k(f, 0.04, 0.3, OUT) * (1 - k(f, 0.4, 0.62, IN)) : 0
      const gas = 1 - k(t, spr4 - 0.1, spr4 + 0.08)
      return <Luki x={x} y={y} L={[{ r: 150 * k(t, zna - 0.04, zna + 0.2, SPR), gr: 78, kol: TUSZ, kr: gas }, { r: 150 + 124 * pr, gr: 78 * k(pr, 0.02, 0.4), kol: TUSZ, kr: gas }, ...(t < zna ? fale(t, mi4(T), zna + 0.1, { r0: 90, r1: 500, gr: 44, kol: TUSZ }) : [])]} />
    },
  })
  B.podpis('miga na żółto', NET, s4 + 0.02 + PELNE, zna - 0.12, 400, 190)
  B.napis('sieć znaleziona', zna - 0.02, nmo - 0.1)
  B.napis('nie może się zalogować', nmo - 0.02, spr4 - 0.1)
  B.N.push({ od: spr4, doo: S(5) + 0.02, el: (t) => <Logowanie t={t} a={T(4, 'hasło')} b={T(4, 'rodzaj')} doo={S(5) - 0.02} x={1300} /> })
  B.dz('klik', zna + 0.1, 0.8)
  for (const s of [2, 3]) B.dz('prasa', S(4) + s + 0.6, 0.5)
  B.dz('wysun', T(4, 'hasło'), 0.6)
  for (let i = 0; i < 8; i++) B.dz('dotyk', T(4, 'hasło') + 0.2 + i * 0.07, 0.4)
  B.dz('wysun', T(4, 'rodzaj'), 0.6)
  B.dz('klik', T(4, 'rodzaj') + 0.45, 0.6)

  // 5: zielone miganie, słaby sygnał; drukarka podjeżdża do routera, antena dokręcona
  const s5 = S(5)
  const pol = T(5, 'połączona')
  const sla = T(5, 'sygnał')
  const prz = T(5, 'przysuń')
  const blz = T(5, 'routera') - 0.06
  const dok = T(5, 'dokręć')
  const ANTK = T(5, 'antenę') + 0.2
  const s6 = S(6)
  const podj = (t: number) => k(t, prz, blz, IO)
  const r5: Kl[] = [
    MAK(s5 - 0.1, -16, 15),
    MAK(T(5, 'zielono') + 0.3, -4, 12.6),
    { t: pol + 0.1, az: 3, el: 4, d: 158, cel: [30, 18, 0], fov: 28 },
    { t: dok + 0.5, az: -4, el: 4, d: 152, cel: [30, 18, 0], fov: 28 },
  ]
  const DX = 36
  const RX5 = 82
  const ruch5 = (c: Kadr, t: number): Kadr => ({ ...c, poz: [c.poz[0] - DX * podj(t), c.poz[1], c.poz[2]], cel: [c.cel[0] - DX * podj(t), c.cel[1], c.cel[2]] })
  const p5: Poza = (d, t) => {
    const c = ruch5(lot(t, r5), t)
    siecDioda(d, 'g', mig(t))
    d.pokaz({ e: 'home', stan: 'idle' })
    d.etykiety({ wystaje: 1.2, druk: 'druk', ugiecie: 0.8 })
    antena(d, 1.08)
    // router stoi w kadrze, kamera jedzie razem z drukarką
    router(d, RX5 - DX * podj(t))
    const r = k(t, pol - 0.5, pol)
    return { kadr: c, ust: zalane(tloM('g', t), { cienR: lerp(cien(c).cienR!, 70, r), cienCel: lerp3(cien(c).cienCel!, [30 - DX * podj(t), 10, 0], r) }) }
  }
  fala(B, s5 + 0.02, px(r4.K, NET), p5)
  faleGora(r5, T(5, 'miga'), pol - 0.5, '#FFFFFF')
  /** wskaźnik zasięgu między drukarką a routerem: z trzech łuków świeci tyle, ile dochodzi */
  const zasieg = (t: number, c: Kadr, xr: number, ile: number, od: number): Luk[] & { x?: number; y?: number } => {
    const [x, y] = naEkran(c, NET)
    const xd = brzeg(c)
    const [xk] = naEkran(c, [xr - 10, NET[1], 8])
    const L: Luk[] & { x?: number; y?: number } = [0, 1, 2].map((i) => {
      const on = clamp01(ile - i)
      const r = lerp(xd, xk, 0.2 + 0.3 * i) - x
      return { r: lerp(r - 30, r, k(t, od + i * 0.12, od + i * 0.12 + 0.24, SPR)), gr: lerp(20, 34, on), kol: '#FFFFFF', kr: lerp(0.32, 1, on) * k(t, od + i * 0.12, od + i * 0.12 + 0.12), kat: 97, pol: 15 }
    })
    L.x = x
    L.y = y
    return L
  }
  B.N.push({
    od: pol,
    doo: dok + 0.5,
    el: (t) => {
      const c = ruch5(lot(t, r5), t)
      const L = zasieg(t, c, RX5 - DX * podj(t), 1 + k(podj(t), 0.6, 0.95), pol)
      return <Luki x={L.x!} y={L.y!} L={L.map((l) => ({ ...l, kr: l.kr! * (1 - k(t, dok - 0.02, dok + 0.2)) }))} />
    },
  })
  B.podpis('miga na zielono', NET, s5 + 0.02 + PELNE, T(5, 'zielono') + 0.4, 400, 190)
  B.napis('połączona, słaby sygnał', sla - 0.04, prz - 0.08)
  B.napis('bliżej routera', T(5, 'bliżej') - 0.04, dok - 0.12)
  B.napis('dokręć antenę', dok + 0.3, s6 - 0.04, { x: 500, y: 900 })
  B.dz('lampka', S(5) + 0.03, 0.5)
  for (let i = 0; i < 3; i++) B.dz('klik', pol + 0.1 + i * 0.12, 0.6)
  B.dz('wysun', prz + 0.2, 0.7)
  B.dz('klik', blz, 0.9)
  const k5b: Kl[] = [
    { t: dok - 0.2, az: -132, el: 9, d: 46, cel: [-10, 24, -21], fov: 28 },
    { t: ANTK, az: -158, el: 6, d: 40, cel: [-9, 29, -21], fov: 28 },
    { t: s6 + 0.4, az: -164, el: 6, d: 39, cel: [-9, 29, -21], fov: 28 },
  ]
  const CZUB: V3 = [ANT[0], ANT[1] + 9.6, ANT[2] - 1.6]
  fala(B, dok - 0.06, (t) => naEkran(ruch5(lot(t, r5), t), NET), (d, t) => {
    const c = lot(t, k5b)
    siecDioda(d, 'g', mig(t))
    antena(d, 1.08 * (1 - k(t, dok + 0.12, ANTK, IO)))
    return { kadr: c, ust: zalane(tloM('g', t), { ...cien(c), klucz: [-30, 46, -40], podloga: false }) }
  }, 0.4)
  B.N.push({ od: ANTK - 0.06, doo: s6 + 0.5, el: (t, c) => { const [x, y] = naEkran(c, CZUB); return <Luki x={x} y={y} L={[0, 1, 2].map((i) => ({ r: (70 + i * 62) * k(t, ANTK + i * 0.1, ANTK + i * 0.1 + 0.22, SPR), gr: 38, kol: '#FFFFFF', kr: 1 - k(t, s6 - 0.04, s6 + 0.3) }))} /> } })
  B.dz('pokretlo', dok + 0.2, 0.7)
  B.dz('klik', ANTK, 0.9)
  for (let i = 1; i < 3; i++) B.dz('klik', ANTK + i * 0.1, 0.5)

  // ═════ 6. ZT231: Reset Network w menu; ZT111: komputer i kabel USB ═════
  const s7 = S(7)
  const YB = 60
  let k6: Kl[]
  let z6: V3
  if (!z) {
    const kon = T(6, 'połączenie')
    const nets = T(6, 'sieci')
    const res = T(6, 'reset')
    const TAK = T(6, 'sieci', 2) + 0.36
    const bez = T(6, 'bez')
    const lista = (x?: number) => ({ e: 'lista' as const, karta: 1, nag: 'Connection', poz: LISTA_SIEC, traf: x })
    lotMenu(
      B,
      [
        { od: s6, e: { e: 'home', stan: 'idle' } },
        { od: kon - 0.04, e: lista(), tr: nets, traf: 0, r: 3 },
        { od: nets + 0.36, e: lista(), tr: res, traf: 1, r: 2 },
        { od: res + 0.4, e: { e: 'reset' }, tr: TAK, traf: 1, r: -1 },
      ],
      s7,
      { przed: 0.02, krag: { p: CZUB, dl: 0.36 } }
    )
    B.napis('po każdej zmianie', T(6, 'po') - 0.02, kon - 0.1, { y: 34, rozm: 50 })
    B.sciezka([['Connection', kon - 0.04], ['Networks', nets - 0.06], ['Reset Network', res - 0.06]], bez - 0.14)
    // po każdym dotknięciu z ekranu wychodzą łuki
    for (const a of [nets, res, TAK]) B.N.push({ od: a, doo: a + 0.5, el: (t) => <Luki x={960} y={a === TAK ? 640 : a === res ? 480 : 420} L={[-90, 90].flatMap((kat) => [0, 1].map((i) => ({ r: lerp(330, 620 + 120 * i, k(t, a + i * 0.08, a + 0.46, OUT)), gr: 44 * (1 - k(t, a + 0.16, a + 0.48)), kol: TUSZ, kat, pol: 24, kr: 1 - k(t, a + 0.26, a + 0.5) })))} /> })
    k6 = [MAK(bez - 0.2, -14, 15), MAK(T(6, 'nic'), -3, 12.6), MAK(s7 + 0.4, 6, 12.6)]
    z6 = NET
    fala(B, bez - 0.06, () => [960, 600], (d, t) => {
      const c = lot(t, k6)
      siecDioda(d, 'r', mig(t))
      antena(d)
      d.pokaz({ e: 'home', stan: 'idle' })
      return { kadr: c, ust: jasno(makro(c, { tlo: '#CBD5DB' })) }
    }, 0.4)
    B.N.push({ od: bez + 0.2, doo: s7 + 0.4, el: (t, c) => { const [x, y] = naEkran(c, NET); return <Luki x={x} y={y} L={[0, 1, 2].map((i) => ({ r: (150 + i * 124) * k(t, bez + 0.24 + i * 0.08, bez + 0.46 + i * 0.08, SPR), gr: 78, kol: i ? '#A9B5BD' : CZERW, kr: 1 - k(t, s7, s7 + 0.3) }))} /> } })
    B.napis('bez resetu nic się nie zmieni', bez - 0.02, s7 - 0.04)
    B.dz('prasa', bez + 0.4, 0.5)
  } else {
    const kom = T(6, 'komputera')
    const nac = T(6, 'na')
    const pod = T(6, 'podłącz')
    const WT = T(6, 'kablem') + 0.02
    const MON: V3 = [-54, 0, -24]
    k6 = [
      { t: s6 - 0.1, az: -176, el: 8, d: 72, cel: [-50, 21, -20], fov: 28 },
      { t: kom, az: -168, el: 8, d: 102, cel: [-41, 17.4, -20], fov: 28 },
      { t: pod, az: -163, el: 9, d: 110, cel: [-33, 16, -20], fov: 28 },
      { t: WT + 0.1, az: -152, el: 8, d: 34, cel: [-11.5, 11.4, -23], fov: 28 },
      { t: s7 + 0.3, az: -158, el: 9, d: 44, cel: [-14, 11.6, -23], fov: 28 },
    ]
    z6 = ZL.usb
    const W6: [string, string][] = [['Nazwa sieci (ESSID)', 'Magazyn'], ['Hasło', '••••••••'], ['Rodzaj zabezpieczeń', 'jak w routerze']]
    const cz = [T(6, 'ustawienia') + 0.06, T(6, 'zmienisz') + 0.06, kom + 0.06]
    B.ujecie({
      od: s6 - 0.02,
      krag: { p: CZUB, dl: 0.36 },
      poza: (d, t) => {
        const c = lot(t, k6)
        siecDioda(d, 'r', mig(t))
        antena(d)
        const n = cz.filter((x) => t > x).length
        d.op.pokazMonitor(MON, 2.9, { tyt: 'Ustawienia sieci', w: W6.map(([a, b], i) => [a, i < n ? b : ''] as [string, string]), traf: n && t < kom + 0.6 ? n - 1 : undefined })
        const luz = 9 * (1 - k(t, WT - 0.2, WT, IN)) + 34 * (1 - k(t, pod - 0.2, WT - 0.3, OUT))
        if (t > pod - 0.2) d.dod.usb(luz, [[-18, 1.6, -44 - 0.3 * luz], [-30, 0.4, -45], [-40, 0.4, -36], [-47, 1.4, -22], [-54, 6, -18]])
        return { kadr: c, ust: jasno({ ...cien(c), klucz: [-30, 50, -44], cienR: 50, cienCel: [-28, 8, -24] }) }
      },
    })
    // fale lecą do komputera i gasną, gdy trzeba kabla
    B.N.push({ od: cz[2], doo: pod, el: (t, c) => { const [x, y] = naEkran(c, CZUB); return <Luki x={x} y={y} L={[0, 1, 2].map((i) => ({ r: (70 + i * 62) * k(t, cz[2] + i * 0.1, cz[2] + i * 0.1 + 0.22, SPR), gr: 36, kol: miesz(TUSZ, '#A9B5BD', k(t, nac, nac + 0.2)), kr: 1 - k(t, pod - 0.2, pod - 0.02) }))} /> } })
    B.napis('zmiany z komputera', T(6, 'zmienisz') - 0.04, nac - 0.1, { x: 480, y: 970 })
    B.napis('na czas konfiguracji', nac - 0.02, pod - 0.14, { x: 480, y: 970 })
    B.napis('kabel USB', WT - 0.02, s7 - 0.04)
    cz.forEach((x) => B.dz('dotyk', x, 0.8))
    B.dz('wysun', pod, 0.6)
    B.dz('wtyczka', WT, 1)
    B.dz('klik', WT + 0.02, 0.7)
  }

  // ═════ 7. Tryb chroniony: fale nie przechodzą przez kłódkę, dopóki nie ma hasła ═════
  const zab = T(7, 'zablokowane')
  const KLO = T(7, 'tryb') - 0.1
  const naj = T(7, 'najpierw')
  const OTW = T(7, 'hasło') + 0.2
  const s8 = S(8)
  const KX = 1400
  const k7: Kl[] = [
    { t: s7 - 0.1, az: -20, el: 6, d: 100, cel: [16, 15.4, -2], fov: 28 },
    { t: zab, az: -8, el: 6, d: 98, cel: [16, 15.4, -2], fov: 28 },
    { t: naj, az: 6, el: 6, d: 96, cel: [16, 15.4, -3], fov: 28 },
    { t: s8 + 0.4, az: 14, el: 7, d: 92, cel: [15, 15, -4], fov: 28 },
  ]
  const p7: Poza = (d, t) => {
    const c = lot(t, k7)
    siecDioda(d, 'r', mig(t))
    d.pokaz({ e: 'home', stan: 'idle' })
    d.etykiety({ wystaje: 1.2, druk: 'druk', ugiecie: 0.8 })
    antena(d)
    return { kadr: c, ust: jasno({ cienR: 46, cienCel: [0, 12, -4] }) }
  }
  fala(B, s7 - 0.02, px(k6, z6), p7, 0.4)
  fala(B, KLO + 0.04, () => [KX, 600], (d, t) => ({ ...p7(d, t), ust: zalane(ZOLTE, { cienR: 46, cienCel: [0, 12, -4] }) }))
  const droga7 = (t: number, c: Kadr): { x: number; y: number; L: Luk[] } => {
    const [x, y] = naEkran(c, NET)
    const xd = brzeg(c)
    const lit = (od: number, doo: number, r1: number) => fale(t, od, doo, { r0: xd - x + 40, r1, gr: 28, kol: TUSZ, kat: 102, pol: 13, dl: 0.8, ile: 2 })
    return { x, y, L: t < OTW ? lit(s7 + 0.4, OTW, KX - 290 - x) : [] }
  }
  B.N.push({ od: s7 + 0.4, doo: OTW, el: (t, c) => { const q = droga7(t, c); return <Luki {...q} /> } })
  // po otwarciu pałąka łuki idą od kłódki przez cały kadr
  B.N.push({ od: OTW, doo: s8 + 0.5, el: (t) => <Luki x={KX} y={430} L={[0, 1, 2].map((i) => ({ r: lerp(200, 1500, k(t, OTW + i * 0.12, OTW + 0.7 + i * 0.12, IN)), gr: 46, kol: '#FFFFFF', pol: 60, kr: k(t, OTW + i * 0.12, OTW + 0.1 + i * 0.12) }))} /> })
  trybChroniony(B, { od: KLO, ha: naj + 0.1, otw: OTW, doo: s8 + 0.06, x: KX, y: 610, szarpane: [T(7, 'chroniony') + 0.36] })
  B.napis('ustawienia zablokowane', zab - 0.04, KLO - 0.06, { x: KX, y: 150 })
  B.napis('tryb chroniony', T(7, 'tryb') - 0.02, naj - 0.1, { x: KX, y: 150 })
  B.napis('najpierw hasło', naj - 0.02, s8 - 0.02, { x: KX, y: 945 })
  B.dz('prasa', zab + 0.1, 0.5)

  // ═════ 8. Zielony bez migania: trzy pełne łuki, GOTOWE ═════
  const swi = T(8, 'świeci')
  const got = T(8, 'gotowe')
  const s9 = S(9)
  const GOT = got - 0.02
  const czr = T(9, 'czerwono')
  const ALA = T(9, 'świeci') + 0.04
  const mod = T(9, 'moduł')
  const zgl = T(9, 'zgłoś')
  const k8: Kl[] = [
    MAK(s8 - 0.1, 16, 15),
    MAK(swi + 0.4, 4, 12.4),
    MAK(T(8, 'miga'), -4, 12),
    { t: GOT - 0.02, az: 9, el: 5, d: 106, cel: [0, 22.4, 0], fov: 28 },
    { t: ALA, az: 4, el: 5, d: 102, cel: [0, 22.4, 0], fov: 28 },
    MAK(T(9, 'bez') + 0.16, -8, 13),
    MAK(mod - 0.3, 2, 12.4),
    { t: lerp(mod, T(9, 'uszkodzony'), 0.62), az: -132, el: 8, d: 42, cel: [-10, 23, -20], fov: 28 },
    { t: zgl + 0.3, az: -156, el: 7, d: 32, cel: [-10.6, 23.6, -21], fov: 28 },
  ]
  const gotowe = haslo({ tx: 'GOTOWE', ref: lot(GOT + 0.5, k8, { dryf: 0 }), szer: 0.74, gora: GORA })
  const p8 = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k8)
    siecDioda(d, t < ALA ? 'g' : 'r')
    d.pokaz({ e: 'home', stan: 'idle' })
    const p = bieg(t, GOT, GOT + 0.9, 12)
    d.etykiety({ posuw: p, wystaje: Math.min(10.4, -0.2 + p), druk: 'druk', ugiecie: 0.85 })
    antena(d)
    gotowe(d, c, oknoSlowa(t, GOT, ALA), '#FFFFFF', { dy: -0.8 * (1 - k(t, GOT, GOT + 0.26, OUT)) })
    return c
  }
  fala(B, s8 + 0.02, () => [KX, 430], (d, t) => { const c = p8(d, t); return { kadr: c, ust: zalane(ZIEL, cien(c)) } })
  const PUL = T(8, 'miga')
  B.N.push({
    od: s8 + 0.4,
    doo: PUL + 0.6,
    el: (t, c) => {
      const [x, y] = naEkran(c, NET)
      const u = k(t, PUL + 0.02, PUL + 0.5, IN)
      return <Luki x={x} y={y} L={[0, 1, 2].map((i) => ({ r: (150 + i * 124) * k(t, swi - 0.06 + i * 0.16, swi + 0.18 + i * 0.16, SPR) * (1 + 2.6 * u), gr: 78 * (1 + 0.8 * u), kol: '#FFFFFF', kr: 1 - k(u, 0.35, 0.9) }))} />
    },
  })
  B.podpis('świeci bez migania', NET, T(8, 'zielono') - 0.04, PUL - 0.02, 400, 190)
  for (let i = 0; i < 3; i++) B.dz('klik', swi + 0.08 + i * 0.16, 0.8)
  B.dz('lampka', swi - 0.06, 0.9)
  B.dz('uderzenie', GOT + 0.03, 1)
  B.dz('druk', GOT, 0.4, { dl: 0.9 })

  // ═════ 9. Stały czerwony: łuki spadają, moduł Wi-Fi ═════
  fala(B, ALA, px(k8, NET), (d, t) => { const c = p8(d, t); return { kadr: c, ust: zalane(CZERW, { ...cien(c), klucz: lerp3(PR, [-30, 40, -34], k(t, mod - 0.1, T(9, 'może') + 0.1)), podloga: c.poz[2] >= 0 }) } })
  B.N.push({
    od: ALA + 0.4,
    doo: mod + 0.1,
    el: (t, c) => {
      const [x, y] = naEkran(c, NET)
      // łuki próbują się ułożyć i po kolei spadają za diodę
      return <Luki x={x} y={y} L={[0, 1, 2].map((i) => { const a = T(9, 'bez') + 0.5 - i * 0.12; const u = k(t, a, a + 0.3, IN); return { r: (150 + i * 124) * k(t, czr + 0.02 + i * 0.08, czr + 0.26 + i * 0.08, SPR) * (1 - 0.9 * u), gr: 78 * (1 - 0.7 * u), kol: '#FFFFFF', kr: (1 - k(u, 0.6, 1)) * 0.96 } })} />
    },
  })
  B.napis('czerwony bez przerwy', T(9, 'bez') - 0.04, mod - 0.06)
  B.podpis('moduł Wi-Fi', ANT, T(9, 'może') - 0.02, zgl - 0.2, 470, 60)
  B.dz('lampka', ALA, 1)
  for (let i = 0; i < 3; i++) B.dz('prasa', T(9, 'bez') + 0.5 - i * 0.12 + 0.24, 0.5)
  B.dz('szum', mod, 0.5)
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: ANT })
  return q
}
const mi4 = (T: Budowa['T']) => T(4, 'miga')

export const Zt231Wifi = utworzFilm('ZT231', wifi)
export const Zt111Wifi = utworzFilm('ZT111', wifi)
