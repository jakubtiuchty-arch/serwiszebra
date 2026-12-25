import React from 'react'
import { Easing } from 'remotion'
import * as THREE from 'three'
import { naEkran, type Kadr } from '../hc100/silnik'
import { IN, IO, OUT, TUSZ, drga, impuls, k, lerp } from '../hc100/wspolne'
import { azDo, wysun } from './Docisk'
import { CZERW, IOQ, jasno, lot, type Kl } from './Film'
import { DROGA, ET_X, PODKLAD, POKR, SKOK, SZER, WALEK, tor, type Drukarka } from './model'
import { GORA200, GOTOWA, RDY, bezObudowy } from './Zestaw200'
import { ZIEL, ZOLTE, cien, haslo, miesz, oknoSlowa, panel, scenaKoncowa, utworzFilm, zalane, type Budowa, type Haslo, type Koniec, type Ujecie } from './Zestaw'
import type { Poza } from './Zasoby'

// ZT220 i ZT230: etykiety uciekają na bok. Diody nie pokazują błędu: STATUS świeci na zielono, żółty kadr to samo ostrzeżenie filmu.
// Motyw: zjazd w bok i prowadnica. Za drukarką stoi pas etykiet z linią, przy której ma iść jego lewa krawędź. Pas zjeżdża z linii razem z etykietami
// w drukarce i z wielkim słowem, które na nim leży. Sceny też zsuwają się w bok: nową wpycha prowadnica, a szczelina zamyka się z kliknięciem.
// Po naprawie pas, słowo i etykiety stoją równo, a prowadnica tylko dotyka krawędzi.

type F = (t: number) => number
const SZYB = Easing.bezier(0.55, 0, 0.2, 1)
const STAL = '#2F3B46'
const ZLOTO = '#F3B21A' // prowadnica rolki ma taki kolor

// ───────────────────────── pas za drukarką ─────────────────────────

const POL = 750 // połowa szerokości pasa (px)
const LINIA = 960 - POL // tu ma iść lewa krawędź pasa
type Barwy = { pas: string; brzeg: string; linia: string }
const JASNY: Barwy = { pas: '#FBFCFC', brzeg: PODKLAD, linia: '#8E9CA6' }
const ZOLTY: Barwy = { pas: '#FFD257', brzeg: '#DE9A00', linia: TUSZ }
const ZIELONY: Barwy = { pas: '#2DB768', brzeg: '#0D7A3A', linia: '#FFFFFF' }
type Tlo = { m: THREE.Mesh; u: Record<'uP' | 'uG', { value: THREE.Vector4 }> & Record<'cB' | 'cM' | 'cL', { value: THREE.Color }> & { uR: { value: THREE.Vector2 } } }
const TLA = new WeakMap<Drukarka, Tlo>()
/** pas etykiet na całą wysokość kadru: x = zjazd z linii (px), kat = skręt (stopnie), g = odstęp prowadnicy od prawej krawędzi pasa stojącego równo (px; brak = nie ma jej) */
const pas = (d: Drukarka, x: number, b: Barwy, o: { kat?: number; g?: number; linia?: number } = {}) => {
  let q = TLA.get(d)
  if (!q) {
    const u = { uP: { value: new THREE.Vector4() }, uG: { value: new THREE.Vector4() }, cB: { value: new THREE.Color() }, cM: { value: new THREE.Color() }, cL: { value: new THREE.Color() }, uR: { value: new THREE.Vector2(1920, 1080) } }
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShaderMaterial({
        uniforms: { ...u, cG: { value: new THREE.Color(STAL) }, cZ: { value: new THREE.Color(ZLOTO) } },
        vertexShader: 'void main(){ gl_Position = vec4(position.xy * 2., .99999, 1.); }',
        fragmentShader: `uniform vec4 uP; uniform vec4 uG; uniform vec3 cB; uniform vec3 cM; uniform vec3 cL; uniform vec3 cG; uniform vec3 cZ; uniform vec2 uR;
          void main(){
            float sk = 1920. / uR.x;
            vec2 p = gl_FragCoord.xy * sk;
            float a = .7 * sk;
            float s = abs((p.x - uP.x) * uP.w + (540. - p.y) * uP.z); // odległość od osi pasa
            float al = 1. - smoothstep(uP.y - a, uP.y + a, s);
            vec3 c = mix(cM, cB, 1. - smoothstep(uP.y - 24. - a, uP.y - 24. + a, s));
            float g = smoothstep(uG.x - a, uG.x + a, p.x) * (1. - smoothstep(uG.x + 58. - a, uG.x + 58. + a, p.x));
            c = mix(c, mix(cZ, cG, smoothstep(uG.x + 14. - a, uG.x + 14. + a, p.x)), g);
            al = max(al, g);
            float li = uG.z < .1 ? 0. : 1. - smoothstep(uG.z - a, uG.z + a, abs(p.x - uG.y));
            c = mix(c, cL, li);
            al = max(al, li);
            if (al < .002) discard;
            gl_FragColor = vec4(c, al);
          }`,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      })
    )
    m.frustumCulled = false
    m.renderOrder = -6
    m.visible = false
    m.onBeforeRender = (r) => {
      const c = r.getRenderTarget()
      if (c) u.uR.value.set(c.width, c.height)
    }
    d.g.add(m)
    d.poZeruj.push(() => (m.visible = false))
    TLA.set(d, (q = { m, u }))
  }
  const { kat = 0, g, linia = 5 } = o
  const r = (kat * Math.PI) / 180
  q.m.visible = true
  q.u.uP.value.set(960 + x, POL, Math.sin(r), Math.cos(r))
  q.u.uG.value.set(g === undefined ? 5000 : 960 + POL + g, LINIA, linia, 0)
  q.u.cB.value.set(b.pas)
  q.u.cM.value.set(b.brzeg)
  q.u.cL.value.set(b.linia)
}
/** wielkie słowo leżące na pasie: dx = zjazd razem z pasem (px) */
const naPasie = (q: Haslo) => {
  const w = haslo(q)
  return (d: Drukarka, c: Kadr, kryc: number, kol: string, dx = 0) => {
    if (kryc <= 0.003) return
    const m = w.miejsce(d)
    const D = Math.hypot(m.poz[0] - c.poz[0], m.poz[1] - c.poz[1], m.poz[2] - c.poz[2])
    const cm = (dx * 2 * D * Math.tan(((c.fov ?? 28) * Math.PI) / 360)) / 1080
    d.haslo(q.tx, [m.poz[0] + cm * Math.cos(m.a), m.poz[1], m.poz[2] - cm * Math.sin(m.a)], m.h, m.a, kol, kryc)
  }
}

