import React from 'react'
import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { FONT, IN, IO, OUT, TLO, TUSZ, clamp01, drga, k, lerp, type E } from '../hc100/wspolne'
import { Kursor, Obwod } from '../zd220/kableNakladki'
import { DRUK, monitorOkien, warstwa } from '../zd220/okna'
import { azDo, wysun } from './Docisk'
import { CZERW, IOQ, SPR, bieg, czerwono, jasno, lerp3, lot, type Kl } from './Film'
import { SKOK, TRZ_P, TRZ_T, WALEK, torKalki, type Drukarka } from './model'
import { GORA200, GOTOWA, KL, RDY, kadry200, poz } from './Zestaw200'
import type { StanLcd } from './lcd200'
import { NAW_KAT, ZIEL, ZOLTE, cien, haslo, nawlekanie, oknoSlowa, otwarta, panel, przesunTasme, scenaKoncowa, tylkoPustka, utworzFilm, wBok, wcis, zalane, type Budowa, type Koniec } from './Zestaw'
import type { Poza } from './Zasoby'

// ZT220 i ZT230: marszczy się taśma barwiąca, na etykietach zostają ukośne kreski (diody bez błędu).
// Motyw: fala, która się wygładza. Przez kadr płynie czarna tkanina taśmy; płat tej samej tkaniny przelatuje przed kamerą i odsłania następną scenę.
// Wszystkie fale w filmie mają jedną siłę A(t): każda czynność z lektora ją zmniejsza, na „gładka” taśma napina się na prosto.
// Za gorąca głowica i źle zamontowane części podnoszą falę z powrotem.

// ───────────────────────── tkanina ─────────────────────────

const VERT = 'void main(){ gl_Position = vec4(position.xy * 2., .99999, 1.); }'
/** pas satynowej czarnej tkaniny w pikselach kadru: uP = środek y, pół wysokości, siła fali, wychylenie brzegu; uX = lewy i prawy brzeg, faza, czas */
const FRAG = `
uniform vec4 uP; uniform vec4 uX; uniform vec2 uR; uniform float uC;
float fala(float x, float v){
  float a = x * .0058;
  return .58 * sin(a + .8 * v + .5 * sin(a * .43 + 1.3 + uX.w * .7))
       + .30 * sin(a * 1.83 - 1.1 * v + 1.1 + .7 * sin(a * .71 + uX.w * .9))
       + .12 * sin(a * 3.6 + 1.9 * v + uX.w * 1.1);
}
void main(){
  float sk = 1920. / uR.x;
  vec2 p = vec2(gl_FragCoord.x, uR.y - gl_FragCoord.y) * sk;
  float A = uP.z;
  float x = p.x + uX.z;
  float v = (p.y - uP.x) / uP.y;
  for (int i = 0; i < 7; i++) v = (p.y - uP.x + A * uP.w * fala(x, clamp(v, -1.6, 1.6))) / uP.y;
  float px = sk * 1.1 / uP.y;
  float a = 1. - smoothstep(1. - px, 1. + px, abs(v));
  float cien = uC * exp(-max(0., (v - 1.) * uP.y) / 24.) * step(1., v) + uC * .3 * exp(-max(0., (-v - 1.) * uP.y) / 14.) * step(v, -1.);
  // pionowe brzegi płata, który przelatuje przed kamerą
  float w = A * 70. * fala(p.y * 1.3 + 400., 0.);
  float l = p.x - uX.x - w;
  float r = uX.y - p.x + w;
  float bx = smoothstep(-sk, sk, l) * smoothstep(-sk, sk, r);
  cien = max(cien * bx, a * uC * exp(-max(0., -min(l, r)) / 30.) * (1. - bx));
  a *= bx;
  float K = 150. * A;
  float dx = (fala(x + 2., v) - fala(x - 2., v)) / 4.;
  float dv = (fala(x, v + .02) - fala(x, v - .02)) / .04;
  vec3 n = normalize(vec3(-K * dx, .55 * K * dv / uP.y, 1.));
  float zb = (fala(x, v) + 1.) * .5;
  float nach = min(1., A * 1.6);
  float s1 = pow(max(dot(n, normalize(vec3(-.35, .5, 1.7))), 0.), 34.);
  float s2 = pow(max(dot(n, normalize(vec3(.62, .22, 1.3))), 0.), 20.);
  float gl = .055 * exp(-pow((v + .42) / .3, 2.)) + .012 * exp(-pow((v - .55) / .2, 2.));
  float j = .0042 + nach * (.21 * s1 + .05 * s2) * mix(.45, 1., zb) + (1. - nach) * gl + .006 * max(dot(n, vec3(-.3, .6, .74)), 0.);
  vec3 c = vec3(.94, .98, 1.) * j * mix(1., mix(.5, 1.12, zb), nach);
  float al = a + (1. - a) * cien;
  if (al < .004) discard;
  gl_FragColor = vec4(c * a / al, al);
}`
type Pas = { m: THREE.Mesh; uP: { value: THREE.Vector4 }; uX: { value: THREE.Vector4 }; uC: { value: number } }
type Tkanina = { tlo: Pas; przod: Pas; plat: Pas; przejscia: THREE.Mesh[] }
const TKANINY = new WeakMap<Drukarka, Tkanina>()
const tkanina = (d: Drukarka): Tkanina => {
  const j = TKANINY.get(d)
  if (j) return j
  const uR = { value: new THREE.Vector2(1920, 1080) }
  const pas = (kol: number): Pas => {
    const [uP, uX, uC] = [{ value: new THREE.Vector4(540, 100, 0, 80) }, { value: new THREE.Vector4(-1e4, 1e4, 0, 0) }, { value: 0.3 }]
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShaderMaterial({ uniforms: { uP, uX, uR, uC }, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, depthTest: kol < 0, toneMapped: false })
    )
    m.frustumCulled = false
    m.renderOrder = kol
    m.onBeforeRender = (r) => {
      const c = r.getRenderTarget()
      if (c) uR.value.set(c.width, c.height)
    }
    d.g.add(m)
    return { m, uP, uX, uC }
  }
  const n: Tkanina = { tlo: pas(-6), przod: pas(900), plat: pas(999), przejscia: [] }
  const zeruj = () => [n.tlo, n.przod, n.plat].forEach((p) => (p.m.visible = false))
  zeruj()
  d.poZeruj.push(zeruj)
  TKANINY.set(d, n)
  return n
}

