import React from 'react'
import * as THREE from 'three'
import { naEkran, type Kadr, type Ustawienia, type V3 } from '../hc100/silnik'
import { FONT, IN, IO, LEWE, OUT, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { wysun } from '../zt231/Docisk'
import { CZERW, IOQ, PR, czerwono, jasno, lerp3, lot, type Kl } from '../zt231/Film'
import { ALERTY, type StanEkranu } from './ekrany'
import { DZW_KAT, DZW_OS, EKR_Z, ET_X, GILZA, GL_OS, IX, IY, WAL, naPanelu, torKalki, type Drukarka } from './model'
import type { Poza } from './Zasoby'
import { M, NAW_KAT, ZIEL, ZOLTE, cien, haslo, oknoSlowa, panel, rozlozNa, scenaKoncowa, tylkoPustka, utworzFilm, wBok, wcis, zalane, type Budowa, type Koniec, type St, type Ujecie } from './Zestaw'

// „Head Open” na ZT610 i ZT620: głowica nie jest zamknięta do końca albo nie działa czujnik jej zamknięcia.
// Motyw: szczelina i łuk. Głowica obraca się na osi z tyłu, więc widziana z prawej otwiera się jak szczęka: szczelina jest klinem.
// Tak samo pęka kadr: na zawiasie przy prawym brzegu, a połowy obrazu rozchodzą się z lewej. Przez ten klin wchodzi kolor i każda następna scena.
// Zamyka go łuk dźwigni: rysuje się na wierzchu, dopóki dźwignia nie dojdzie do samego końca.
// Diody Head Open: STATUS czerwony, PAUSE żółty; po zamknięciu PAUSE dalej świeci, bo drukarka jest zatrzymana.
// Dźwignia siedzi na bocznej płycie głowicy (d.plytaG), więc jej oś unosi się razem z głowicą; w przekroju znika tylko płyta podstawy (d.plyta).
// Czujnika zamknięcia głowicy instrukcja nie rysuje, dlatego jest tylko schemat.

/**
 * Pomarszczona taśma, która nie przecina płyty głowicy: przy linii druku fałdy znikają (głowica trzyma tam taśmę płasko),
 * a na płycie taśma stoi tuż przed nią (tak samo w Marszczenie.tsx). zm(s, L) = 0..1 wzdłuż toru.
 */
const tasmaZm = (d: Drukarka, kat: number, zm: (s: number, L: number) => number) => {
  const T0 = torKalki(3.6, GILZA + 0.12, kat)
  const okno = (s: number) => k(s, T0.druk + 0.3, T0.druk + 1.6) * (1 - k(s, T0.L - 4, T0.L - 1))
  d.barwiaca({ kat, zm: (s) => zm(s, T0.L) * (1 - 0.94 * Math.exp(-(((s - T0.druk - 1.05) / 0.8) ** 2))), zwis: (_, s) => -0.34 * zm(s, T0.L) * okno(s) })
}
const ALERT: StanEkranu = ALERTY.headOpen
const GOTOWA: StanEkranu = { e: 'home', stan: 'idle' }
type F = (t: number) => number
const RAD = Math.PI / 180

// ───────────────────────── kadr jak szczęka ─────────────────────────

/** zawias (hx, hy) za prawym brzegiem kadru i pochylenie linii (stopnie; dodatnie = lewy koniec niżej) */
type Linia = { hx?: number; hy: number; kat: number }
/** jaka część kąta idzie na górną połowę (rusza się mniej, bo stoi na niej wielkie słowo) */
const UP = 0.32
const R = 3600
const kierunek = (l: Linia, w = 0): [number, number] => [-Math.cos((l.kat - w) * RAD), Math.sin((l.kat - w) * RAD)]
const punkt = (l: Linia, w = 0, r = R) => {
  const [a, b] = kierunek(l, w)
  return `${((l.hx ?? 1990) + a * r).toFixed(1)} ${(l.hy + b * r).toFixed(1)}`
}
/**
 * Scena rozcięta wzdłuż linii: połowy rozchylone na zawiasie o th(t) stopni i rozsunięte o prz(t) px.
 * fan(t) 0..1: widać tylko wachlarz rozwijany od linii w górę i w dół (tak wchodzi kolor).
 */
const szczeki = (q: { od: number; doo: number; poza: Poza; l: Linia; th: F; prz?: F; fan?: F }): Ujecie[] => {
  const { od, doo, poza, l, th, prz = () => 0, fan } = q
  const hx = l.hx ?? 1990
  const cala = (t: number) => (!fan || fan(t) >= 0.999) && th(t) <= 0.02 && prz(t) <= 0.5
  const pol = (zn: 1 | -1): Ujecie => ({
    od,
    doo,
    poza,
    sc: (t) => {
      if (cala(t)) return zn > 0 ? null : 'M0 0Z'
      const u = fan ? fan(t) : 1
      if (u <= 0.001) return 'M0 0Z'
      if (u < 0.999) {
        const w = 89.5 * u * zn
        return `M${hx} ${l.hy}L${punkt(l)}L${punkt(l, w / 2)}L${punkt(l, w)}Z`
      }
      return `M${hx} ${l.hy}L${punkt(l)}V${-3000 * zn}H${hx}Z`
    },
    styl: (t) => (cala(t) ? null : { transformOrigin: `${hx}px ${l.hy}px`, transform: `translateY(${(-zn * prz(t)).toFixed(1)}px) rotate(${(zn * th(t) * (zn > 0 ? UP : 1 - UP)).toFixed(3)}deg) scale(${(1 + 0.009 * Math.min(4, Math.max(0, th(t)))).toFixed(4)})` }),
  })
  return [pol(1), pol(-1)]
}
/** otwieranie na oścież od a do a + 0,42: dokładane do th i prz */
const DL_OT = 0.42
const nosc = (t: number, a: number) => ({ th: 13 * k(t, a, a + DL_OT, IN), prz: 1250 * k(t, a + 0.1, a + DL_OT, IN) })
/** drżenie szczeliny: nigdy nie stoi */
const drz = (t: number) => 0.12 * Math.sin(t * 7.3) + 0.08 * Math.sin(t * 12.7 + 1) + 0.05 * Math.sin(t * 23.1)

// ───────────────────────── szczelina i łuk w 3D ─────────────────────────

/** punkt przyczepiony do głowicy uniesionej o kąt kat (rad) */
const naGl = (p: V3, kat: number): V3 => {
  const [a, b] = [p[2] - GL_OS[0], p[1] - GL_OS[1]]
  return [p[0], GL_OS[1] + b * Math.cos(kat) + a * Math.sin(kat), GL_OS[0] + a * Math.cos(kat) - b * Math.sin(kat)]
}
/** klin między głowicą a wałkiem (widok z prawej, płaszczyzna przy prawym końcu głowicy; ZT620: x + W) */
const KLIN: [V3, V3] = [[10.4, 28.3, 11.4], [10.4, 28.62, 20.1]]
const wSwiat = (p: V3, W: number) => M(p[0] + W, p[1], p[2])
const szczelina = (B: Budowa, od: number, doo: number, kat: F, kolor: (t: number) => string) =>
  B.N.push({
    od,
    doo,
    el: (t, c) => {
      const w = kat(t)
      const P = [KLIN[0], KLIN[1], naGl(KLIN[1], w)].map((p) => naEkran(c, wSwiat(p, B.H.W)).map((v) => v.toFixed(1)).join(' '))
      return w < 0.002 ? null : (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: (od > 0 ? k(t, od, od + 0.12) : 1) * (1 - k(t, doo - 0.12, doo)) }}>
          <path d={`M${P.join('L')}Z`} fill={kolor(t)} />
        </svg>
      )
    },
  })