// ───────────────────────── przejście: prowadnica wpycha nową scenę ─────────────────────────

/** a = prowadnica wjeżdża, kier = w którą stronę pcha (−1 = w lewo) */
type Pch = { a: number; kier: -1 | 1 }
const PL = 74 // grubość prowadnicy (px)
const DOJ = 0.12
const DLP = 0.56
const SZCZ = 0.1 // tyle po przejeździe prowadnicy domyka się szczelina
/** krawędź prowadnicy, która dotyka starej sceny; liczona jak przy pchaniu w lewo */
const kraw = (t: number, p: Pch) => (t < p.a + DOJ ? lerp(2010, 1920, k(t, p.a, p.a + DOJ, IN)) : lerp(1920, -PL - 12, k(t, p.a + DOJ, p.a + DLP, SZYB)))
/** lewa krawędź nowej sceny */
const nowa = (t: number, p: Pch) => kraw(t, p) + PL + 12 + 96 * (1 - k(t, p.a + DLP - 0.14, p.a + DLP + SZCZ, IN))
const styl = (we: Pch | null, wy: Pch | null): Ujecie['styl'] => (t) => {
  const x = (we ? -we.kier * Math.max(0, nowa(t, we)) : 0) + (wy && t > wy.a + DOJ ? -wy.kier * (kraw(t, wy) - 1920) : 0)
  return Math.abs(x) < 0.3 ? null : { transform: `translateX(${x.toFixed(1)}px)` }
}
const KONP = DLP + SZCZ + 0.05
/** scena, którą wpycha prowadnica we, a wypycha wy */
const scena = (B: Budowa, od: number, doo: number, poza: Poza, we: Pch | null, wy: Pch | null, o: Partial<Ujecie> = {}) => B.ujecie({ od, doo, poza, styl: styl(we, wy), ...o })
/** w czasie przejścia obie sceny są przesunięte, więc nakładka dostaje własny, stały kadr */
const STALY: Poza = () => ({ kadr: lot(0, [{ t: 0, az: 0, el: 0, d: 100, cel: [0, 0, 0], fov: 28 }]), ust: jasno() })
const pchnij = (B: Budowa, p: Pch) => {
  B.N.push({
    od: p.a,
    doo: p.a + KONP,
    poza: STALY,
    el: (t) => {
      const [x, n] = [kraw(t, p), nowa(t, p)]
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
          <g transform={p.kier < 0 ? undefined : 'translate(1920 0) scale(-1 1)'}>
            {n > x + PL && <rect x={x + PL - 1} y={0} width={n - x - PL + 1.5} height={1080} fill={PODKLAD} />}
            <rect x={x} y={-4} width={PL} height={1088} fill={STAL} />
            <rect x={x} y={-4} width={16} height={1088} fill={ZLOTO} />
          </g>
        </svg>
      )
    },
  })
  B.dz('uderzenie', p.a + DOJ, 0.8)
  B.dz('nasun', p.a + 0.34, 0.5)
  B.dz('klik', p.a + DLP + SZCZ, 0.9)
}

// ───────────────────────── etykiety w drukarce ─────────────────────────

/** etykiety zbaczają tym bardziej, im dalej od rolki: b = o ile cm pod głowicą */
const skos = (b: number) => (s: number) => b * Math.max(0, 1 + s / DROGA) ** 1.7
const skoki = (t: number, A: number[], dl = 0.34) => A.reduce((s, a) => s + wysun(t, a, a + dl, SKOK), 0)
const schodki = (t: number, v0: number, K: [number, number][], dl = 0.34) => K.reduce((v, [a, b]) => lerp(v, b, k(t, a, a + dl, IO)), v0)
/** linia na torze: tu ma iść krawędź etykiet */
const linia = (d: Drukarka, i: number, s0: number, s1: number, x: number, kol: string, ug: number, gr = 0.12) => {
  if (s1 - s0 < 0.05 || gr < 0.01) return
  const n = 60
  d.op.wstega(i, Array.from({ length: n + 1 }, (_, j) => { const [z, y] = tor(lerp(s0, s1, j / n), ug); return [z, y + 0.07] as [number, number] }), x - gr / 2, gr, kol)
}
/** głowica z pokrętłami, wałek i etykiety przy ściance; bez obudowy i rolek */
const mechanizm = (d: Drukarka) => {
  d.obudowa(false)
  for (const g of [d.kalka, d.wieszak, d.rolka]) g.visible = false
}