/** taśma barwiąca w drukarce: jak d.barwiaca, ale przy podniesionej głowicy folia przechodzi przed jej przednią listwą */
const folia = (d: Drukarka, o: NonNullable<Parameters<Drukarka['barwiaca']>[0]> = {}) => {
  const kat = o.kat ?? 0
  const TO = torKalki(o.rz ?? 3.5, o.rn ?? 1.62, kat, d.wersja)
  const y = 13.9 + 9.9 * Math.sin(kat)
  let s0 = TO.druk + 1.5
  while (s0 < TO.L && TO.p(s0)[1] < y) s0 += 0.1
  // przy samej listwie fałdy są niższe, a folia odstaje od niej, żeby metal jej nie przebijał
  const zm = o.zm
  const sila = (s: number) => (typeof zm === 'function' ? zm(s, TO) : (zm ?? 0))
  const w = lerp(0.24 * clamp01(sila(s0)), 0.62, k(kat, 0.02, 0.2, (v) => v))
  const zw = o.zwis
  Object.getPrototypeOf(d).barwiaca.call(d, { ...o, zm: (s: number) => sila(s) * (1 - 0.62 * Math.exp(-(((s - s0) / 1.7) ** 2))), zwis: w > 0.003 || zw ? (x: number, s: number) => (zw ? zw(x, s) : 0) - w * Math.exp(-(((s - s0) / 1.9) ** 2)) : undefined })
}
const bezMechu = new WeakMap<Drukarka, boolean>()
/** z mechanizmu zostaje tylko wałek dociskowy; przed każdą klatką widoczność wraca */
const samWalek = (d: Drukarka) => {
  if (!bezMechu.has(d)) {
    const stan = d.mech.children.map((c) => c.visible)
    d.poZeruj.push(() => d.mech.children.forEach((c, i) => (c.visible = stan[i] ?? true)))
    bezMechu.set(d, true)
  }
  for (const c of d.mech.children) c.visible = c === d.walek
}