const R_LUK = 5.8
/** jak wysoko jest głowica (0..1) przy dźwigni w położeniu w: najpierw rusza dźwignia, potem unosi się głowica */
const uGl = (w: number) => k(w, 0.25, 1)
/** koniec dźwigni w położeniu w; gl(w) = uniesienie głowicy, razem z którą jedzie oś dźwigni */
const naLuku = (w: number, gl: F): V3 => naGl([11.95, DZW_OS[1] - R_LUK * Math.cos(w * DZW_KAT), DZW_OS[0] - R_LUK * Math.sin(w * DZW_KAT)], NAW_KAT * gl(w))
/** łuk drogi dźwigni: x(t) = położenie (1 = w górze, 0 = zablokowana), kier = 1 otwieranie, −1 zamykanie */
const luk = (B: Budowa, od: number, doo: number, x: F, kier: 1 | -1, kolor: (t: number) => string, gl: F = uGl) =>
  B.N.push({
    od,
    doo,
    el: (t, c) => {
      const px = (w: number) => naEkran(c, wSwiat(naLuku(w, gl), B.H.W))
      const sciezka = (a: number, b: number) => `M${Array.from({ length: 25 }, (_, i) => px(lerp(a, b, i / 24)).map((v) => v.toFixed(1)).join(' ')).join('L')}`
      const w = clamp01(x(t))
      const pocz = kier > 0 ? 0 : 1
      const cel = 1 - pocz
      const u = k(t, od, od + 0.3, IO)
      const [ax, ay] = px(w)
      const [bx, by] = px(w - 0.04 * kier)
      const g = Math.atan2(ay - by, ax - bx)
      const [zx, zy] = px(cel)
      const dojechal = 1 - clamp01(Math.abs(w - cel) / 0.05)
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: 1 - k(t, doo - 0.16, doo) }}>
          <path d={sciezka(pocz, lerp(pocz, cel, u))} fill="none" stroke={TUSZ} strokeWidth={20} strokeLinecap="round" />
          <path d={sciezka(pocz, lerp(pocz, cel, u))} fill="none" stroke="#FFFFFF" strokeWidth={13} strokeLinecap="round" />
          {u >= 1 && <circle cx={zx} cy={zy} r={15 + 9 * dojechal} fill={dojechal > 0.5 ? kolor(t) : '#FFFFFF'} stroke={TUSZ} strokeWidth={5} />}
          {Math.abs(w - pocz) > 0.01 && <path d={sciezka(pocz, w)} fill="none" stroke={kolor(t)} strokeWidth={13} strokeLinecap="round" />}
          {dojechal < 0.5 && u > 0.2 && (
            <g transform={`translate(${ax.toFixed(1)} ${ay.toFixed(1)}) rotate(${((g * 180) / Math.PI).toFixed(1)}) scale(${k(t, od, od + 0.2, OUT)})`}>
              <path d="M34 0L-12 -27V27Z" fill={kolor(t)} stroke={TUSZ} strokeWidth={5} strokeLinejoin="round" />
            </g>
          )}
        </svg>
      )
    },
  })

// ───────────────────────── pogięta etykieta ─────────────────────────

/** naklejka na wierzchu głowicy ma w modelu polygonOffset: patrzona z ukosa przebijała się przez taśmę jako biała kreska */
const NAKL = new WeakSet<Drukarka>()
const naklejkaPodTasma = (d: Drukarka) => {
  if (NAKL.has(d)) return
  NAKL.add(d)
  d.glowica.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined
    if (m?.polygonOffset && (o as THREE.Mesh).geometry.type === 'PlaneGeometry') m.polygonOffset = false
  })
}

const ETYK = new WeakMap<Drukarka, THREE.Mesh>()
/** zmięta etykieta leżąca na wałku pod głowicą (układ mechanizmu, szerokość jak podkład modelu); początek układu na jej środku */
const pogieta = (d: Drukarka) => {
  let m = ETYK.get(d)
  if (!m) {
    const g = new THREE.PlaneGeometry(d.SZ * 0.9, 4.0, Math.round(d.SZ * 6), 36)
    let z = 41
    const los = () => (z = (z * 16807) % 2147483647) / 2147483647
    const fa = Array.from({ length: 7 }, (_, i) => ({ a: los() * Math.PI, f: 0.2 + 0.15 * i, p: los(), h: 0.5 / (1 + 0.75 * i) }))
    const P = g.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < P.count; i++) {
      const [x, y] = [P.getX(i), P.getY(i)]
      let h = 0
      for (const q of fa) h += q.h * Math.abs(((((x * Math.cos(q.a) + y * Math.sin(q.a)) * q.f + q.p) % 1) + 1) % 1 * 2 - 1)
      P.setXYZ(i, x * 0.95 + 0.1 * Math.sin(y * 2.1), y * 0.9 + 0.1 * Math.sin(x * 1.7), h - 0.5 + 0.004 * Math.min(26, x * x) * Math.sin(y))
    }
    g.rotateX(-Math.PI / 2)
    g.computeVertexNormals()
    // nadruk: kod kreskowy i kilka wierszy
    const kp = document.createElement('canvas')
    const sz = Math.round((768 * d.SZ) / 10.2)
    kp.width = sz
    kp.height = 300
    const c = kp.getContext('2d')!
    c.fillStyle = '#F7F5EF'
    c.fillRect(0, 0, sz, 300)
    c.fillStyle = '#1A1A1A'
    let x = 60
    while (x < sz - 68) {
      const w = 4 + Math.floor(los() * 3) * 4
      c.fillRect(x, 40, w, 130)
      x += w + 4 + Math.floor(los() * 3) * 4
    }
    for (const [y, w] of [[200, 420], [238, 560]]) c.fillRect(60, y, w, 18)
    const tx = new THREE.CanvasTexture(kp)
    tx.colorSpace = THREE.SRGBColorSpace
    m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tx, roughness: 0.8, side: THREE.DoubleSide, flatShading: true }))
    m.castShadow = m.receiveShadow = true
    m.visible = false
    d.srodek.add(m)
    ETYK.set(d, m)
    const s = m
    d.poZeruj.push(() => (s.visible = false))
  }
  m.visible = true
  return m
}