/** żółta prowadnica rolki to trzy ostatnie części wieszaka */
const PROW = new WeakMap<Drukarka, { m: THREE.Object3D; x: number }[]>()
const prowRolki = (d: Drukarka, dx: number) => {
  let q = PROW.get(d)
  if (!q) {
    PROW.set(d, (q = d.wieszak.children.slice(3, 6).map((m) => ({ m, x: m.position.x }))))
    const l = q
    d.poZeruj.push(() => l.forEach((e) => (e.m.position.x = e.x)))
  }
  for (const e of q) e.m.position.x = e.x + dx
}

/** znak na pokrętle: plus albo minus w kółku; skr = przekreślenie 0..1 */
const Znak: React.FC<{ x: number; y: number; plus: boolean; kol: string; we: number; skr?: number }> = ({ x, y, plus, kol, we, skr = 0 }) =>
  we < 0.02 ? null : (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${we.toFixed(3)})`}>
      <circle r={74} fill="#FFFFFF" stroke={kol} strokeWidth={14} />
      <path d={plus ? 'M-36 0H36M0 -36V36' : 'M-36 0H36'} stroke={kol} strokeWidth={18} strokeLinecap="round" fill="none" />
      {skr > 0 && <path d={`M-66 66L${-66 + 132 * skr} ${66 - 132 * skr}`} stroke={CZERW} strokeWidth={18} strokeLinecap="round" />}
    </g>
  )

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const Z230 = H.w === 'ZT230'
  const [s2, s3, s4, s5, s6, s7, s8, s9] = [2, 3, 4, 5, 6, 7, 8, 9].map((n) => B.S(n))
  const MOC = s8 + 0.5
  const stan = (d: Drukarka) => {
    panel(d, GOTOWA)
    if (Z230) d.lcd(RDY)
  }
  const P2: Pch = { a: s2 - 0.34, kier: -1 }
  const P4: Pch = { a: s4 - 0.3, kier: -1 }
  const P5: Pch = { a: s5 - 0.3, kier: -1 }
  const P6: Pch = { a: s6 - 0.3, kier: 1 }
  const P7: Pch = { a: s7 - 0.14, kier: -1 }
  const P8: Pch = { a: s8 - 0.36, kier: -1 }
  const P9: Pch = { a: s9 + 0.02, kier: -1 }

  // ═════ 1. Etykiety, pas i słowo zjeżdżają z linii; NA BOK ═════
  const uc = T(1, 'uciekają')
  const nb = T(1, 'na')
  const ZOL = uc - 0.02
  const TY1 = [-0.1, 0.42, 0.94, 1.46, 1.98, 2.5, 3.02, 3.54, 4.06]
  const B1: [number, number][] = [[TY1[2], 0.12], [TY1[3], 0.34], [TY1[4], 0.6], [TY1[5], 0.86], [TY1[6], 1.1], [TY1[7], 1.32], [TY1[8], 1.4]]
  const k1: Kl[] = [
    { t: 0, az: 17, el: 6, d: 120, cel: [0, 21.4, 0], fov: 28 },
    { t: 1.5, az: 9, el: 6, d: 113, cel: [0, 21.4, 0], fov: 28 },
    { t: 2.35, az: 0, el: 31, d: 34, cel: [2.0, 9.4, 21.4], fov: 28 },
    { t: ZOL + 0.12, az: -3, el: 32, d: 32, cel: [2.0, 9.2, 21.6], fov: 28 },
    { t: nb - 0.02, az: -8, el: 6, d: 108, cel: [0, 21.6, 0], fov: 28 },
    { t: P2.a + 0.8, az: -10, el: 6, d: 104, cel: [0, 21.6, 0], fov: 28 },
  ]
  const w1 = naPasie({ tx: H.w, ref: lot(0.7, k1, { dryf: 0 }), gora: GORA200, szer: 0.6 })
  const w1b = naPasie({ tx: 'NA BOK', ref: lot(nb + 0.3, k1, { dryf: 0 }), gora: GORA200, szer: 0.58 })
  const poza1 = (zol: boolean): Poza => (d, t) => {
    const c = lot(t, k1)
    stan(d)
    const b = schodki(t, 0, B1)
    d.etykiety({ posuw: 40 * SKOK + skoki(t, TY1), wystaje: 2.3 * SKOK, druk: 'druk', ugiecie: 0.7, bokS: skos(b) })
    linia(d, 0, 0.3, 2.3 * SKOK, ET_X, zol ? TUSZ : CZERW, 0.7, 0.12 * k(t, 1.3, 1.9))
    const dx = 190 * b
    pas(d, dx, zol ? ZOLTY : JASNY)
    w1(d, c, 1 - k(t, 1.52, 1.68), TUSZ, dx)
    w1b(d, c, k(t, nb - 0.1, nb + 0.06), TUSZ, dx)
    return { kadr: c, ust: zol ? zalane(ZOLTE, cien(c)) : jasno(cien(c)) }
  }
  B.ujecie({ od: 0, doo: ZOL + 0.5, poza: poza1(false) })
  scena(B, ZOL, P2.a + KONP, poza1(true), null, P2, { krag: { p: [ET_X + SZER + 0.9, 8.6, 22.4], dl: 0.42 } })
  for (const a of TY1.slice(1)) B.dz('druk', a, 0.42, { dl: 0.32 })
  for (const a of TY1.slice(2, 6)) B.dz('nasun', a + 0.3, 0.3)
  B.dz('szum', 1.9, 0.45)
  B.dz('uderzenie', ZOL + 0.12, 1)
  B.dz('szum', nb - 0.3, 0.45)
  B.dz('uderzenie', nb, 0.7)

  // ═════ 2–3. Od rolki do głowicy: rolka do ścianki, obie prowadnice tylko dotykają ═════
  const sci = T(2, 'ścianki')
  const pro2 = T(2, 'prowadnicę')
  const prz = T(2, 'przysuń')
  const tyl = T(2, 'tylko')
  const dot2 = T(2, 'dotykała') + 0.04
  const pro3 = T(3, 'prowadnicą')
  const glo3 = T(3, 'głowicy')
  const dot3 = T(3, 'dotykać')
  const kra3 = T(3, 'krawędzi') + 0.06
  const nie3 = T(3, 'ale')
  const sc3 = T(3, 'ściskać') + 0.12
  const PRA = ET_X + SZER
  const RO = 1.6 // rolka odsunięta od ścianki
  const rolka = (t: number) => RO * (1 - k(t, T(2, 'dosuń') - 0.02, sci + 0.02, IN))
  const prow2 = (t: number) => 2.3 - 1.75 * k(t, prz - 0.1, prz + 0.36, IO) - 0.55 * k(t, tyl - 0.06, dot2, IO)
  const ZB = 0.95 // etykiety przy głowicy odsunięte od linii
  const prow3 = (t: number) => {
    if (t < nie3 - 0.02) return lerp(2.2, 0, k(t, glo3 + 0.12, kra3, IO))
    return -0.62 * k(t, nie3, nie3 + 0.24, IO) * (1 - k(t, sc3 - 0.3, sc3, IO))
  }
  const bokGl = (t: number) => Math.min(ZB, Math.max(0, prow3(t)))
  const k2: Kl[] = [
    { t: P2.a, az: 34, el: 40, d: 74, cel: [2.4, 15.4, -5], fov: 28 },
    { t: T(2, 'dosuń'), az: 28, el: 44, d: 62, cel: [2.2, 16.4, -7], fov: 28 },
    { t: sci + 0.3, az: 24, el: 46, d: 56, cel: [2.2, 17, -8], fov: 28 },
    { t: prz, az: 34, el: 40, d: 48, cel: [4.6, 18, -8.4], fov: 28 },
    { t: dot2 + 0.1, az: 40, el: 36, d: 42, cel: [5.4, 18.6, -8.6], fov: 28 },
    { t: s3 + 0.1, az: 46, el: 36, d: 52, cel: [4.4, 16, -2], fov: 28 },
    { t: pro3 + 0.2, az: 44, el: 38, d: 30, cel: [5.4, 11.4, 10], fov: 28 },
    { t: glo3 + 0.3, az: 38, el: 40, d: 24, cel: [5.4, 11, 11], fov: 28 },
    { t: kra3 + 0.2, az: 32, el: 42, d: 23, cel: [5, 11, 11.4], fov: 28 },
    { t: s4 + 0.4, az: 26, el: 42, d: 22, cel: [4.8, 11, 11.6], fov: 28 },
  ]
  const poza2: Poza = (d, t) => {
    const c = lot(t, k2)
    bezObudowy(d)
    // głowica odjeżdża w górę, bo zasłania prowadnicę
    const g = k(t, s3 + 0.05, s3 + 0.75, IN)
    d.glowica.position.y += 46 * g
    d.glowica.visible = g < 0.995
    const [r, b, p3] = [rolka(t), bokGl(t), prow3(t)]
    prowRolki(d, prow2(t))
    d.prowadnica.position.x = PRA + p3
    const zg = Math.max(0, -p3) // ściśnięty pas wybrzusza się, bo nie ma dokąd odejść
    const f = Math.sqrt(zg) * 1.25
    d.etykiety({ posuw: 30 * SKOK + 1.2, wystaje: 1.4 * SKOK, druk: 'druk', ugiecie: 0.8, bok: r, bokS: (s) => (b - r) * k(s, -DROGA + 1, -8, IO) })
    if (zg > 0.002) {
      const od = (s: number) => k(s, -13, -8.4) * (1 - k(s, -5.4, -1.9))
      d.tasma.ustaw(-DROGA - 2, -1.75, (s) => tor(s, 0.8), ET_X, 30 * SKOK + 1.2, 'puste', { szer: SZER - zg, fala: (x, s) => f * od(s) * Math.sin(Math.PI * x) ** 2 })
    }
    linia(d, 0, -9.5, lerp(-9.5, -0.6, k(t, kra3 - 0.1, kra3 + 0.4, IO)), PRA - 0.06, miesz(ZIEL, CZERW, k(zg, 0.1, 0.4)), 0.8, 0.16 * (1 - k(zg, 0.0, 0.05)))
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
  }
  scena(B, P2.a, P4.a + KONP, poza2, P2, P4)
  pchnij(B, P2)
  B.podpis('do ścianki', (t) => [ET_X + rolka(t) + 0.1, 22.6, -5.2], T(2, 'dosuń') + 0.02, pro2 - 0.16, -330, 120)
  B.podpis('prowadnica rolki', (t) => [7.5 + prow2(t), 21, -9], pro2 - 0.02, tyl - 0.14, 330, -190)
  B.napis('tylko dotyka', tyl - 0.02, s3 + 0.16)
  B.dz('nasun', sci - 0.2, 0.7)
  B.dz('uderzenie', sci + 0.02, 0.9)
  B.dz('nasun', prz + 0.3, 0.5)
  B.dz('klik', dot2, 1)
  B.dz('wysun', s3 + 0.4, 0.5)

  // 3. prowadnica przy głowicy
  B.podpis('prowadnica przy głowicy', (t) => [PRA + prow3(t) + 0.2, 11.6, 11.6], pro3 + 0.1, dot3 - 0.16, 260, -300)
  B.napis('dotyka krawędzi', dot3 - 0.02, nie3 - 0.08)
  B.napis('ale nie ściska', nie3 + 0.02, P4.a - 0.02)
  B.dz('nasun', dot3, 0.6)
  B.dz('klik', kra3, 1)
  B.dz('marszcz', nie3 + 0.16, 0.8)
  B.dz('klik', sc3, 0.9)

  // ═════ 4. Dalej uciekają: DOCISK, dwa pokrętła ═════
  const wyr = T(4, 'wyrównaj')
  const doc = T(4, 'docisk')
  const dwo = T(4, 'dwoma')
  const pok = T(4, 'pokrętłami')
  const TY4 = [s4 + 0.3, s4 + 0.74, s4 + 1.18]
  const b4: F = (t) => schodki(t, 0.2, [[TY4[0], 0.95], [TY4[1], -0.75], [TY4[2], 0.6], [wyr + 0.1, 0]], 0.36)
  const k4: Kl[] = [
    { t: P4.a, az: -5, el: 20, d: 50, cel: [2, 13.2, 17], fov: 28 },
    { t: wyr - 0.1, az: 0, el: 17, d: 47, cel: [2, 13.4, 17], fov: 28 },
    { t: doc, az: 3, el: 10, d: 53, cel: [2, 15.8, 14], fov: 28 },
    { t: dwo - 0.2, az: 5, el: 10, d: 52, cel: [2, 15.8, 14], fov: 28 },
    { t: pok + 0.2, az: 11, el: 14, d: 34, cel: [2, 15.9, 16.6], fov: 28 },
    { t: P5.a + 0.8, az: 14, el: 14, d: 32.5, cel: [2, 15.9, 16.6], fov: 28 },
  ]
  const MECH = { gl: 6, gora: 19.75, szer: 0.6, maxH: 5 }
  const w4 = naPasie({ tx: 'DOCISK', ref: lot(doc + 0.3, k4, { dryf: 0 }), ...MECH })
  const poza4: Poza = (d, t) => {
    const c = lot(t, k4)
    mechanizm(d)
    const b = b4(t)
    d.etykiety({ posuw: 60 * SKOK + 2 + skoki(t, TY4, 0.36), wystaje: 2.2 * SKOK, druk: 'druk', ugiecie: 0.7, od: -9, bokS: skos(b) })
    linia(d, 0, 0.3, 2.2 * SKOK, ET_X, miesz(CZERW, ZIEL, k(t, wyr + 0.34, wyr + 0.5)), 0.7, 0.14)
    pas(d, 200 * b, JASNY)
    w4(d, c, oknoSlowa(t, doc - 0.04, dwo - 0.04), TUSZ)
    for (const [i, a] of [[0, dwo + 0.06], [1, pok]] as const) {
      d.pokretla[i].scale.setScalar(1 + 0.14 * impuls(t, a, 0.4))
      d.skala(i, k(t, a - 0.04, a + 0.22, OUT), azDo(c, i), TUSZ, 1.15 + 0.2 * impuls(t, a, 0.4))
    }
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
  }
  scena(B, P4.a, P5.a + KONP, poza4, P4, P5)
  pchnij(B, P4)
  B.podpis('wewnętrzne', [POKR[0].x, POKR[0].y - 1.2, POKR[0].z + 1.4], dwo + 0.02, P5.a - 0.16, -330, 230)
  B.podpis('zewnętrzne', [POKR[1].x, POKR[1].y - 1.2, POKR[1].z + 1.4], pok - 0.02, P5.a - 0.16, 330, 230)
  for (const a of TY4) {
    B.dz('druk', a, 0.42, { dl: 0.34 })
    B.dz('nasun', a + 0.32, 0.4)
  }
  B.dz('klik', wyr + 0.44, 0.9)
  B.dz('uderzenie', doc, 0.7)
  B.dz('pokretlo', dwo + 0.14, 0.7)
  B.dz('pokretlo', pok + 0.1, 0.7)

  // ═════ 5. W LEWO: zewnętrzne o pozycję wyżej. 6. W PRAWO: wewnętrzne o pozycję wyżej ═════
  const para = (n: 5 | 6, we: Pch, wy: Pch) => {
    const lewa = n === 5
    const kier = lewa ? -1 : 1
    const i = lewa ? 1 : 0
    const s = B.S(n)
    const str = T(n, lewa ? 'lewo' : 'prawo')
    const zw = T(n, 'zwiększ')
    const kt = T(n, lewa ? 'zewnętrznym' : 'wewnętrznym')
    const OBR = lewa ? T(5, 'jedną') + 0.24 : T(6, 'tym') - 0.02 // pokrętło staje na nowej pozycji
    const WR = OBR + 0.08
    const TY = [s + 0.34, s + 0.78, s + 1.22]
    const M = kier * 1.15
    const b: F = (t) => schodki(t, 0, [[TY[0], 0.4 * M], [TY[1], 0.75 * M], [TY[2], M]]) * (1 - k(t, WR, WR + 0.42, IOQ))
    const x = POKR[i].x
    const K: Kl[] = [
      { t: we.a, az: -kier * 4, el: 12, d: 55, cel: [2, 15.2, 15], fov: 28 },
      { t: zw - 0.02, az: 0, el: 12, d: 52, cel: [2, 15.2, 15], fov: 28 },
      { t: kt + 0.16, az: lewa ? 12 : -4, el: 21, d: 31, cel: [lerp(2, x, 0.42), 13.9, 18], fov: 28 },
      { t: OBR, az: lewa ? 10 : -2, el: 22, d: 30, cel: [lerp(2, x, 0.4), 13.7, 18.2], fov: 28 },
      { t: WR + 0.7, az: lewa ? 4 : 2, el: 24, d: 36, cel: [2, 12.6, 18.8], fov: 28 },
      { t: wy.a + 0.8, az: lewa ? 1 : 4, el: 24, d: 37, cel: [2, 12.6, 18.8], fov: 28 },
    ]
    const tx = lewa ? 'W LEWO' : 'W PRAWO'
    const w = naPasie({ tx, ref: lot(str + 0.3, K, { dryf: 0 }), ...MECH })
    const poza = (zol: boolean): Poza => (d, t) => {
      const c = lot(t, K)
      mechanizm(d)
      d.czesci.sciana.visible = false
      const o = 0.5 * k(t, OBR - 0.34, OBR, IO) // skala 1–4 co pół: jedna pozycja = 0,5
      d.docisk(lewa ? 2 : 2 + o, lewa ? 2 + o : 2)
      const bb = b(t)
      d.etykiety({ posuw: 80 * SKOK + 2 + skoki(t, TY) + wysun(t, WR, WR + 0.46, SKOK), wystaje: 2.2 * SKOK, druk: 'druk', ugiecie: 0.7, od: -9, bokS: skos(bb) })
      linia(d, 0, 0.3, 2.2 * SKOK, ET_X, zol ? TUSZ : miesz(CZERW, ZIEL, k(t, WR + 0.3, WR + 0.44)), 0.7, 0.14)
      pas(d, 215 * bb, zol ? ZOLTY : JASNY)
      w(d, c, oknoSlowa(t, str - 0.08, zw - 0.02), TUSZ, 215 * bb)
      d.pokretla[i].scale.setScalar(1 + 0.1 * impuls(t, kt, 0.36))
      d.skala(i, k(t, kt - 0.06, kt + 0.2, OUT), azDo(c, i), TUSZ, 1.2 + 0.3 * impuls(t, OBR - 0.2, 0.5))
      return { kadr: c, ust: zol ? zalane(ZOLTE, { ...cien(c), podloga: false }) : jasno({ ...cien(c), podloga: false }) }
    }
    scena(B, we.a, wy.a + KONP, poza(false), we, wy)
    pchnij(B, we)
    B.napis(lewa ? 'zewnętrzne pokrętło' : 'wewnętrzne pokrętło', kt - 0.04, OBR - 0.4)
    B.napis('o jedną pozycję wyżej', OBR - 0.3, wy.a - 0.04)
    for (const a of TY) {
      B.dz('druk', a, 0.42, { dl: 0.34 })
      B.dz('nasun', a + 0.32, 0.4)
    }
    B.dz('uderzenie', str, 0.8)
    B.dz('szum', zw + 0.2, 0.4)
    B.dz('pokretlo', OBR, 1)
    B.dz('druk', WR, 0.42, { dl: 0.44 })
    B.dz('klik', WR + 0.42, 1)
  }
  para(5, P5, P6)
  para(6, P6, P7)
  B.podpis('przy ściance', [ET_X - 0.1, 13.6, 17.4], T(6, 'przy') + 0.02, P7.a - 0.06, -300, 190)

  // ═════ 7. Druk już mocny: zamiast zwiększać, mniejszy docisk po drugiej stronie ═════
  const moc = T(7, 'mocny')
  const zam = T(7, 'zamiast')
  const zwi = T(7, 'zwiększać')
  const zmn = T(7, 'zmniejsz')
  const dru = T(7, 'drugiej')
  const OB7 = dru + 0.06
  const WR7 = OB7 + 0.08
  const TY7 = [s7 + 0.3, s7 + 0.74]
  const b7: F = (t) => schodki(t, -0.5, [[TY7[0], -0.8], [TY7[1], -1.1]]) * (1 - k(t, WR7, WR7 + 0.4, IOQ))
  const k7: Kl[] = [
    { t: P7.a, az: 6, el: 34, d: 30, cel: [1.9, 9, 21], fov: 28 },
    { t: moc + 0.2, az: 0, el: 36, d: 25, cel: [1.8, 9.7, 21.4], fov: 28 },
    { t: zwi - 0.1, az: 8, el: 17, d: 40, cel: [2, 14.9, 17.4], fov: 28 },
    { t: zmn, az: 4, el: 17, d: 39, cel: [2, 14.9, 17.4], fov: 28 },
    { t: OB7, az: -4, el: 19, d: 38, cel: [1.6, 14.6, 17.6], fov: 28 },
    { t: P8.a + 0.8, az: -2, el: 22, d: 40, cel: [2, 14, 18], fov: 28 },
  ]
  const poza7: Poza = (d, t) => {
    const c = lot(t, k7)
    mechanizm(d)
    d.docisk(2 - 0.5 * k(t, OB7 - 0.34, OB7, IO), 2)
    const b = b7(t)
    d.etykiety({ posuw: 120 * SKOK + 2 + skoki(t, TY7) + wysun(t, WR7, WR7 + 0.44, SKOK), wystaje: 2.3 * SKOK, druk: 'druk', ugiecie: 0.7, od: -9, bokS: skos(b) })
    linia(d, 0, 0.3, 2.3 * SKOK, ET_X, miesz(CZERW, ZIEL, k(t, WR7 + 0.3, WR7 + 0.42)), 0.7, 0.14)
    pas(d, 200 * b, JASNY)
    for (const i of [0, 1]) d.skala(i, k(t, zam + 0.1, zam + 0.4, OUT), azDo(c, i), TUSZ, 1.12 + (i ? 0 : 0.26 * impuls(t, OB7 - 0.2, 0.5)))
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
  }
  scena(B, P7.a, P8.a + KONP, poza7, P7, P8)
  pchnij(B, P7)
  B.napis('druk już mocny', T(7, 'już') - 0.02, zam - 0.1)
  B.napis('zamiast zwiększać', zam - 0.02, zmn - 0.1)
  B.napis('mniejszy docisk po drugiej stronie', zmn - 0.02, P8.a - 0.04)
  B.N.push({
    od: zwi - 0.2,
    doo: P8.a + 0.02,
    el: (t, c) => {
      const wy = 1 - k(t, P8.a - 0.14, P8.a, IN)
      const [xp, yp] = naEkran(c, [POKR[1].x, POKR[1].y + 1.5, POKR[1].z])
      const [xl, yl] = naEkran(c, [POKR[0].x, POKR[0].y + 1.5, POKR[0].z])
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
          <Znak x={xp + 210} y={yp - 20} plus kol={TUSZ} we={k(t, zwi - 0.16, zwi + 0.14, OUT) * wy} skr={k(t, zwi + 0.24, zwi + 0.44, IO)} />
          <Znak x={xl - 210} y={yl - 20} plus={false} kol={ZIEL} we={k(t, zmn - 0.02, zmn + 0.28, OUT) * wy * (1 + 0.12 * impuls(t, OB7 - 0.1, 0.4))} />
        </svg>
      )
    },
  })
  for (const a of TY7) B.dz('druk', a, 0.42, { dl: 0.34 })
  B.dz('klik', T(7, 'już'), 0.6)
  B.dz('szum', zam + 0.2, 0.4)
  B.dz('klik', zwi, 0.7)
  B.dz('marszcz', zwi + 0.34, 0.5)
  B.dz('klik', zmn + 0.06, 0.7)
  B.dz('pokretlo', OB7, 1)
  B.dz('druk', WR7, 0.42, { dl: 0.4 })
  B.dz('klik', WR7 + 0.4, 1)

  // ═════ 8. Wszystko stoi równo do linii; GOTOWE ═════
  const pro8 = T(8, 'prosto')
  const got = T(8, 'gotowe')
  const TY8 = [s8 + 0.16, s8 + 0.6, s8 + 1.04, s8 + 1.48, s8 + 1.92, s8 + 2.36, s8 + 2.8]
  const k8: Kl[] = [
    { t: P8.a, az: 0, el: 30, d: 34, cel: [2, 9.4, 21], fov: 28 },
    { t: MOC + 0.3, az: 0, el: 30, d: 32, cel: [1.9, 9.2, 21.2], fov: 28 },
    { t: pro8 + 0.1, az: 0, el: 24, d: 44, cel: [1.4, 11.6, 18], fov: 28 },
    { t: got - 0.06, az: 0, el: 6, d: 110, cel: [0, 21.5, 0], fov: 28 },
    { t: P9.a + 0.8, az: 3, el: 6, d: 106, cel: [0, 21.5, 0], fov: 28 },
  ]
  const w8 = naPasie({ tx: 'GOTOWE', ref: lot(got + 0.25, k8, { dryf: 0 }), gora: GORA200, szer: 0.62 })
  const poza8 = (ziel: boolean): Poza => (d, t) => {
    const c = lot(t, k8, { dryf: 0.3 })
    stan(d)
    d.docisk(2, 2.5)
    d.etykiety({ posuw: 160 * SKOK + 2 + skoki(t, TY8), wystaje: 2.3 * SKOK, druk: 'druk', ugiecie: 0.7 })
    linia(d, 0, 0.3, 2.3 * SKOK, ET_X, ziel ? '#FFFFFF' : ZIEL, 0.7, 0.14)
    // prowadnica dojeżdża do pasa i tylko go dotyka
    pas(d, 0, ziel ? ZIELONY : JASNY, { g: 260 * (1 - k(t, pro8 + 0.02, pro8 + 0.42, IO)) })
    w8(d, c, k(t, got - 0.08, got + 0.06), '#FFFFFF')
    return { kadr: c, ust: ziel ? zalane(ZIEL, cien(c)) : jasno(cien(c)) }
  }
  scena(B, P8.a, MOC + 0.5, poza8(false), P8, null)
  pchnij(B, P8)
  scena(B, MOC, P9.a + KONP, poza8(true), null, P9, { krag: { p: [ET_X, 9.4, 22.4], dl: 0.42 } })
  B.napis('etykiety idą prosto', T(8, 'idą') - 0.06, got - 0.2)
  for (const a of TY8) B.dz('druk', a, 0.42, { dl: 0.34 })
  B.dz('uderzenie', MOC, 1)
  B.dz('lampka', MOC + 0.02, 0.8)
  B.dz('nasun', pro8 + 0.3, 0.6)
  B.dz('klik', pro8 + 0.42, 1)
  B.dz('uderzenie', got, 0.9)

  // ═════ 9. Krzywo zamontowana głowica albo wałek; serwis ═════
  const pom = T(9, 'pomaga')
  const glo = T(9, 'głowica')
  const wal = T(9, 'wałek')
  const krz = T(9, 'krzywo')
  const zgl = T(9, 'zgłoś')
  const ZO9 = pom - 0.06
  const TY9 = [s9 + 0.62, s9 + 1.06]
  const k9: Kl[] = [
    { t: P9.a, az: 6, el: 26, d: 42, cel: [2, 12.6, 17.6], fov: 28 },
    { t: glo - 0.1, az: 10, el: 36, d: 38, cel: [2.2, 13, 16.8], fov: 28 },
    { t: wal - 0.1, az: 8, el: 42, d: 35, cel: [2.4, 12.8, 16.8], fov: 28 },
    { t: krz, az: 4, el: 28, d: 29, cel: [2.6, 12, 17.4], fov: 28 },
    { t: zgl + 0.4, az: 0, el: 25, d: 28, cel: [2.6, 12, 17.4], fov: 28 },
  ]
  const poza9 = (zol: boolean): Poza => (d, t) => {
    const c = lot(t, k9)
    mechanizm(d)
    const b = schodki(t, 0, [[TY9[0], 0.6], [TY9[1], 1.05]])
    const zdj = k(t, wal - 0.24, wal + 0.3, IN) // głowica z etykietami odjeżdża, widać wałek pod nią
    d.etykiety({ posuw: 200 * SKOK + 2 + skoki(t, TY9), wystaje: 1.8 * SKOK, druk: 'druk', ugiecie: 0.7, od: -9, bokS: skos(b) })
    d.tasma.g.position.y = d.wydruk.g.position.y = 40 * zdj
    if (zdj > 0.98) d.tasma.g.visible = d.wydruk.g.visible = false
    d.glowica.rotation.y = 0.085 * k(t, glo - 0.06, glo + 0.22, OUT)
    d.glowica.position.y += 40 * zdj
    d.glowica.visible = zdj < 0.98
    const kw = k(t, krz - 0.04, krz + 0.18, OUT)
    const wz = 0.085 * kw + 0.02 * drga(t, krz + 0.04, 7, 7)
    d.walek.rotation.z = wz
    d.walek.position.y += 6.2 * Math.sin(wz)
    // proste linie: tak powinny leżeć przód głowicy i wałek
    const wpop = (i: number, y: number, z: number, u: number, kol: string) => u > 0.01 && d.op.wstega(i, [[z - 0.07, y], [z + 0.07, y]], 2.7 - 7 * u, 14 * u, kol)
    if (t < wal - 0.18) wpop(0, 14.75, 18.6, k(t, glo - 0.36, glo, OUT) * (1 - k(t, wal - 0.4, wal - 0.2)), CZERW)
    else wpop(1, WALEK[1] + 0.62, WALEK[2] + 1.02, k(t, wal + 0.1, wal + 0.4, OUT), miesz(ZIEL, CZERW, kw))
    pas(d, 190 * b, zol ? ZOLTY : JASNY, { kat: 2.4 * k(t, glo - 0.06, glo + 0.22, OUT) + 1.6 * kw })
    return { kadr: c, ust: zol ? zalane(ZOLTE, { ...cien(c), podloga: false }) : jasno({ ...cien(c), podloga: false }) }
  }
  scena(B, P9.a, ZO9 + 0.5, poza9(false), P9, null)
  pchnij(B, P9)
  B.ujecie({ od: ZO9, krag: { p: [ET_X + SZER + 0.6, 10.4, 21.6], dl: 0.42 }, poza: poza9(true) })
  B.podpis('głowica', [5.2, 14.25, 18.75], glo - 0.02, wal - 0.26, 340, 220)
  B.podpis('wałek', (t) => [5.6, WALEK[1] + 0.62 + 0.76 * k(t, krz - 0.04, krz + 0.18, OUT), WALEK[2] + 0.66], wal + 0.12, zgl - 0.2, 330, 230)
  B.napis('krzywo zamontowane', krz - 0.04, zgl - 0.2)
  for (const a of TY9) B.dz('druk', a, 0.42, { dl: 0.34 })
  B.dz('lampka', ZO9, 0.7)
  B.dz('uderzenie', ZO9 + 0.1, 0.8)
  B.dz('dzwignia', glo + 0.04, 0.6)
  B.dz('wysun', wal, 0.5)
  B.dz('dzwignia', krz + 0.04, 0.8)
  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: WALEK })
  return q
}

export const Zt220EtykietyUciekajaNaBok = utworzFilm('ZT220', film)
export const Zt230EtykietyUciekajaNaBok = utworzFilm('ZT230', film)