const DLP = 0.6 // przelot płata tkaniny
const DLUG = 2060 + 900 // jego długość (px)
const SIN: E = (x) => 0.5 - 0.5 * Math.cos(Math.PI * x)

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const [s2, s3, s4, s5, s6, s7, s8, s9] = [2, 3, 4, 5, 6, 7, 8, 9].map(S)
  const Z230 = H.w === 'ZT230'
  const { DP } = kadry200(H)
  const L0 = H.LED(0)
  const MOC = s8 + 0.5
  const gotowa = (d: Drukarka) => {
    panel(d, GOTOWA)
    if (Z230) d.lcd(RDY)
  }

  // ── chwile, od których zależy fala
  const mar = T(1, 'marszczy')
  const uko = T(1, 'ukośne')
  const glo2 = T(2, 'głowicę')
  const uwa = T(2, 'uważaj')
  const goz = T(2, 'gorąca')
  const sci = T(3, 'ścianki')
  const tas3 = T(3, 'taśma')
  const sze = T(3, 'szersza')
  const nap = T(4, 'napięta')
  const kli = T(5, 'klikną') + 0.06
  const pkr = T(6, 'pokrętłami')
  const naj = T(6, 'najmniejszy')
  const wyr = T(6, 'wyraźny')
  const zac = T(7, 'zaczernienie')
  const DK = [0, 1, 2, 3].map((i) => zac + 0.16 + 0.3 * i)
  const GOR = T(7, 'gorąca')
  const dal = T(9, 'marszczy')
  const glo9 = T(9, 'głowica')
  const wal9 = T(9, 'wałek')
  const zle = T(9, 'źle')
  const zgl = T(9, 'zgłoś')

  // ── przeloty tkaniny: w połowie przelotu płat zasłania cały kadr i pod nim zmienia się scena
  const M1 = mar - 0.06
  const M2 = s2 + 0.1
  const M3 = s3 - 0.02
  const M3b = tas3 - 0.12
  const M4 = s4 - 0.02
  const M5 = s5 - 0.02
  const M6 = s6 - 0.02
  const M7 = s7 - 0.02
  const M8 = s8 + 0.02
  const M9 = dal - 0.24
  const MM = [M1, M2, M3, M3b, M4, M5, M6, M7, M8, M9]

  /** siła fali: [chwila, wartość, czas zmiany] */
  const SILA: [number, number, number][] = [
    [0.05, 1, 1.5],
    [glo2 + 0.2, 0.9, 0.5],
    [sci - 0.04, 0.74, 0.3],
    [sze - 0.04, 0.64, 0.4],
    [nap - 0.06, 0.44, 0.24],
    [kli - 0.04, 0.3, 0.2],
    [pkr - 0.1, 0.2, 0.4],
    [naj, 0.13, 1],
    [DK[0], 0.05, 0.9],
    [GOR + 0.02, 0.72, 0.5],
    [M8 - 0.12, 0, 0.3],
    [M9 - 0.14, 0.85, 0.34],
    [glo9 - 0.3, 0.42, 0.4],
    [zle - 0.08, 1.05, 0.4],
  ]
  const A = (t: number) => SILA.reduce((a, [od, v, dl]) => lerp(a, v, k(t, od, od + dl, IO)), 0.16)
  /** naprężenie: pas drga po każdym szarpnięciu */
  const DRG = [nap + 0.16, kli, M8 + 0.24]
  const drgnie = (t: number) => DRG.reduce((s, a) => s + drga(t, a, 7, 6), 0)

  /** pas tkaniny przez cały kadr (y = środek, hw = pół wysokości w px); przod = przed sceną, przy dolnym brzegu */
  const pas = (d: Drukarka, t: number, o: { y?: number; hw?: number; przod?: boolean; brzeg?: number; a?: number; cien?: number } = {}) => {
    const { y = 700, hw = 150, przod = false, brzeg = 0.55 * hw, a = A(t), cien: c = 0.3 } = o
    const p = tkanina(d)[przod ? 'przod' : 'tlo']
    p.m.visible = true
    p.uP.value.set(y + 0.1 * hw * drgnie(t), hw, a, brzeg)
    p.uX.value.set(-1e4, 1e4, 300 * t, t)
    p.uC.value = c
    plat(d, t)
  }
  const plat = (d: Drukarka, t: number) => {
    const m = MM.find((q) => Math.abs(t - q) < DLP / 2)
    if (m === undefined) return
    const s = (2060 + DLUG) * k(t, m - DLP / 2, m + DLP / 2, SIN)
    const p = tkanina(d).plat
    p.m.visible = true
    p.uP.value.set(540, 800, A(t), 0)
    p.uX.value.set(1990 - s, 1990 - s + DLUG, s + 700 * MM.indexOf(m), t)
    p.uC.value = 0.34
  }
  const DOL = { y: 1034, hw: 74, przod: true }

  // ═════ 1. Drukarka drukuje, za nią faluje czarna taśma, coraz mocniej ═════
  const k1: Kl[] = [
    { t: 0, az: -17, el: 6, d: 113, cel: [0, 21.4, 0], fov: 28 },
    { t: M1 + 0.4, az: -4, el: 7, d: 106, cel: [0, 21.4, 0], fov: 28 },
  ]
  const P1 = (t: number) => 10 * SKOK + bieg(t, -0.6, s2 + 0.6, 9)
  const w1 = haslo({ tx: H.w, ref: lot(1.2, k1, { dryf: 0 }), gora: GORA200, szer: 0.72 })
  B.ujecie({
    od: 0,
    doo: M1 + 0.02,
    poza: (d, t) => {
      const c = lot(t, k1)
      gotowa(d)
      d.etykiety({ posuw: P1(t), wystaje: 2.5 * SKOK, druk: 'druk', ugiecie: 0.8 })
      d.wydruk.kreski(1, 1.6)
      pas(d, t)
      w1(d, c, 1 - k(t, M1 - 0.36, M1 - 0.24), TUSZ)
      return { kadr: c, ust: jasno(cien(c)) }
    },
  })
  B.dz('druk', 0, 0.5, { dl: M1 })
  B.dz('marszcz', 0.5, 0.6)
  B.dz('marszcz', 1.5, 0.8)

  // ═════ 1b. Wnętrze: pomarszczona taśma idzie pod głowicę, z przodu wychodzi etykieta z kreskami ═════
  const ety = T(1, 'etykietach')
  const RED = uko - 0.42
  const k1b: Kl[] = [
    { t: M1 - 0.3, az: 9, el: 3, d: 27, cel: [2.1, 18.6, 18], fov: 28 },
    { t: ety - 0.34, az: 2, el: 4, d: 25, cel: [2.1, 18.0, 18], fov: 28 },
    { t: ety + 0.14, az: -2, el: 24, d: 26, cel: [1.9, 10.6, 21], fov: 28 },
    { t: RED + 0.5, az: -6, el: 27, d: 24, cel: [1.9, 10.2, 21.4], fov: 28 },
  ]
  B.ujecie({
    od: M1,
    doo: RED + 0.5,
    poza: (d, t) => {
      d.obudowa(false)
      folia(d, { rz: 3.3, rn: 1.9, posuw: P1(t), zm: 1.1 })
      d.etykiety({ posuw: P1(t), wystaje: 2.3 * SKOK, druk: 'druk', ugiecie: 0.6 })
      d.wydruk.kreski(1, 1.6)
      const c = lot(t, k1b)
      plat(d, t)
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
    },
  })
  B.napis('taśma się marszczy', mar + 0.2, ety - 0.2)
  B.dz('marszcz', M1 + 0.34, 0.9)
  B.dz('szum', ety, 0.4)
  B.dz('druk', M1, 0.4, { dl: RED - M1 })
  const k1c: Kl[] = [
    { t: RED - 0.1, az: 15, el: 6, d: 105, cel: [0, 21.4, 0], fov: 28 },
    { t: s2 + 0.5, az: 6, el: 6, d: 109, cel: [0, 21.4, 0], fov: 28 },
  ]
  const WC = RED + 0.32
  const w1c = haslo({ tx: 'UKOŚNE KRESKI', ref: lot(uko + 0.4, k1c, { dryf: 0 }), gora: GORA200, szer: 0.84 })
  B.ujecie({
    od: RED,
    doo: M2 + 0.02,
    krag: { p: [1.9, 9.6, 22], dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k1c)
      gotowa(d)
      d.etykiety({ posuw: P1(t), wystaje: 2.5 * SKOK, druk: 'druk', ugiecie: 0.8 })
      d.wydruk.kreski(1, 2)
      pas(d, t)
      w1c(d, c, oknoSlowa(t, WC, M2 - 0.24), '#FFFFFF', { dy: -0.9 * (1 - k(t, WC, WC + 0.24, OUT)) })
      return { kadr: c, ust: czerwono(cien(c)) }
    },
  })
  B.dz('lampka', RED, 0.7)
  B.dz('uderzenie', WC + 0.04, 1)
  B.dz('druk', RED, 0.4, { dl: s2 - RED })

  // ═════ 2. Taśma od nowa: pokrywa, głowica w górę, pomarszczona taśma zjeżdża z trzpieni; żółte zalanie: głowica gorąca ═════
  const otw = T(2, 'otwórz')
  const pok = T(2, 'pokrywę')
  const pod2 = T(2, 'podnieś')
  const ZOL = uwa + 0.02
  const GLOW: V3 = [2.7, 16.48, 16.14] // pasek grzejny podniesionej głowicy
  const k2: Kl[] = [
    { t: M2 - 0.3, az: 14, el: 7, d: 104, cel: [0, 18.6, 0], fov: 28 },
    { t: otw - 0.1, az: 40, el: 11, d: 96, cel: [0, 18, 1], fov: 28 },
    { t: pok + 0.4, az: 54, el: 12, d: 74, cel: [1.6, 18, 5], fov: 28 },
    { t: glo2, az: 56, el: 12, d: 56, cel: [2.6, 17.8, 8.4], fov: 28 },
    { t: ZOL + 0.2, az: 44, el: 9, d: 44, cel: [2.8, 16.6, 12], fov: 28 },
    { t: s3 + 0.4, az: 28, el: 5, d: 38, cel: [2.6, 16.4, 13.4], fov: 28 },
  ]
  const poza2 = (zolte: boolean): Poza => (d, t) => {
    gotowa(d)
    d.otworz(k(t, otw + 0.06, pok + 0.44, IOQ) + 0.012 * drga(t, pok + 0.44, 5, 7))
    const gl = k(t, pod2 - 0.02, pod2 + 0.44, IO)
    otwarta(d, 0.95 * gl)
    const w = k(t, glo2 + 0.06, glo2 + 0.6, IN)
    if (w < 1) {
      folia(d, { rz: 3.0, rn: 2.2, posuw: 8, zm: 1.1, kat: 0.475 * gl })
      przesunTasme(d, 60 * w)
    }
    d.etykiety({ posuw: 12 * SKOK + 3.4, wystaje: 3.4, druk: 'druk', ugiecie: 0.75 })
    d.wydruk.kreski(1, 1.4)
    const c = lot(t, k2)
    pas(d, t, { y: lerp(700, 860, k(t, otw, pod2, IO)) })
    return { kadr: c, ust: zolte ? zalane(ZOLTE, cien(c)) : jasno(cien(c)) }
  }
  B.ujecie({ od: M2, doo: ZOL + 0.6, poza: poza2(false) })
  B.ujecie({ od: ZOL, doo: M3 + 0.02, krag: { p: GLOW, dl: 0.42 }, poza: poza2(true) })
  B.napis('załóż taśmę od nowa', T(2, 'załóż') - 0.04, otw - 0.06)
  B.napis('podnieś głowicę', pod2 - 0.04, uwa - 0.12)
  B.napis('głowica może być gorąca', T(2, 'może') - 0.04, M3 - 0.32)
  B.N.push({
    od: goz - 0.1,
    doo: M3 - 0.1,
    el: (t, c) => (
      <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
        {[0, 1].map((i) => {
          const u = k(t, goz - 0.04 + i * 0.16, goz + 0.5 + i * 0.16, OUT)
          if (u <= 0 || u >= 1) return null
          const [x, y] = naEkran(c, GLOW)
          return <circle key={i} cx={x} cy={y} r={lerp(30, 230, u)} fill="none" stroke={CZERW} strokeWidth={lerp(18, 6, u)} opacity={1 - k(u, 0.5, 1)} />
        })}
      </svg>
    ),
  })
  B.dz('pokrywa', otw + 0.24, 0.8)
  B.dz('dzwignia', pod2 + 0.2, 0.9)
  B.dz('wysun', glo2 + 0.4, 0.7)
  B.dz('lampka', ZOL, 0.9)
  B.dz('syk', goz, 0.5)

  // ═════ 3. Rolka i pusta gilza na trzpienie, do samej ścianki ═════
  const rol = T(3, 'rolkę')
  const gil = T(3, 'gilzę')
  const trz = T(3, 'trzpienie')
  const pce = T(4, 'przeciągnij')
  const pod4 = T(4, 'pod')
  const naw = T(4, 'nawiń')
  const kil = T(4, 'kilka')
  const gla = T(4, 'gładka')
  const ruch = nawlekanie({ rol, gil, sci, pce, pod: pod4 + 0.04, gora: pod4 + 0.6, naw: naw + 0.4, obr: kil - 0.1, nap: nap - 0.02, opu: nap + 0.16, zab: s5 - 0.24 }, H.w)
  const wnetrze = (d: Drukarka, t: number) => {
    d.obudowa(false)
    d.czesci.sciana.visible = true
    d.rolka.visible = d.wieszak.visible = false
    d.etykiety({ posuw: 10.6, wystaje: 2.2, druk: 'puste', ugiecie: 0.75, od: -9 })
    d.rolka.visible = false
    d.barwiaca = (o) => folia(d, o ?? {})
    ruch(d, t)
    delete (d as Partial<Drukarka>).barwiaca
  }
  const k3: Kl[] = [
    { t: M3 - 0.3, az: 74, el: 10, d: 60, cel: [2, 18.6, 7], fov: 28 },
    { t: gil + 0.2, az: 62, el: 12, d: 54, cel: [2.6, 18.6, 7.4], fov: 28 },
    { t: trz + 0.1, az: 34, el: 16, d: 44, cel: [1.6, 18.6, 9], fov: 28 },
    { t: sci, az: 20, el: 18, d: 36, cel: [0.4, 18.8, 10], fov: 28 },
    { t: M3b + 0.3, az: 14, el: 19, d: 34, cel: [0.2, 18.8, 10], fov: 28 },
  ]
  B.ujecie({
    od: M3,
    doo: M3b + 0.02,
    poza: (d, t) => {
      wnetrze(d, t)
      pas(d, t, DOL)
      const c = lot(t, k3)
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
    },
  })
  B.podpis('rolka', [7.4, 23.4, 4.2], rol + 0.42, trz - 0.1, -270, -150)
  B.podpis('pusta gilza', [7.4, 19.6, 11.1], gil + 0.36, trz + 0.1, 330, 210)
  B.napis('do samej ścianki', T(3, 'do') - 0.04, M3b - 0.32)
  B.dz('nasun', rol + 0.24, 0.6)
  B.dz('nasun', gil + 0.24, 0.6)
  B.dz('uderzenie', sci + 0.1, 0.9)
  B.dz('klik', sci + 0.1, 0.6)

  // ═════ 3b. Schemat: etykieta leży na taśmie, taśma wystaje z obu stron ═════
  const ety3 = T(3, 'etykiety')
  const [YS, HT, HE] = [560, 300, 208]
  const POZ3: Poza = (d, t) => {
    tylkoPustka(d)
    pas(d, t, { y: YS, hw: HT, brzeg: 20, cien: 0.34 })
    return { kadr: lot(t, [{ t: 0, az: 0, el: 0, d: 60, cel: [0, 60, 0], fov: 28 }], { dryf: 0 }), ust: jasno({ podloga: false }) }
  }
  B.ujecie({ od: M3b, doo: M4 + 0.02, poza: POZ3 })
  B.N.push({
    od: M3b + 0.05,
    doo: M4 + 0.02,
    el: (t) => {
      const wj = k(t, M3b + 0.14, M3b + 0.66, OUT)
      const wy = k(t, M4 - 0.3, M4, IN)
      const x = lerp(2400, 960, wj) - 2300 * wy
      const y = YS + 5 * Math.sin(t * 2.1)
      const mt = k(t, sze - 0.08, sze + 0.34, OUT)
      const me = k(t, ety3 - 0.1, ety3 + 0.26, OUT)
      const Wym = ({ X, h, u, kol }: { X: number; h: number; u: number; kol: string }) =>
        u > 0.01 ? (
          <path d={`M${X} ${YS - h * u}V${YS + h * u}M${X - 34} ${YS - h * u}h68M${X - 34} ${YS + h * u}h68`} stroke={kol} strokeWidth={11} fill="none" strokeLinecap="round" />
        ) : null
      let u = 60
      const KR = Array.from({ length: 46 }, (_, i) => {
        const g = [5, 9, 4, 13, 7, 5, 11, 4][(i * 5 + (i >> 2)) % 8]
        const r = i % 2 ? null : <rect key={i} x={u - 300} y={6} width={g} height={HE - 62} fill="#121417" />
        u += g + 1
        return u < 540 ? r : null
      })
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, fontFamily: FONT }}>
          <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
            <rect x={-300} y={-HE} width={600} height={2 * HE} rx={20} fill="#FBFBF8" style={{ filter: 'drop-shadow(0 14px 22px rgba(0,0,0,.5))' }} />
            <text x={-242} y={-HE + 122} fontSize={76} fontWeight={800} fill="#121417" letterSpacing="-0.02em">
              PALETA 0417
            </text>
            {KR}
          </g>
          <g transform={`translate(${-2300 * wy} 0)`}>
            <Wym X={1500} h={HT - 8} u={mt} kol="#FFFFFF" />
            <Wym X={420} h={HE} u={me} kol="#FFFFFF" />
          </g>
        </svg>
      )
    },
  })
  B.napis('taśma', sze - 0.04, M4 - 0.34, { x: 1690, y: YS - 40, rozm: 58 })
  B.napis('etykieta', ety3 - 0.06, M4 - 0.34, { x: 230, y: YS - 40, rozm: 58 })
  B.napis('taśma szersza niż etykiety', sze - 0.02, M4 - 0.32)
  B.dz('nasun', M3b + 0.4, 0.6)
  B.dz('klik', sze + 0.1, 0.7)
  B.dz('klik', ety3 + 0.04, 0.7)

  // ═════ 4. Taśma pod głowicą i na gilzę, kilka obrotów: fala na niej znika, taśma napina się ═════
  const k4: Kl[] = [
    { t: M4 - 0.3, az: 52, el: 10, d: 44, cel: [2, 17, 10], fov: 28 },
    { t: pod4 - 0.1, az: 82, el: 4, d: 42, cel: [3, 15.2, 11], fov: 28 },
    { t: naw + 0.1, az: 86, el: 4, d: 40, cel: [3, 15.8, 11.6], fov: 28 },
    { t: kil - 0.1, az: 52, el: 8, d: 35, cel: [2.4, 17.2, 14], fov: 28 },
    { t: kil + 0.7, az: 12, el: 5, d: 28, cel: [2.1, 17.2, 17.6], fov: 28 },
    { t: nap, az: 0, el: 3, d: 25, cel: [2.1, 17.2, 18], fov: 28 },
    { t: M5 + 0.4, az: -8, el: 4, d: 28, cel: [2.1, 16.6, 18], fov: 28 },
  ]
  B.ujecie({
    od: M4,
    doo: M5 + 0.02,
    poza: (d, t) => {
      wnetrze(d, t)
      pas(d, t, DOL)
      const c = lot(t, k4)
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
    },
  })
  B.napis('pod głowicą', pod4 - 0.06, naw - 0.1)
  B.napis('na pustą gilzę', T(4, 'pustą') - 0.1, T(4, 'zrób') - 0.02)
  B.napis('kilka obrotów', kil - 0.06, gla - 0.14)
  B.napis('gładka i napięta', gla - 0.02, M5 - 0.32)
  B.dz('marszcz', pce + 0.2, 0.5)
  B.dz('wysun', pod4 + 0.3, 0.5)
  B.dz('wysun', naw + 0.3, 0.4)
  for (let i = 0; i < 4; i++) B.dz('wysun', kil + 0.16 + i * 0.36, 0.36)
  B.dz('napiecie', nap, 1)
  B.dz('dzwignia', s5 - 0.24, 0.8)

  // ═════ 5. Końcówki obu trzpieni w prawo, aż klikną; na końcu linia pokazuje, że stoją równo ═════
  const wyc = T(5, 'wyciągnij')
  const obi = T(5, 'obie')
  const tak = T(5, 'tak')
  const wyK = (t: number) => 0.78 * k(t, wyc + 0.1, kli - 0.24, IO) + 0.22 * k(t, kli - 0.12, kli, IN) + 0.05 * drga(t, kli, 9, 10)
  const k5: Kl[] = [
    { t: M5 - 0.3, az: 74, el: 9, d: 31, cel: [5.4, 20.2, 7.6], fov: 28 },
    { t: wyc + 0.4, az: 60, el: 13, d: 28, cel: [6.4, 20.4, 7.6], fov: 28 },
    { t: kli, az: 48, el: 17, d: 24, cel: [7, 20.6, 7.6], fov: 28 },
    { t: obi - 0.3, az: 44, el: 24, d: 27, cel: [6.4, 20.4, 7.6], fov: 28 },
    { t: tak, az: 30, el: 54, d: 32, cel: [5.4, 20.4, 7.8], fov: 28 },
    { t: M6 + 0.4, az: 26, el: 58, d: 31, cel: [5.4, 20.4, 7.8], fov: 28 },
  ]
  B.ujecie({
    od: M5,
    doo: M6 + 0.02,
    poza: (d, t) => {
      d.obudowa(false)
      d.czesci.sciana.visible = true
      d.rolka.visible = d.wieszak.visible = false
      d.etykiety({ posuw: 10.6, wystaje: 2.2, druk: 'puste', ugiecie: 0.75, od: -9 })
      d.rolka.visible = false
      folia(d, { rz: 3.4, rn: 1.78, posuw: 4 })
      d.koncowka(0, wyK(t))
      d.koncowka(1, wyK(t))
      pas(d, t, DOL)
      const c = lot(t, k5)
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
    },
  })
  const KON = (i: number, x = 0): V3 => [8.9 + x, (i ? TRZ_P : TRZ_T)[1], (i ? TRZ_P : TRZ_T)[0]]
  B.N.push({
    od: wyc,
    doo: M6,
    el: (t, c) => {
      const sz = k(t, wyc + 0.04, wyc + 0.34, OUT) * (1 - k(t, kli - 0.06, kli + 0.1, IN))
      const l = k(t, obi - 0.04, tak + 0.12, IO) * (1 - k(t, M6 - 0.3, M6 - 0.16))
      const [a, b] = [naEkran(c, [8.8, TRZ_T[1], TRZ_T[0] - 3.4]), naEkran(c, [8.8, TRZ_P[1], TRZ_P[0] + 3.2])]
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
          {sz > 0.01 &&
            [0, 1].map((i) => {
              const [p, q] = [naEkran(c, KON(i, 0.7 + 1.1 * wyK(t))), naEkran(c, KON(i, 0.7 + 1.1 * wyK(t) + 2.4 * sz))]
              const al = Math.atan2(q[1] - p[1], q[0] - p[0])
              const g = (s: number) => `${(q[0] - 40 * Math.cos(al + s)).toFixed(1)} ${(q[1] - 40 * Math.sin(al + s)).toFixed(1)}`
              return <path key={i} d={`M${p[0]} ${p[1]}L${q[0]} ${q[1]}M${g(0.7)}L${q[0]} ${q[1]}L${g(-0.7)}`} stroke={TUSZ} strokeWidth={15} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            })}
          {l > 0.01 && <path d={`M${a[0]} ${a[1]}L${lerp(a[0], b[0], l)} ${lerp(a[1], b[1], l)}`} stroke={ZIEL} strokeWidth={13} strokeLinecap="round" />}
        </svg>
      )
    },
  })
  B.napis('wyciągnij obie końcówki', T(5, 'końcówki') - 0.1, kli - 0.28)
  B.napis('aż klikną', kli - 0.1, T(5, 'wtedy') + 0.02)
  B.napis('normalne napięcie', T(5, 'taśma') - 0.04, obi - 0.1)
  B.napis('obie tak samo', obi - 0.02, M6 - 0.32)
  B.dz('wysun', wyc + 0.6, 0.5)
  B.dz('klik', kli, 1)
  B.dz('prasa', kli, 0.4)
  B.dz('napiecie', kli + 0.04, 0.6)
  B.dz('dotyk', tak, 0.7)

  // ═════ 6. Docisk: dwa pokrętła na tę samą wartość, potem razem w dół do najmniejszego, przy którym druk jest wyraźny ═════
  const doc = T(6, 'docisk')
  const dwo = T(6, 'dwoma')
  const [n1, n2, n3, n4] = [naj - 0.16, naj + 0.12, naj + 0.4, wyr - 0.52]
  const ob = (t: number) => 3 - 0.5 * (k(t, n1, n1 + 0.2, IO) + k(t, n2, n2 + 0.2, IO) + k(t, n3, n3 + 0.2, IO) - k(t, n4, n4 + 0.2, IO))
  const zew = (t: number) => (t < n1 ? lerp(1.5, 3, k(t, dwo - 0.2, pkr + 0.16, IO)) : ob(t))
  const DR = [dwo - 0.1, n1 + 0.12, n2 + 0.12, n3 + 0.12, n4 + 0.12]
  const P6 = (t: number) => 20 * SKOK + 0.2 + bieg(t, M6 - 0.4, doc, 6) + wysun(t, DR[0], pkr + 0.2, SKOK) + DR.slice(1).reduce((s, a, i) => s + wysun(t, a, a + (i < 3 ? 0.24 : 0.44), (i < 3 ? 1 : 2) * SKOK), 0) + bieg(t, wyr + 0.2, M7 + 0.4, 6)
  const k6: Kl[] = [
    { t: M6 - 0.3, az: 14, el: 15, d: 37, cel: [2, 15.4, 17], fov: 28 },
    { t: doc + 0.2, az: 6, el: 14, d: 31, cel: [2, 15.3, 17], fov: 28 },
    { t: pkr + 0.2, az: 1, el: 15, d: 31, cel: [2, 15.0, 17.2], fov: 28 },
    { t: naj + 0.1, az: -2, el: 17, d: 36, cel: [2, 13.4, 18.6], fov: 28 },
    { t: M7 + 0.3, az: -6, el: 19, d: 35, cel: [2, 13.0, 19], fov: 28 },
  ]
  B.ujecie({
    od: M6,
    doo: M7 + 0.02,
    poza: (d, t) => {
      d.obudowa(false)
      d.kalka.visible = d.wieszak.visible = false
      d.etykiety({ posuw: P6(t), wystaje: 2.3 * SKOK, druk: 'druk', ugiecie: 0.8 })
      const ZM: { t: number; l: number; p: number }[] = [
        { t: pkr + 0.02, l: 1, p: 1 },
        { t: n3 + 0.1, l: 0.42, p: 0.42 },
        { t: n4 + 0.1, l: 1, p: 1 },
      ]
      d.wydruk.gestosc({ od: -1e6, l: 1, p: 0.3 }, ...ZM.filter((z) => t > z.t).map((z) => ({ od: P6(z.t) + 1.75, l: z.l, p: z.p })))
      d.docisk(ob(t), zew(t))
      const c = lot(t, k6)
      for (const i of [0, 1]) d.skala(i, k(t, M6 + 0.2, M6 + 0.5, OUT), azDo(c, i), TUSZ, 1.2)
      pas(d, t, { y: 1030, hw: 78, przod: true })
      return { kadr: c, ust: jasno({ podloga: false, cienR: 18, cienCel: [2, 13, 15] }) }
    },
  })
  B.napis('wyrównaj docisk', T(6, 'wyrównaj') + 0.02, T(6, 'ustaw') - 0.12)
  B.napis('najmniejszy z wyraźnym drukiem', T(6, 'ustaw') - 0.02, M7 - 0.32)
  B.dz('pokretlo', dwo + 0.1, 1)
  for (const a of [n1, n2, n3, n4]) B.dz('pokretlo', a + 0.1, 0.8)
  for (const a of DR) B.dz('druk', a, 0.4, { dl: 0.24 })
  B.dz('druk', wyr, 0.35, { dl: M7 - wyr })

  // ═════ 7. Zaczernienie w dół: z lewej okno sterownika (ZT220) albo ekran (ZT230), z prawej taśma, na której znikają fałdy ═════
  const EA = s7 + 0.3
  const EB = T(7, 'gorąca') - 0.42
  const PODZ = 1200
  const X = (t: number) => PODZ * k(t, EA, EA + 0.46, IOQ) * (1 - k(t, EB, EB + 0.42, IOQ))
  const ZAR = EB + 0.34
  const zm7 = (t: number) => (t < GOR - 0.1 ? 0.5 * (1 - k(t, DK[0], DK[3] + 0.3, IO)) : 1.15 * k(t, GOR - 0.02, GOR + 0.7, IO))
  const k7: Kl[] = [
    { t: M7 - 0.3, az: 10, el: 4, d: 34, cel: [2.1, 16.6, 18], fov: 28 },
    { t: EA + 0.5, az: 2, el: 4, d: 40, cel: [2.1, 16.4, 18], fov: 28 },
    { t: EB, az: -2, el: 4, d: 39, cel: [2.1, 16.4, 18], fov: 28 },
    { t: GOR + 0.5, az: 0, el: 4, d: 27, cel: [2.1, 17.4, 18], fov: 28 },
    { t: M8 + 0.4, az: -5, el: 5, d: 25.5, cel: [2.1, 17.4, 18], fov: 28 },
  ]
  const poza7 = (gorac: boolean): Poza => (d, t) => {
    d.obudowa(false)
    folia(d, { rz: 3.3, rn: 1.9, posuw: 6 * (t - s7) + 8, zm: zm7(t) })
    d.etykiety({ posuw: 20 * SKOK + 6 * (t - s7), wystaje: 2.3 * SKOK, druk: 'druk', ugiecie: 0.8 })
    const c = wBok(lot(t, k7), 0.3125 * (X(t) / PODZ))
    pas(d, t, { y: 1030, hw: 78, przod: true })
    return { kadr: c, ust: gorac ? czerwono({ ...cien(c), podloga: false }) : jasno({ ...cien(c), podloga: false }) }
  }
  B.ujecie({ od: M7, doo: ZAR + 0.6, poza: poza7(false) })
  // lewa część wjeżdża i wyjeżdża razem z krawędzią podziału
  const lewa = (t: number) => (X(t) > 1 ? `M0 0H${X(t).toFixed(1)}V1080H0Z` : 'M0 0Z')
  const srL = (t: number) => (X(t) - PODZ / 2 - 960) / 1920
  const KONL = EB + 0.44
  if (Z230) {
    const zmn = T(7, 'zmniejsz')
    const KROKI: { t: number; kl: number; lcd: StanLcd }[] = [
      { t: zmn + 0.06, kl: KL.lewy, lcd: { menu: 0 } },
      { t: zac, kl: KL.ok, lcd: poz('DARKNESS', '19.0') },
      ...DK.map((t, i) => ({ t: t + 0.16, kl: KL.wDol as number, lcd: poz('DARKNESS', `${18 - i}.0`) })),
    ]
    const kP: Kl[] = [
      { t: EA, az: -7, el: 5, d: DP * 0.92, cel: [-8.05, 20.7, 21.3], fov: 28 },
      { t: DK[0], az: -2, el: 5, d: DP * 0.84, cel: [-8.05, 20.8, 21.3], fov: 28 },
      { t: KONL, az: 4, el: 5, d: DP * 0.82, cel: [-8.05, 20.8, 21.3], fov: 28 },
    ]
    const pozaP: Poza = (d, t) => {
      panel(d, GOTOWA)
      let s: StanLcd = RDY
      for (const z of KROKI) if (t >= z.t + 0.08) s = z.lcd
      d.lcd(s)
      for (const kl of new Set(KROKI.map((z) => z.kl))) d.wcisnij(kl, Math.max(...KROKI.filter((z) => z.kl === kl).map((z) => wcis(t, z.t))))
      const c = wBok(lot(t, kP, { dryf: 0.4 }), srL(t))
      return { kadr: c, ust: jasno(cien(c)) }
    }
    B.ujecie({ od: EA, doo: KONL, poza: pozaP, sc: lewa })
    for (const z of KROKI) {
      B.R.push({ i: z.kl, od: z.t - 0.08, doo: z.t + 0.12, poza: pozaP })
      B.dz('dotyk', z.t, 0.9)
      B.dz('klik', z.t + 0.02, 0.6)
    }
  } else {
    const M = monitorOkien([-46, 0, -4], 0)
    const kM: Kl[] = [
      M.kam(EA, 640, 58, { az: 5 }),
      M.kam(EA + 0.75, 674, 46, { az: 2 }),
      M.kam(DK[3], 674, 44.5, { az: 0 }),
      M.kam(KONL, 674, 43.5, { az: -2 }),
    ]
    const pozaM: Poza = (d, t) => {
      const n = DK.filter((a) => t >= a).length
      const W = [warstwa('druk-zt220', DRUK)]
      if (n < 4) W.push(warstwa(n ? `druk-z${19 - n}` : 'druk-z19b', DRUK))
      d.op.pokazMonitor([-46, 0, -4], 0, { warstwy: W })
      const c = wBok(lot(t, kM, { dryf: 0.4 }), srL(t))
      return { kadr: c, ust: jasno({ ...cien(c), cienCel: [-46, 20, 0] }) }
    }
    B.ujecie({ od: EA, doo: KONL, poza: pozaM, sc: lewa })
    const PZ = M.srodek(DRUK, DRUK.zacz)
    B.N.push({ od: zac - 0.2, doo: EB + 0.02, poza: pozaM, el: (t, c) => <Obwod t={t} od={zac - 0.2} doo={EB + 0.02} kadr={c} P={M.rogi(DRUK, DRUK.zacz)} kol={ZOLTE} ods={8} /> })
    B.N.push({
      od: EA + 0.4,
      doo: EB + 0.02,
      poza: pozaM,
      el: (t, c) => {
        const a: V3 = [PZ[0] + 4.4, PZ[1] - 8, PZ[2]]
        const b: V3 = [PZ[0] + 3.7, PZ[1] - 0.1, PZ[2]]
        return <Kursor t={t} od={EA + 0.4} doo={EB + 0.02} kadr={c} p={lerp3(a, b, k(t, EA + 0.5, DK[0] - 0.1, IO))} klik={DK} />
      },
    })
    for (const a of DK) B.dz('klik', a, 0.8)
  }
  B.N.push({ od: EA, doo: KONL, el: (t) => <div style={{ position: 'absolute', left: X(t) - 5, top: 0, width: 10, height: 1080, background: '#FFFFFF', opacity: X(t) > 8 ? 1 : 0 }} /> })
  B.napis('niższe zaczernienie', zac - 0.06, EB - 0.02, { x: PODZ + (1920 - PODZ) / 2, y: 74, rozm: 54 })
  B.dz('wysun', EA + 0.24, 0.6)
  B.dz('druk', M7 + 0.3, 0.3, { dl: EB - M7 - 0.3 })
  B.dz('wysun', EB + 0.2, 0.5)
  // za gorąca głowica: czerwień z głowicy, fałdy wracają
  B.ujecie({ od: ZAR, doo: M8 + 0.02, krag: { p: [2.6, 14.4, 18], dl: 0.4 }, poza: poza7(true) })
  B.napis('za gorąca głowica marszczy taśmę', GOR + 0.24, M8 - 0.32)
  B.dz('prad', ZAR, 0.6)
  B.dz('lampka', ZAR + 0.04, 0.8)
  B.dz('marszcz', GOR + 0.3, 1)

  // ═════ 8. Płat wchodzi pofalowany, a schodzi gładki: taśma napięta na prosto, zieleń z diody STATUS, czysta etykieta, GOTOWE ═════
  const et8 = T(8, 'etykieta')
  const czy = T(8, 'czysta')
  const got = T(8, 'gotowe')
  const P8 = (t: number) => 30 * SKOK + 0.2 + bieg(t, M8 - 0.3, M9 + 0.4, 9)
  const k8: Kl[] = [
    { t: M8 - 0.3, az: 14, el: 7, d: 108, cel: [0, 19.4, 0], fov: 28 },
    { t: MOC + 0.3, az: 11, el: 7, d: 100, cel: [0, 18.8, 1], fov: 28 },
    { t: et8 + 0.24, az: 4, el: 10, d: 72, cel: [0.4, 15.4, 9], fov: 28 },
    { t: czy + 0.1, az: 1, el: 10, d: 71, cel: [0.4, 15.4, 9], fov: 28 },
    { t: got - 0.06, az: -9, el: 6, d: 106, cel: [0, 21.4, 0], fov: 28 },
    { t: M9 + 0.4, az: -14, el: 6, d: 108, cel: [0, 21.4, 0], fov: 28 },
  ]
  const w8 = haslo({ tx: 'GOTOWE', ref: lot(got + 0.5, k8, { dryf: 0 }), gora: GORA200, szer: 0.74 })
  const poza8 = (ziel: boolean): Poza => (d, t) => {
    const c = lot(t, k8)
    gotowa(d)
    d.etykiety({ posuw: P8(t), wystaje: 2.5 * SKOK, druk: 'druk', ugiecie: 0.8 })
    pas(d, t, { y: lerp(700, 560, k(t, et8 - 0.3, et8 + 0.24, IO) * (1 - k(t, czy + 0.1, got - 0.06, IO))) })
    if (ziel) w8(d, c, oknoSlowa(t, got - 0.06, M9 - 0.24), '#FFFFFF', { dy: -0.9 * (1 - k(t, got - 0.06, got + 0.18, OUT)) })
    return { kadr: c, ust: ziel ? zalane(ZIEL, cien(c)) : jasno(cien(c)) }
  }
  B.ujecie({ od: M8, doo: MOC + 0.6, poza: poza8(false) })
  B.ujecie({ od: MOC, doo: M9 + 0.02, krag: { p: L0, dl: 0.44 }, poza: poza8(true) })
  B.napis('taśma gładka', T(8, 'gładka') - 0.02, et8 - 0.1)
  B.napis('etykieta czysta', et8 + 0.02, got - 0.22)
  B.dz('napiecie', M8 + 0.24, 1)
  B.dz('lampka', MOC, 1)
  B.dz('uderzenie', got, 1)
  B.dz('druk', M8 + 0.3, 0.35, { dl: M9 - M8 - 0.4 })

  // ═════ 9. Fala wraca: taśma biegnie między głowicą a wałkiem; gdy stoją krzywo, faluje najmocniej ═════
  const krz = (t: number) => k(t, zle - 0.1, zle + 0.28, SPR)
  const roz = (t: number) => k(t, glo9 - 0.14, glo9 + 0.34, IO)
  const k9: Kl[] = [
    { t: M9 - 0.3, az: 12, el: 8, d: 30, cel: [2.2, 16.6, 17], fov: 28 },
    { t: glo9 - 0.3, az: 8, el: 7, d: 32, cel: [2.4, 15.6, 17], fov: 28 },
    { t: wal9, az: 3, el: 4, d: 40, cel: [2.4, 13.6, 17], fov: 28 },
    { t: zle, az: 0, el: 4, d: 37, cel: [2.4, 13.4, 17], fov: 28 },
    { t: zgl + 0.4, az: -4, el: 4, d: 36, cel: [2.4, 13.4, 17], fov: 28 },
  ]
  const yS = (t: number, c: Kadr) => naEkran(c, [2.4, lerp(9, 12.55, roz(t)), 17])[1]
  B.ujecie({
    od: M9,
    poza: (d, t) => {
      d.obudowa(false)
      for (const g of [d.rolka, d.wieszak, d.czujnik, d.prowadnica]) g.visible = false
      d.tasma.g.visible = d.wydruk.g.visible = false
      samWalek(d)
      const w = k(t, glo9 - 0.48, glo9 + 0.02, IN)
      if (w < 1) {
        folia(d, { rz: 3.3, rn: 1.9, posuw: 8 + 5 * (t - M9), zm: 1.15 })
        przesunTasme(d, 60 * w)
      }
      d.kalka.visible = w < 1
      const r = roz(t)
      d.kalka.position.x = 60 * w
      d.glowica.position.y += 1.9 * r
      d.walek.position.y -= 2.4 * r
      d.glowica.rotation.z = 0.07 * krz(t)
      d.walek.rotation.z = -0.055 * krz(t)
      const c = lot(t, k9)
      pas(d, t, { y: yS(t, c), hw: lerp(70, 88, r), brzeg: 62 })
      return { kadr: c, ust: czerwono({ podloga: false, cienR: 16, cienCel: [2, 14, 15] }) }
    },
  })
  B.napis('taśma dalej się marszczy', M9 + 0.2, glo9 - 0.06)
  B.podpis('głowica', (t) => [6.4, 15.6 + 1.9 * roz(t), 18.6], glo9 + 0.12, zle - 0.12, 420, -170)
  B.podpis('wałek dociskowy', (t) => [6.4, WALEK[1] - 2.4 * roz(t), 17.9], wal9 - 0.04, zle - 0.12, 430, 130)
  B.napis('źle zamontowane', zle - 0.02, zgl - 0.16)
  B.dz('marszcz', M9 + 0.3, 0.9)
  B.dz('wysun', glo9 - 0.16, 0.6)
  B.dz('klik', glo9 + 0.2, 0.5)
  B.dz('klik', wal9, 0.5)
  B.dz('uderzenie', zle, 0.8)
  B.dz('marszcz', zle + 0.2, 0.9)

  for (const m of MM) B.dz('szum', m, 0.55)

  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: [2.4, 13.6, 18] })
  return q
}

export const Zt220MarszczenieTasmy = utworzFilm('ZT220', film, ['druk-zt220', 'druk-z19b', 'druk-z18', 'druk-z17', 'druk-z16'])
export const Zt230MarszczenieTasmy = utworzFilm('ZT230', film)