// ───────────────────────── schemat czujnika ─────────────────────────

/** Schemat: czujnik ma zgłosić drukarce „zamknięta”, ale sygnał nie dochodzi i ekran dalej pokazuje „Head Open”. */
const Schemat: React.FC<{ syg: number; zly: number; stan: number; wj: number; X0: number; Y0: number }> = ({ syg, zly, stan, wj, X0, Y0 }) => {
  const s = 1
  const X = (v: number) => X0 + v * s
  const Y = (v: number) => Y0 + v * s
  const D = `M${X(0)} ${Y(-76)}V${Y(-196)}`
  const DL = 120
  const l = zly > 0.5
  return (
    <div style={{ position: 'absolute', inset: 0, transform: `translateX(${(900 * (1 - wj)).toFixed(1)}px)`, fontFamily: FONT }}>
      <div style={{ position: 'absolute', left: 1090, top: 180, width: 770, height: 740, borderRadius: 36, background: '#FFFFFF', boxShadow: '0 18px 50px rgba(20,35,48,.16)' }} />
      <div style={{ position: 'absolute', left: 1130, top: 206, fontSize: 34, fontWeight: 650, color: '#5B6B77' }}>schemat</div>
      <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
        <g strokeLinejoin="round" strokeLinecap="round">
          <path d={D} fill="none" stroke={TUSZ} strokeOpacity={0.25} strokeWidth={11 * s} />
          <path d={D} fill="none" stroke={ZIEL} strokeWidth={11 * s} strokeDasharray={`${Math.min(syg, 0.5) * DL * s} 9999`} opacity={syg > 0.005 ? 1 : 0} />
          {/* czujnik: prosta skrzynka z wiązką */}
          <rect x={X(-92)} y={Y(-72)} width={184 * s} height={144 * s} rx={22 * s} fill={l ? '#C3CBD0' : '#FFFFFF'} stroke={TUSZ} strokeWidth={9 * s} />
          <circle cx={X(-32)} cy={Y(0)} r={16 * s} fill={l ? TUSZ : ZIEL} />
          {[30, 52, 74].map((r) => (
            <path key={r} d={`M${X(-32 + r * 0.7)} ${Y(-r * 0.7)}A${r * s} ${r * s} 0 0 1 ${X(-32 + r * 0.7)} ${Y(r * 0.7)}`} fill="none" stroke={TUSZ} strokeWidth={8 * s} opacity={l ? 0.3 : 1} />
          ))}
          {zly > 0.01 && (
            <g transform={`translate(${X(0)} ${Y(0)}) scale(${zly * s})`} fill="none">
              <path d="M-56 -56L56 56M56 -56L-56 56" stroke="#FFFFFF" strokeWidth={38} />
              <path d="M-56 -56L56 56M56 -56L-56 56" stroke={CZERW} strokeWidth={24} />
            </g>
          )}
        </g>
      </svg>
      {/* ekran dotykowy drukarki: dalej „Head Open” */}
      <div style={{ position: 'absolute', left: X(0), top: Y(-354), transform: `translate(-50%,-50%) rotate(${(2.2 * stan).toFixed(2)}deg)`, width: 272, height: 316, borderRadius: 26, background: '#16181B', padding: 14, boxSizing: 'border-box' }}>
        <div style={{ width: '100%', height: '100%', borderRadius: 12, background: CZERW, color: '#FFFFFF', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14 }}>
          <div style={{ fontSize: 44, fontWeight: 760, letterSpacing: '-0.02em', whiteSpace: 'nowrap' }}>Head Open</div>
          <div style={{ fontSize: 24, fontWeight: 600, textAlign: 'center', lineHeight: 1.25, whiteSpace: 'nowrap' }}>
            Printhead is open.
            <br />
            Close the printhead.
          </div>
        </div>
      </div>
    </div>
  )
}

// ───────────────────────── film ─────────────────────────

/** przekrój: sam mechanizm na tle ścianki, bez obudowy i bez płyty podstawy, więc szczelinę widać z prawej (płyta głowicy z dźwignią zostaje) */
const przekroj = (d: Drukarka) => {
  naklejkaPodTasma(d)
  d.obudowa(false)
  d.czesci.sciana.visible = true
  d.plyta.visible = false
}

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const { LED, W } = H
  // ZT620 jest szersza: kadry ogólne z większej odległości (F), kadry na całą głowicę jeszcze dalej (Q); prawa strona jest o W dalej
  const F0 = H.z620 ? 1.13 : 1
  const Q = H.z620 ? 1.36 : 1
  const PW = W / 2
  const zle: St[] = ['r', 'y', null, null, null]
  const dobrze: St[] = ['g', null, null, null, null]
  // kolejność warstw: wyższe z leży na wierzchu
  const WR: { z: number; u: Ujecie }[] = []
  const war = (z: number, ...u: Ujecie[]) => u.forEach((x) => WR.push({ z, u: x }))
  /** wypełnienie klina kolorem; pod górną krawędzią wąski cień */
  const szpara = (od: number, doo: number, l: Linia, th: F, kolor: string) =>
    B.N.push({
      od,
      doo,
      poza: PUSTA,
      el: (t) => {
        const w = th(t)
        if (w <= 0.03) return null
        const [a, b] = [w * UP, -w * (1 - UP)]
        const klin = (p: number, q: number) => `M${l.hx ?? 1990} ${l.hy}L${punkt(l, p)}L${punkt(l, q)}Z`
        return (
          <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
            <path d={klin(a + 0.03, b - 0.03)} fill={kolor} />
            <path d={klin(a + 0.03, a - 0.22 * w)} fill="rgba(0,0,0,.28)" />
          </svg>
        )
      },
    })
  const PUSTA: Poza = () => ({ kadr: { poz: [0, 0, 100], cel: [0, 0, 0] }, ust: jasno() })
  const CIEMNY = '#7A0F0B'

  // ═════ 1. Szczelina od boku: dźwignia po łuku w dół, głowica siada na wałku; drzwi się zamykają, alarm rozchyla kadr ═════
  const ZAT = 1.0
  const ZAM = 2.3
  const ALARM = T(1, 'head') - 0.12
  const glo = T(1, 'głowica')
  const KS = glo - 0.06 // kadr rozchyla się na oścież
  const s2 = S(2)
  const L1: Linia = { hy: 500, kat: 2.2 }
  const k1: Kl[] = [
    { t: 0, az: 88, el: 2, d: 26, cel: M(6 + W, 32.3, 14.6), fov: 28 },
    { t: ZAT, az: 82, el: 4, d: 25, cel: M(6 + W, 32.2, 14.8), fov: 28 },
    { t: ZAM, az: 30, el: 10, d: 100 * F0, cel: [PW, 22, 2], fov: 28 },
    { t: ALARM + 0.1, az: -4, el: 6, d: 118 * F0, cel: [PW, 24.5, 0], fov: 28 },
    { t: KS + 0.42, az: -8, el: 6, d: 114 * F0, cel: [PW, 24.5, 0], fov: 28 },
  ]
  const s1 = haslo({ tx: 'HEAD OPEN', ref: lot(ALARM + 0.45, k1, { dryf: 0 }), szer: 0.8 })
  /** dźwignia w dół z zatrzaskiem w chwili ZAT */
  const x1: F = (t) => 1 - (0.8 * k(t, 0.15, ZAT - 0.1, IO) + 0.2 * k(t, ZAT - 0.08, ZAT, IN))
  const p1 = (kolor: 'j' | 'r'): Poza => (d, t) => {
    const c = lot(t, k1)
    naklejkaPodTasma(d)
    d.otworz(1 - k(t, ZAT + 0.12, ZAM, IOQ))
    d.plyta.visible = t >= ALARM
    d.podnies(x1(t) + 0.03 * drga(t, ZAT, 11, 10), uGl(x1(t)))
    d.barwiaca({ kat: NAW_KAT * uGl(x1(t)) })
    d.etykiety({ posuw: 0, wystaje: 0.6, druk: 'druk', ugiecie: 0.8 })
    const zl = t >= ALARM
    panel(d, zl ? zle : dobrze)
    d.pokaz(zl ? ALERT : GOTOWA)
    if (kolor === 'r') s1(d, c, oknoSlowa(t, ALARM + 0.26, KS - 0.04), '#FFFFFF', { dy: -0.8 * (1 - k(t, ALARM + 0.26, ALARM + 0.52, OUT)) })
    const p: Partial<Ustawienia> = cien(c)
    return { kadr: c, ust: kolor === 'r' ? czerwono(p) : jasno({ ...p, podloga: t > 1.2 }) }
  }
  const th1: F = (t) => (t < ALARM ? 0 : 1.7 * k(t, ALARM, ALARM + 0.12, OUT) + 0.9 * drga(t, ALARM, 5, 6) + drz(t) + nosc(t, KS).th)
  const pr1: F = (t) => nosc(t, KS).prz
  war(98, { od: 0, doo: ALARM, poza: p1('j') })
  war(97, ...szczeki({ od: ALARM, doo: ALARM + 0.3, poza: p1('j'), l: L1, th: th1 }))
  war(99, ...szczeki({ od: ALARM, doo: KS + DL_OT, poza: p1('r'), l: L1, th: th1, prz: pr1, fan: (t) => k(t, ALARM, ALARM + 0.24, IO) }))
  szpara(ALARM, KS, L1, th1, CIEMNY)
  szczelina(B, 0, 0.86, (t) => NAW_KAT * uGl(x1(t)), () => CZERW)
  luk(B, 0, ZAT + 0.34, x1, -1, (t) => (t < ZAT ? CZERW : ZIEL))
  B.dz('szum', 0.25, 0.4)
  B.dz('dzwignia', ZAT, 1)
  B.dz('uderzenie', ZAT, 0.6)
  B.dz('pokrywa', ZAT + 0.2, 0.6)
  B.dz('uderzenie', ZAM, 0.8)
  B.dz('lampka', ALARM, 0.9)
  B.dz('prasa', ALARM + 0.04, 0.7)
  B.dz('uderzenie', ALARM + 0.26, 1)
  // w klinie: dźwignia jest w dole, głowica wygląda na zamkniętą
  const kO: Kl[] = [
    { t: KS - 0.05, az: 66, el: 10, d: 60, cel: M(6 + W, 31, 11), fov: 28 },
    { t: KS + 0.6, az: 56, el: 9, d: 40, cel: M(8 + W, 31.4, 14), fov: 28 },
    { t: s2 + 0.3, az: 44, el: 8, d: 32, cel: M(8 + W, 31.2, 15.6), fov: 28 },
  ]
  const pO: Poza = (d, t) => {
    const c = lot(t, kO)
    naklejkaPodTasma(d)
    d.otworz(1)
    d.barwiaca({})
    d.etykiety({ posuw: 0, wystaje: 0.6, druk: 'druk', ugiecie: 0.8 })
    panel(d, zle)
    d.pokaz(ALERT)
    return { kadr: c, ust: jasno(cien(c)) }
  }
  war(90, { od: KS - 0.02, doo: s2 + 0.3, poza: pO })
  B.podpis('głowica zamknięta', M(6.6 + W, 29.0, 20.6), T(1, 'zamknięta') - 0.12, s2 - 0.22, 60, 260, { poza: pO })
  B.podpis('dźwignia w dole', M(11.9 + W, 33.0, 18.3), KS + 0.36, s2 - 0.22, 430, -150, { poza: pO })
  B.dz('wysun', KS + 0.14, 0.6)
  B.dz('dotyk', T(1, 'zamknięta'), 0.6)

  // ═════ 2a. Komunikat: połowy kadru zderzają się na ekranie, ale nie domykają ═════
  const glo2 = T(2, 'głowica')
  const O2 = glo2 - 0.16
  const LA: Linia = { hy: 484, kat: 1.0 }
  const ZD = s2 + 0.14
  const kE: Kl[] = [
    { t: s2, az: 6, el: 1, d: 50, cel: [0, 60, 0], fov: 28 },
    { t: O2 + DL_OT, az: -5, el: 1, d: 54, cel: [0, 60, 0], fov: 28 },
  ]
  const pE: Poza = (d, t) => {
    tylkoPustka(d)
    d.plansza(0, ALERT, [0, 60, 0], [0, 0, 0], 1.15)
    return { kadr: lot(t, kE, { dryf: 0.5 }), ust: jasno({ tlo: CZERW, podloga: false, klucz: [-14, 30, 44], cienCel: [0, 60, 0], cienR: 34 }) }
  }
  const thE: F = (t) => 13 * (1 - k(t, s2 - 0.16, ZD, IN)) + (t > ZD ? 1.1 + 1.2 * Math.abs(drga(t, ZD, 2.6, 5)) + 0.8 * drz(t) : 1.1) + nosc(t, O2).th
  const prE: F = (t) => 1250 * (1 - k(t, s2 - 0.16, ZD, IN)) + nosc(t, O2).prz
  war(95, ...szczeki({ od: s2 - 0.16, doo: O2 + DL_OT, poza: pE, l: LA, th: thE, prz: prE }))
  szpara(ZD - 0.02, O2, LA, thE, CIEMNY)
  B.dz('uderzenie', ZD, 1)
  B.dz('dotyk', T(2, 'komunikat') + 0.1, 0.6)

  // ═════ 2b. Otwarta: między głowicą a wałkiem jest klin ═════
  const otw = T(2, 'otwarta')
  const sta = T(2, 'status')
  const pau = T(2, 'pauza')
  const O3 = sta - 0.32
  const s3 = S(3)
  const k2: Kl[] = [
    { t: O2, az: 78, el: 5, d: 31, cel: M(6 + W, 31.4, 14.4), fov: 28 },
    { t: otw + 0.1, az: 88, el: 2, d: 26, cel: M(6 + W, 31.9, 15.2), fov: 28 },
    { t: O3 + DL_OT, az: 90, el: 2, d: 24.5, cel: M(6 + W, 31.8, 15.4), fov: 28 },
  ]
  const x2: F = (t) => 0.16 + 0.84 * k(t, glo2 + 0.2, otw + 0.12, IO) + 0.05 * drga(t, otw + 0.12, 5, 7)
  const p2: Poza = (d, t) => {
    const c = lot(t, k2)
    przekroj(d)
    const x = x2(t)
    d.podnies(x, x)
    d.barwiaca({ kat: NAW_KAT * x })
    d.etykiety({ posuw: 0, wystaje: 0.6, druk: 'druk', ugiecie: 0.8 })
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
  }
  const L2: Linia = { hy: 560, kat: -1.5 }
  war(85, ...szczeki({ od: O2 - 0.02, doo: O3 + DL_OT, poza: p2, l: L2, th: (t) => nosc(t, O3).th, prz: (t) => nosc(t, O3).prz }))
  szczelina(B, O2 + 0.3, O3 + 0.02, (t) => NAW_KAT * x2(t), () => CZERW)
  B.napis('głowica otwarta', otw - 0.12, O3 - 0.04, { y: 930 })
  B.dz('dzwignia', glo2 + 0.36, 0.6)
  B.dz('prasa', otw + 0.1, 0.6)

  // ═════ 2c. Diody i ekran na panelu ═════
  const PL: V3 = naPanelu(-9.0, 28.5, EKR_Z)
  const kP: Kl[] = [
    { t: O3, az: -22, el: 6, d: 33, cel: PL, fov: 27 },
    { t: sta + 0.3, az: -10, el: 4, d: 27, cel: PL, fov: 27 },
    { t: s3 + DL_OT, az: 3, el: 4, d: 23, cel: naPanelu(-9.3, 28.7, EKR_Z), fov: 27 },
  ]
  const pP: Poza = (d, t) => {
    const c = lot(t, kP)
    d.barwiaca({})
    panel(d, zle)
    d.pokaz(ALERT)
    return { kadr: c, ust: czerwono({ ...cien(c), podloga: false }) }
  }
  const O4 = s3 - 0.1
  const L3: Linia = { hy: 470, kat: 2.5 }
  war(80, ...szczeki({ od: O3 - 0.02, doo: O4 + DL_OT, poza: pP, l: L3, th: (t) => nosc(t, O4).th, prz: (t) => nosc(t, O4).prz }))
  B.podpis('STATUS', naPanelu(IX[0] - 0.42, IY, EKR_Z), sta + 0.1, s3 - 0.24, -400, -40, { poza: pP })
  B.podpis('PAUSE', naPanelu(IX[1], IY + 0.42, EKR_Z), pau - 0.02, s3 - 0.24, 190, -190, { poza: pP })
  B.dz('wysun', O3 + 0.16, 0.5)
  B.dz('lampka', sta, 0.8)
  B.dz('lampka', pau, 0.8)

  // ═════ 3. Pokrywa, dźwignia po łuku w górę; żółty: głowica może być gorąca ═════
  const pdn = T(3, 'podnieś')
  const obr = T(3, 'obróć')
  const gory = T(3, 'góry')
  const uwa = T(3, 'uważaj')
  const s4 = S(4)
  const O5 = s4 - 0.12
  const k3: Kl[] = [
    { t: O4, az: 24, el: 10, d: 116 * F0, cel: [1 + PW, 24, 0], fov: 28 },
    { t: pdn + 0.6, az: 40, el: 13, d: 92 * F0, cel: [3 + PW, 26, 2], fov: 28 },
    { t: obr + 0.2, az: 62, el: 9, d: 44, cel: M(9 + W, 32, 13), fov: 28 },
    { t: gory + 0.25, az: 66, el: 7, d: 35, cel: M(9 + W, 32.6, 14), fov: 28 },
    { t: uwa + 0.35, az: 44, el: 6, d: 38 * F0, cel: M(6 + PW, 31.4, 16), fov: 28 },
    { t: O5 + DL_OT, az: 24, el: 3, d: 30 * Q, cel: M(4.6 + PW, 30.8, 18), fov: 28 },
  ]
  const ETC: V3 = [ET_X + (10.2 + (H.z620 ? 6.6 : 0)) / 2, WAL.y + WAL.r + 0.48, 18.9]
  const x3: F = (t) => k(t, obr + 0.1, gory + 0.22, IO)
  const p3 = (kolor: 'j' | 'y'): Poza => (d, t) => {
    const c = lot(t, k3)
    naklejkaPodTasma(d)
    d.otworz(k(t, pdn - 0.05, pdn + 0.62, IOQ))
    const [dz, gl] = [x3(t), uGl(x3(t))]
    d.podnies(dz + 0.03 * drga(t, gory + 0.22, 6, 8), gl)
    tasmaZm(d, NAW_KAT * gl, () => 1)
    d.etykiety({ posuw: 0, wystaje: 0.6, druk: 'druk', ugiecie: 0.8 })
    // pogięta etykieta leży pod głowicą; dopóki głowica jest zamknięta, jest ściśnięta na płasko
    if (gl > 0.05) {
      const m = pogieta(d)
      m.position.set(ETC[0], lerp(WAL.y + WAL.r + 0.1, ETC[1], gl), ETC[2])
      m.rotation.set(0, 0.1, 0)
      m.scale.y = lerp(0.1, 1, gl)
    }
    panel(d, zle)
    d.pokaz(ALERT)
    const p = cien(c)
    return { kadr: c, ust: kolor === 'y' ? zalane(ZOLTE, p) : jasno(p) }
  }
  const L4: Linia = { hy: 540, kat: 1.2 }
  const th3: F = (t) => nosc(t, O5).th
  const pr3: F = (t) => nosc(t, O5).prz
  war(70, { od: O4 - 0.02, doo: uwa + 0.3, poza: p3('j') })
  war(71, ...szczeki({ od: uwa - 0.04, doo: O5 + DL_OT, poza: p3('y'), l: L4, th: th3, prz: pr3, fan: (t) => k(t, uwa - 0.04, uwa + 0.22, IO) }))
  luk(B, obr - 0.12, uwa - 0.06, x3, 1, () => ZOLTE)
  B.napis('dźwignia do góry', T(3, 'dźwignię') - 0.05, uwa - 0.12)
  B.napis('głowica może być gorąca', T(3, 'głowica') - 0.1, O5 - 0.06)
  B.dz('wysun', O4 + 0.16, 0.5)
  B.dz('pokrywa', pdn + 0.1, 0.8)
  B.dz('dzwignia', gory + 0.2, 0.9)
  B.dz('uderzenie', uwa + 0.02, 0.7)
  B.dz('syk', uwa + 0.2, 0.45)

  // ═════ 4. Pod głowicą: pogięta etykieta wychodzi, zmarszczki na taśmie znikają ═════
  const nic = T(4, 'nic')
  const wyj = T(4, 'wyjmij')
  const wyg = T(4, 'wygładź')
  const tas = T(4, 'taśmę')
  const s5 = S(5)
  const O6 = s5 - 0.12
  const k4: Kl[] = [
    { t: O5, az: 26, el: 3, d: 25 * Q, cel: M(4 + PW, 30.0, 18.6), fov: 30 },
    { t: nic + 0.1, az: 8, el: 5, d: 18 * Q, cel: M(4 + PW, 29.7, 19), fov: 30 },
    { t: wyj, az: 12, el: 9, d: 19 * Q, cel: M(4 + PW, 29.8, 19), fov: 30 },
    { t: wyj + 0.9, az: 6, el: 11, d: 25 * Q, cel: M(4 + PW, 31.0, 19), fov: 30 },
    { t: wyg + 0.1, az: 10, el: 6, d: 27 * Q, cel: M(4 + PW, 33.6, 18.6), fov: 30 },
    { t: O6 + DL_OT, az: 24, el: 7, d: 30 * Q, cel: M(4.6 + PW, 33.2, 17.6), fov: 30 },
  ]
  const p4: Poza = (d, t) => {
    const c = lot(t, k4)
    naklejkaPodTasma(d)
    d.otworz(1)
    d.podnies(1, 1)
    panel(d, zle)
    d.pokaz(ALERT)
    d.etykiety({ posuw: 0, wystaje: 0.6, druk: 'druk', ugiecie: 0.8 })
    // zmarszczki znikają od góry w dół, za ręcznym wygładzeniem
    const fr = lerp(-4, 34, k(t, wyg, tas + 0.5, IO))
    tasmaZm(d, NAW_KAT, (s, L) => (t < wyg ? 1 : fr > 33 ? 0 : 1 - k(fr - (L - s), 0, 4)))
    if (t < wyj + 1.0) {
      const m = pogieta(d)
      const u = k(t, wyj - 0.02, wyj + 0.95, IOQ)
      m.position.set(ETC[0] - 2.5 * u * u, ETC[1] + 0.7 * Math.sin(Math.PI * Math.min(1, u * 1.2)) - 7 * u * u, ETC[2] + 17 * u)
      m.rotation.set(0.7 * u, 0.1 - 0.4 * u, 0.25 * u)
      m.scale.y = 1
    }
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
  }
  const L5: Linia = { hy: 520, kat: -1.2 }
  war(60, ...szczeki({ od: O5 - 0.02, doo: O6 + DL_OT, poza: p4, l: L5, th: (t) => nosc(t, O6).th, prz: (t) => nosc(t, O6).prz }))
  B.podpis('pogięta etykieta', M(ETC[0] + 2.4, ETC[1] + 0.32, ETC[2] + 1.5), nic - 0.06, wyj - 0.06, 230, 300, { poza: p4 })
  B.napis('sprawdź pod głowicą', T(4, 'sprawdź') - 0.02, wyj - 0.1)
  B.napis('taśma bez zmarszczek', tas - 0.12, O6 - 0.04)
  B.dz('szum', O5 + 0.1, 0.5)
  B.dz('marszcz', wyj + 0.1, 0.8)
  B.dz('wysun', wyj + 0.35, 0.5)
  B.dz('napiecie', tas + 0.2, 0.7)

  // ═════ 5. Dźwignia w dół: klin prawie znika, ale dopiero koniec łuku go zamyka ═════
  const opu = T(5, 'obróć')
  const dol = T(5, 'dół')
  const kon = T(5, 'końca')
  const ZAB = kon + 0.36
  const O7 = 26.12 // panel wchodzi chwilę przed mocnym wejściem muzyki (26,5 s)
  const k5: Kl[] = [
    { t: O6, az: 72, el: 6, d: 34, cel: M(7 + W, 32.4, 13.6), fov: 28 },
    { t: opu + 0.1, az: 86, el: 3, d: 27, cel: M(7 + W, 32.0, 14.6), fov: 28 },
    { t: ZAB - 0.05, az: 90, el: 2, d: 23.5, cel: M(7 + W, 31.7, 15.2), fov: 28 },
    { t: ZAB + 0.22, az: 74, el: 6, d: 66 * F0, cel: M(3 + PW, 31.6, 4), fov: 28 },
    { t: O7 + DL_OT, az: 68, el: 6, d: 63 * F0, cel: M(3 + PW, 31.6, 4), fov: 28 },
  ]
  /** położenie dźwigni: najpierw prawie do końca, chwila oporu, potem ostatni odcinek łuku i zatrzask */
  const x5: F = (t) => (t < ZAB - 0.34 ? lerp(1, 0.24, k(t, opu + 0.05, dol + 0.35, IO)) - 0.02 * Math.sin(t * 9) * k(t, dol + 0.3, dol + 0.4) : lerp(0.24, 0, k(t, ZAB - 0.34, ZAB, IN)))
  /** głowica siada na wałku dopiero z ostatnim odcinkiem */
  const g5w: F = (w) => 0.9 * k(w, 0.22, 1, (v) => v) + 0.1 * k(w, 0.02, 0.24)
  const g5: F = (t) => g5w(x5(t))
  const s5w = haslo({ tx: 'ZABLOKOWANA', ref: lot(ZAB + 0.55, k5, { dryf: 0 }), szer: 0.8, gl: 26, maxH: 9 })
  const p5: Poza = (d, t) => {
    const c = lot(t, k5)
    // zatrzask wstrząsa kadrem
    const ws = 0.22 * drga(t, ZAB, 9, 9)
    const kadr: Kadr = { ...c, poz: [c.poz[0], c.poz[1] + ws, c.poz[2]], cel: [c.cel[0], c.cel[1] + ws, c.cel[2]] }
    przekroj(d)
    const gl = g5(t)
    d.podnies(x5(t) + 0.03 * drga(t, ZAB, 11, 10), gl)
    d.barwiaca({ kat: NAW_KAT * gl })
    d.etykiety({ posuw: 0, wystaje: 0.6, druk: 'druk', ugiecie: 0.8 })
    s5w(d, kadr, oknoSlowa(t, ZAB + 0.2, O7 - 0.06), ZIEL, { dy: -0.6 * (1 - k(t, ZAB + 0.2, ZAB + 0.46, OUT)) })
    return { kadr, ust: jasno({ ...cien(c), podloga: false }) }
  }
  const L6: Linia = { hy: 560, kat: 1.8 }
  war(50, ...szczeki({ od: O6 - 0.02, doo: O7 + DL_OT, poza: p5, l: L6, th: (t) => nosc(t, O7).th, prz: (t) => nosc(t, O7).prz }))
  szczelina(B, O6 + 0.34, ZAB + 0.02, (t) => NAW_KAT * g5(t), () => CZERW)
  luk(B, O6 + 0.4, ZAB + 0.24, x5, -1, (t) => (t < ZAB - 0.02 ? CZERW : ZIEL), g5w)
  B.napis('dźwignia w dół', T(5, 'dźwignię') - 0.05, T(5, 'do') - 0.12)
  B.napis('do samego końca', T(5, 'do') - 0.04, ZAB + 0.04)
  B.dz('szum', O6 + 0.14, 0.45)
  B.dz('dzwignia', dol + 0.3, 0.6)
  B.dz('dzwignia', ZAB, 1)
  B.dz('uderzenie', ZAB, 1)

  // ═════ 6. Zielono na wejściu muzyki (26,5 s), PAUSE, drukarka rusza ═════
  const MOC = 26.5
  const pa6 = T(6, 'pauzę')
  const dru = T(6, 'drukuj')
  const s7 = S(7)
  const NAW7 = s7 + 0.26 // błąd wraca
  const zni = T(7, 'znika')
  const O8 = T(7, 'nie', 2) - 0.2
  const PK: V3 = naPanelu(-9.0, 23.6, EKR_Z)
  const k6: Kl[] = [
    { t: O7, az: -20, el: 6, d: 48, cel: PK, fov: 27 },
    { t: MOC + 0.1, az: -12, el: 5, d: 44, cel: PK, fov: 27 },
    { t: pa6, az: -4, el: 5, d: 40, cel: naPanelu(-9.0, 21.6, EKR_Z), fov: 27 },
    { t: dru + 0.08, az: 10, el: 6, d: 118 * F0, cel: [PW, 24.5, 0], fov: 28 },
    { t: NAW7, az: 4, el: 6, d: 114 * F0, cel: [PW, 24.5, 0], fov: 28 },
    { t: NAW7 + 0.24, az: 1, el: 6, d: 108 * F0, cel: [PW - 0.6, 24.8, 1], fov: 28 },
    { t: zni + 0.12, az: -9, el: 4, d: 34, cel: naPanelu(-8.6, 25.6, EKR_Z), fov: 27 },
    { t: O8 + DL_OT, az: -5, el: 4, d: 30, cel: naPanelu(-8.6, 25.6, EKR_Z), fov: 27 },
  ]
  const s6w = haslo({ tx: 'DRUKUJE', ref: lot(NAW7 - 0.5, k6, { dryf: 0 }), szer: 0.74 })
  const p6 = (kolor: 'j' | 'g' | 'r'): Poza => (d, t) => {
    const c = lot(t, k6)
    const blad = t >= NAW7
    const ok = t >= MOC - 0.04
    panel(d, blad || !ok ? zle : t < pa6 + 0.04 ? ['g', 'y', null, null, null] : dobrze)
    d.pokaz(blad || !ok ? ALERT : GOTOWA)
    d.wcisnij(0, wcis(t, pa6))
    const p = wysun(t, dru - 0.05, NAW7 - 0.02, 14)
    d.barwiaca({ posuw: p })
    d.etykiety({ posuw: p, wystaje: Math.min(15, 0.6 + p), druk: 'druk', ugiecie: 0.85 })
    if (kolor === 'g') s6w(d, c, oknoSlowa(t, dru + 0.1, NAW7 - 0.02), '#FFFFFF', { dy: -0.8 * (1 - k(t, dru + 0.1, dru + 0.34, OUT)) })
    const q = cien(c)
    return { kadr: c, ust: kolor === 'j' ? jasno(q) : kolor === 'g' ? zalane(ZIEL, q) : czerwono(q) }
  }
  const L7: Linia = { hy: 536, kat: 2.2 }
  war(45, { od: O7 - 0.02, doo: MOC + 0.4, poza: p6('j') })
  war(46, { od: MOC - 0.1, doo: NAW7 + 0.3, krag: { p: LED(0), dl: 0.34 }, poza: p6('g') })
  const th7: F = (t) => (t < NAW7 ? 0 : 1.7 * k(t, NAW7, NAW7 + 0.12, OUT) + 0.8 * drga(t, NAW7, 5, 6) + drz(t) + nosc(t, O8).th)
  war(47, ...szczeki({ od: NAW7, doo: O8 + DL_OT, poza: p6('r'), l: L7, th: th7, prz: (t) => nosc(t, O8).prz, fan: (t) => k(t, NAW7, NAW7 + 0.24, IO) }))
  szpara(NAW7, O8, L7, th7, CIEMNY)
  B.napis('komunikat zniknął', T(6, 'zniknął') - 0.05, T(6, 'naciśnij') - 0.05, { x: 365, y: 400, rozm: 56 })
  B.podpis('PAUSE', [H.GUZ(0)[0] - 0.86, H.GUZ(0)[1] - 0.5, H.GUZ(0)[2]], T(6, 'naciśnij') - 0.02, pa6 + 0.26, -330, -60, { poza: p6('g') })
  B.dz('wysun', O7 + 0.16, 0.5)
  B.dz('lampka', MOC, 1)
  B.dz('uderzenie', MOC, 0.7)
  B.dz('guziki', pa6, 1)
  B.dz('uderzenie', dru + 0.12, 0.8)
  B.dz('druk', dru, 0.4, { dl: NAW7 - dru - 0.04 })
  B.dz('lampka', NAW7, 0.9)
  B.dz('prasa', NAW7 + 0.04, 0.8)

  // ═════ 7. Głowica zamknięta, a ekran dalej „Head Open”: nie działa czujnik (schemat) ═════
  const czu = T(7, 'czujnik')
  const s8 = S(8)
  const O9 = s8 - 0.06
  const k7: Kl[] = [
    { t: O8, az: 58, el: 10, d: 58, cel: M(6 + W, 31, 12), fov: 28 },
    { t: czu, az: 50, el: 9, d: 46, cel: M(6 + W, 31, 14.6), fov: 28 },
    { t: O9 + DL_OT, az: 42, el: 8, d: 42, cel: M(5.6 + W, 31, 15.4), fov: 28 },
  ]
  const p7: Poza = (d, t) => {
    const c = wBok(lot(t, k7), -0.24)
    d.obudowa(false)
    d.czesci.sciana.visible = true
    d.barwiaca({})
    d.etykiety({ posuw: 0, wystaje: 0.6, druk: 'druk', ugiecie: 0.8 })
    d.rolka.visible = d.wieszak.visible = false
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
  }
  const L8: Linia = { hy: 540, kat: 1.4 }
  war(35, ...szczeki({ od: O8 - 0.02, doo: O9 + DL_OT, poza: p7, l: L8, th: (t) => nosc(t, O9).th, prz: (t) => nosc(t, O9).prz }))
  const KON7 = O9 - 0.02
  B.N.push({
    od: O8 + 0.2,
    doo: O9 + 0.08,
    poza: PUSTA,
    el: (t) => <Schemat X0={1475} Y0={730} syg={k(t, O8 + 0.6, czu, (v) => v)} zly={k(t, czu + 0.04, czu + 0.3, OUT)} stan={drga(t, czu + 0.1, 3, 6)} wj={k(t, O8 + 0.2, O8 + 0.6, OUT) * (1 - k(t, O9 - 0.22, O9 + 0.06, IN))} />,
  })
  B.podpis('głowica zamknięta', M(6.6 + W, 29.0, 20.6), O8 + 0.42, KON7 - 0.16, 170, 270, { poza: p7 })
  const plytka = (tx: string, x: number, y: number, od: number, doo: number, o: { tlo?: string; rozm?: number; kol?: string } = {}) =>
    B.N.push({
      od,
      doo: doo + 0.14,
      poza: PUSTA,
      el: (t) => (
        <div style={{ position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) scale(${lerp(0.75, 1, k(t, od, od + 0.24, OUT))})`, opacity: k(t, od, od + 0.12) * (1 - k(t, doo, doo + 0.14, IN)), fontFamily: FONT, background: o.tlo ?? '#FFFFFF', color: o.kol ?? TUSZ, borderRadius: 18, padding: '10px 30px 14px', fontSize: o.rozm ?? 56, fontWeight: 700, letterSpacing: '-0.022em', lineHeight: 1.1, whiteSpace: 'pre' }}>{tx}</div>
      ),
    })
  plytka('czujnik zamknięcia głowicy', 1475, 866, czu - 0.04, O9 - 0.3, { rozm: 48, tlo: '#E4EAEE' })
  B.dz('wysun', O8 + 0.16, 0.5)
  B.dz('dotyk', O8 + 0.5, 0.5)
  B.dz('uderzenie', czu + 0.06, 0.8)
  B.dz('lampka', czu + 0.12, 0.6)
  B.dz('szum', O9 - 0.1, 0.35)

  // ═════ 8. Naprawa: drukarka rozłożona na części składa się do planszy serwisu ═════
  const zgl = T(8, 'zgłoś')
  const k8: Kl[] = [
    { t: O9, az: 34, el: 12, d: 178 * F0, cel: [PW, 19, 2], fov: 27 },
    { t: O9 + 0.7, az: 22, el: 11, d: 168 * F0, cel: [PW, 20, 2], fov: 27 },
    { t: zgl - 0.26, az: 4, el: 8, d: 134 * F0, cel: [PW, 21.5, 0], fov: 27 },
    { t: zgl + 0.4, az: 0, el: 7, d: 126 * F0, cel: [PW, 21.5, 0], fov: 27 },
  ]
  const p8: Poza = (d, t) => {
    panel(d, zle)
    d.pokaz(ALERT)
    rozlozNa(d, t, O9 - 1.2, zgl - 0.24, 0.86)
    d.etykiety({ posuw: 0, wystaje: 0.4, druk: 'druk' })
    d.barwiaca({})
    const c = lot(t, k8)
    return { kadr: c, ust: jasno({ ...cien(c), klucz: lerp3(PR, LEWE, k(t, zgl - 0.6, zgl)) }) }
  }
  const KONIEC = zgl - 0.2
  war(30, { od: O9 - 0.02, doo: KONIEC, poza: p8 })
  B.napis('czujnik wymienia serwis', T(8, 'wymienisz') - 0.1, zgl - 0.42)
  B.dz('szum', O9 + 0.1, 0.5)
  B.dz('uderzenie', zgl - 0.28, 0.8)

  WR.sort((a, b) => a.z - b.z).forEach((x) => B.ujecie(x.u))
  const q = { zgl, ad: T(8, 'serwis'), li: T(8, 'link') }
  scenaKoncowa(B, { ...q, p: H.EKR, reszta: (d) => d.barwiaca({}) })
  // plansza końcowa też wchodzi przez rozchylony kadr
  const plansza = B.U[B.U.length - 1]
  plansza.krag = undefined
  plansza.od = KONIEC - 0.02
  szczeki({ od: KONIEC, doo: KONIEC + DL_OT, poza: p8, l: { hy: 520, kat: 1.5 }, th: (t) => nosc(t, KONIEC).th, prz: (t) => nosc(t, KONIEC).prz }).forEach((u) => B.ujecie(u))
  return q
}

export const Zt610HeadOpen = utworzFilm('ZT610', film)
export const Zt620HeadOpen = utworzFilm('ZT620', film)
