import React from 'react'
import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TUSZ, drga, impuls, k, lerp } from '../hc100/wspolne'
import { azDo, wysun } from './Docisk'
import { CZERW, IOQ, bieg, czerwono, jasno, lot, type Kl } from './Film'
import { ET_X, POKR, SKOK, SZER, WALEK, tor, type Drukarka } from './model'
import { GORA200, GOTOWA, RDY } from './Zestaw200'
import { Budowa, SPOD, ZIEL, ZOLTE, azK, cien, czyscGlowice, czyscWalek, haslo, miesz, oknoSlowa, otwarta, panel, samaGlowica, scenaKoncowa, utworzFilm, wBok, zalane, type Koniec } from './Zestaw'
import type { Poza } from './Zasoby'

// ZT220 i ZT230: blado z jednej strony etykiety, czyli głowica dociska nierówno. Diody nie pokazują błędu.
// Motyw: waga. Przez cały film biegnie jeden poziom: linia za drukarką, oparta w środku kadru jak belka szali. Kadr opada na stronę, po której
// docisk jest słabszy (tam druk blednie). Na końcach belki stoją wartości obu pokręteł; pozycja wyżej podnosi swoją stronę.
// Gdy obie strony ważą tyle samo, linia staje w poziomie, a zieleń otwiera się wprost z niej. Nowe sceny też otwierają się z tej linii.
// „Lewa” strona etykiety to dla patrzącego z przodu strona przy ściance (tam stoi pokrętło wewnętrzne).

const BLADA = 0.24 // zaczernienie słabszej strony
const DOL = '#C4D0D8' // pole pod linią
const HW = 652 // wysokość linii (px) w kadrach ogólnych
const HM = 560 // i w zbliżeniach mechanizmu: tam, gdzie głowica dociska etykietę do wałka

// ───────────────────────── waga ─────────────────────────

/** kadr przechylony o st stopni: st > 0 = lewa strona niżej, st < 0 = prawa strona niżej */
const waga = (c: Kadr, st: number): Kadr => {
  const a = azK(c)
  const r = (st * Math.PI) / 180
  return { ...c, gora: [Math.sin(r) * Math.cos(a), Math.cos(r), -Math.sin(r) * Math.sin(a)] }
}
/** szala: w kolejnych chwilach dąży do nowego wychylenia i kołysze się, zanim stanie */
const szala = (st0: number, K: [number, number, number?][]) => (t: number) => {
  let v = st0
  let p = st0
  for (const [a, cel, mo = 1] of K) {
    const x = t - a
    if (x > 0) {
      const [w, z] = [8.4 * mo, 4.2 * mo]
      v += (cel - p) * (1 - Math.exp(-z * x) * (Math.cos(w * x) + (z / w) * Math.sin(w * x)))
    }
    p = cel
  }
  return v
}

type Linia = { m: THREE.Mesh; u: { uL: { value: THREE.Vector4 }; uK: { value: THREE.Color }; uB: { value: THREE.Color }; uR: { value: THREE.Vector2 } } }
const LINIE = new WeakMap<Drukarka, Linia>()
/** pole pod linią i sama linia, za drukarką: y = wysokość na środku kadru (px), st = przechył, gr = grubość linii (px) */
const belka = (d: Drukarka, y: number, st: number, o: { dol?: string; kol?: string; gr?: number } = {}) => {
  const { dol = DOL, kol = '#FFFFFF', gr = 10 } = o
  let q = LINIE.get(d)
  if (!q) {
    const u = { uL: { value: new THREE.Vector4() }, uK: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uR: { value: new THREE.Vector2(1920, 1080) } }
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShaderMaterial({
        uniforms: u,
        vertexShader: 'void main(){ gl_Position = vec4(position.xy * 2., .99999, 1.); }',
        fragmentShader: `uniform vec4 uL; uniform vec3 uK; uniform vec3 uB; uniform vec2 uR;
          void main(){
            float sk = 1920. / uR.x;
            vec2 p = gl_FragCoord.xy * sk;
            float s = (1080. - p.y - uL.x) * uL.z + (p.x - 960.) * uL.y; // odległość od linii, dodatnia pod nią
            float a = .7 * sk;
            float pod = smoothstep(-a, a, s);
            float li = 1. - smoothstep(uL.w - a, uL.w + a, abs(s));
            if (uL.w < .1) li = 0.;
            float al = max(pod, li);
            if (al < .002) discard;
            gl_FragColor = vec4(mix(uK, uB, li), al);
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
    LINIE.set(d, (q = { m, u }))
  }
  const r = (st * Math.PI) / 180
  q.m.visible = true
  q.u.uL.value.set(y, Math.sin(r), Math.cos(r), gr / 2)
  q.u.uK.value.set(dol)
  q.u.uB.value.set(kol)
}
/** wysokość linii w kolumnie x (px) */
const naLinii = (y: number, st: number, x: number) => y - Math.tan((st * Math.PI) / 180) * (x - 960)

/** nowa scena otwiera się z linii w górę i w dół; y, st = położenie linii w nowej scenie */
const zLinii = (a: number, y: number, st: (t: number) => number, dl = 0.46) => (t: number): string | null => {
  const u = k(t, a, a + dl, IOQ)
  if (u >= 1) return null
  if (u <= 0) return 'M0 0Z'
  const r = (st(t) * Math.PI) / 180
  const [ex, ey, nx, ny] = [Math.cos(r), -Math.sin(r), Math.sin(r), Math.cos(r)]
  const [L, h] = [1300, 6 + 800 * u]
  const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, v]) => `${(960 + s * L * ex + v * h * nx).toFixed(1)} ${(y + s * L * ey + v * h * ny).toFixed(1)}`)
  return `M${P.join('L')}Z`
}
/** białe krawędzie otwierającej się sceny */
const krawedzie = (B: Budowa, a: number, y: number, st: (t: number) => number, dl = 0.46, kol = '#FFFFFF') =>
  B.N.push({
    od: a,
    doo: a + dl,
    el: (t) => {
      const u = k(t, a, a + dl, IOQ)
      const h = 6 + 800 * u
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
          <g transform={`translate(960 ${y}) rotate(${-st(t)})`} stroke={kol} strokeWidth={12}>
            <path d={`M-1300 ${-h}H1300M-1300 ${h}H1300`} />
          </g>
        </svg>
      )
    },
  })

/** wartości pokręteł na końcach belki: W[i] = [chwila, wartość][] */
const Szalki: React.FC<{ t: number; od: number; doo: number; y: number; st: number; W: [number, number][][]; kol: (i: number) => string }> = ({ t, od, doo, y, st, W, kol }) => {
  const we = k(t, od, od + 0.4, OUT)
  const wy = k(t, doo - 0.24, doo, IN)
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }} fontFamily="InterHC, Inter, Arial, sans-serif">
      {W.map((w, i) => {
        const x = i ? 1748 : 172
        const h = naLinii(y, st, x)
        const j = w.filter(([a]) => t >= a).length - 1
        const v = w[Math.max(0, j)][1]
        const a = w[Math.max(0, j)][0]
        const sk = 1 + 0.12 * impuls(t, a, 0.34)
        return (
          <g key={i} transform={`translate(${x + (i ? 1 : -1) * 360 * (1 - we + wy)} ${h})`}>
            <g transform={`scale(${sk})`}>
              <circle r={104} fill="#FFFFFF" stroke={kol(i)} strokeWidth={16} style={{ filter: 'drop-shadow(0 10px 20px rgba(19,32,43,.28))' }} />
              <text textAnchor="middle" y={40} fontSize={112} fontWeight={800} letterSpacing="-0.04em" fill={TUSZ}>{String(v).replace('.', ',')}</text>
            </g>
            <g transform="translate(0 170)">
              <rect x={-128} y={-33} width={256} height={60} rx={14} fill="#FFFFFF" />
              <text textAnchor="middle" y={12} fontSize={40} fontWeight={700} letterSpacing="-0.02em" fill={TUSZ}>{i ? 'zewnętrzne' : 'wewnętrzne'}</text>
            </g>
          </g>
        )
      })}
    </svg>
  )
}
/** strzałka nacisku nad punktem 3D: L = długość (px), gr = grubość, st = przechył kadru */
const Nacisk: React.FC<{ x: number; y: number; L: number; gr: number; kol: string; st: number; op: number }> = ({ x, y, L, gr, kol, st, op }) => {
  if (L < 4 || op < 0.01) return null
  const g = gr * 1.05
  const dr = `M${-gr / 2} ${-L}H${gr / 2}V${-g}H${g}L0 0L${-g} ${-g}H${-gr / 2}Z`
  return (
    <g transform={`translate(${x} ${y}) rotate(${-st})`} opacity={op}>
      <path d={dr} fill={kol} stroke="#FFFFFF" strokeWidth={10} strokeLinejoin="round" paintOrder="stroke" />
    </g>
  )
}

/** sam mechanizm: głowica z pokrętłami, wałek i etykieta, bez obudowy i rolek */
const mechanizm = (d: Drukarka) => {
  d.obudowa(false)
  for (const g of [d.kalka, d.wieszak, d.rolka]) g.visible = false
}
const pokretlo = (i: number, dy = 0): V3 => [POKR[i].x, POKR[i].y + dy, POKR[i].z]
const schodki = (t: number, v0: number, K: [number, number][], dl = 0.32) => K.reduce((v, [a, b]) => lerp(v, b, k(t, a - dl, a, IO)), v0)

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const Z230 = H.w === 'ZT230'
  const [s2, s3, s4, s5, s6, s7, s8, s9] = [2, 3, 4, 5, 6, 7, 8, 9].map(S)
  const lcd = (d: Drukarka) => Z230 && d.lcd(RDY)
  const MOC = s8 + 0.5
  const PRZ = 6 // wychylenie szali (stopnie)

  // ═════ 1. Szala staje w poziomie; na „blado” kadr opada w lewo, a lewa strona druku blednie ═════
  const bla = T(1, 'blado')
  const ety1 = T(1, 'etykiety')
  const ZOL = bla - 0.02
  const st1 = szala(-7, [[0.02, 0, 1.05], [ZOL, PRZ + 1]])
  const k1: Kl[] = [
    { t: 0, az: 20, el: 6, d: 122, cel: [0, 21.2, 0], fov: 28 },
    { t: ZOL, az: 12, el: 6, d: 114, cel: [0, 21.2, 0], fov: 28 },
    { t: ety1 - 0.3, az: 9, el: 7, d: 112, cel: [0, 21.0, 0], fov: 28 },
    { t: ety1 + 0.42, az: 3, el: 31, d: 29, cel: [1.9, 8.8, 21.2], fov: 28 },
    { t: s2 + 0.5, az: -3, el: 33, d: 26, cel: [1.6, 8.7, 21.4], fov: 28 },
  ]
  const w1 = haslo({ tx: H.w, ref: lot(1.2, k1, { dryf: 0 }), gora: GORA200 + 0.6, szer: 0.6, maxH: 14 })
  const P1 = (t: number) => 8 * SKOK + bieg(t, -0.6, s2 - 0.8, 13)
  const BL1 = P1(T(1, 'drukuje') - 0.1) + 1.75
  const poza1 = (kol: boolean): Poza => (d, t) => {
    const s = st1(t)
    const c = waga(lot(t, k1), s)
    panel(d, GOTOWA)
    lcd(d)
    d.etykiety({ posuw: P1(t), wystaje: 2.4 * SKOK, druk: 'druk', ugiecie: 0.8 })
    d.wydruk.gestosc({ od: -1e6, l: 1, p: 1 }, { od: BL1, l: BLADA, p: 1 })
    w1(d, c, 1 - k(t, ety1 - 0.36, ety1 - 0.24), TUSZ)
    belka(d, HW, s, kol ? { dol: '#E09A00', kol: '#FFE08A' } : {})
    return { kadr: c, ust: kol ? zalane(ZOLTE, cien(c)) : jasno(cien(c)) }
  }
  B.ujecie({ od: 0, poza: poza1(false) })
  B.ujecie({ od: ZOL, krag: { p: [-1.6, 11.2, 19.6], dl: 0.42 }, poza: poza1(true) })
  B.podpis('lewa strona blada', [-1.2, 7.4, 21.8], ety1 + 0.26, s2 - 0.1, -120, 250)
  B.dz('druk', 0, 0.5, { dl: s2 - 0.8 })
  B.dz('wysun', 0.1, 0.5)
  B.dz('uderzenie', ZOL + 0.12, 1)
  B.dz('lampka', ZOL, 0.7)
  B.dz('szum', ety1 - 0.1, 0.5)

  // ═════ 2. Sama głowica na szali: NIERÓWNO; z jednej strony naciska mocniej, z drugiej słabiej ═════
  const glo2 = T(2, 'głowica')
  const doc2 = T(2, 'dociska')
  const nie2 = T(2, 'nierówno')
  const moc2 = T(2, 'mocniej')
  const sla2 = T(2, 'słabiej')
  const N2 = s2 - 0.08
  const st2 = szala(PRZ * 0.4, [[N2 + 0.1, 0], [nie2 - 0.12, PRZ], [moc2 - 0.05, PRZ + 1.5], [sla2 - 0.05, PRZ + 3]])
  const k2: Kl[] = [
    { t: N2, az: 26, el: 9, d: 54, cel: [2.0, 15.6, 14], fov: 28 },
    { t: nie2, az: 12, el: 9, d: 52, cel: [2.0, 16.0, 14], fov: 28 },
    { t: moc2 - 0.5, az: 8, el: 9, d: 51, cel: [2.0, 16.0, 14], fov: 28 },
    { t: moc2 + 0.1, az: 3, el: 13, d: 40, cel: [2.0, 15.0, 16], fov: 28 },
    { t: s3 + 0.4, az: -4, el: 14, d: 37, cel: [2.0, 14.8, 16], fov: 28 },
  ]
  const w2 = haslo({ tx: 'NIERÓWNO', ref: lot(nie2 + 0.4, k2, { dryf: 0 }), gl: 6, gora: 19.75, szer: 0.6, maxH: 5 })
  const poza2: Poza = (d, t) => {
    mechanizm(d)
    const s = st2(t)
    const c = waga(lot(t, k2), s)
    const op = 1 - k(t, doc2 - 0.12, doc2 + 0.04, IN) // głowica opada na wałek
    otwarta(d, 0.55 * op)
    d.glowica.rotation.z = 0.012 * k(t, nie2 - 0.1, nie2 + 0.2)
    d.etykiety({ posuw: 20 * SKOK + 3, wystaje: 1.6 * SKOK, druk: 'druk', ugiecie: 0.8, od: -9 })
    d.wydruk.gestosc({ od: -1e6, l: BLADA, p: 1 })
    w2(d, c, oknoSlowa(t, nie2 - 0.06, moc2 - 0.42), TUSZ, { dy: 0.6 * (1 - k(t, nie2 - 0.06, nie2 + 0.18, OUT)) })
    belka(d, HM + 60, s)
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
  }
  B.ujecie({ od: N2, doo: s3 + 0.5, sc: zLinii(N2, HM + 60, st2), poza: poza2 })
  krawedzie(B, N2, HM + 60, st2)
  B.N.push({
    od: moc2 - 0.2,
    doo: s3 + 0.1,
    poza: poza2,
    el: (t, c) => {
      const op = 1 - k(t, s3 - 0.16, s3 + 0.02)
      const [xp, yp] = naEkran(c, pokretlo(1, 1.5))
      const [xl, yl] = naEkran(c, pokretlo(0, 1.5))
      const p = k(t, moc2 - 0.1, moc2 + 0.2, OUT)
      const l = k(t, sla2 - 0.1, sla2 + 0.2, OUT)
      const pul = 8 * Math.sin(t * 9)
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
          <Nacisk x={xp} y={yp - 16 + pul} L={230 * p} gr={74} kol={TUSZ} st={st2(t)} op={op} />
          <Nacisk x={xl} y={yl - 16 + 0.4 * pul} L={96 * l} gr={34} kol={ZOLTE} st={st2(t)} op={op} />
        </svg>
      )
    },
  })
  B.podpis('mocniej', pokretlo(1, 0), moc2 - 0.02, s3 - 0.1, 330, 60, { poza: poza2 })
  B.podpis('słabiej', pokretlo(0, 0), sla2 - 0.02, s3 - 0.1, -430, 60, { poza: poza2 })
  B.dz('szum', N2 + 0.08, 0.45)
  B.dz('szum', glo2, 0.3)
  B.dz('dzwignia', doc2 + 0.04, 0.9)
  B.dz('uderzenie', nie2, 0.9)
  B.dz('prasa', moc2, 0.8)
  B.dz('prasa', sla2, 0.4)

  // ═════ 3. Pokrywa, dwa pokrętła, skala od 1 do 4; które jest które ═════
  const pok = T(3, 'pokrywę')
  const doc3 = T(3, 'docisk')
  const dwo = T(3, 'dwoma')
  const ska = T(3, 'skali')
  const jed = T(3, 'jednego')
  const czt = T(3, 'czterech')
  const wew = T(3, 'wewnętrzne')
  const zew = T(3, 'zewnętrzne')
  const N3 = s3 - 0.08
  // szala wskazuje po kolei stronę, o której mówi lektor
  const st3 = szala(PRZ * 0.5, [[N3 + 0.1, 0], [wew - 0.1, 3.4], [zew - 0.14, -3.4], [s4 - 0.3, 0]])
  const wart3 = (t: number) => {
    // oba pokrętła przechodzą razem przez całą skalę i wracają na 2
    const a = jed - 0.02
    const b = czt + 0.1
    if (t < a) return lerp(2, 1, k(t, ska - 0.02, a, IO))
    if (t < b + 0.12) return lerp(1, 4, k(t, a + 0.1, b, IO))
    return lerp(4, 2, k(t, b + 0.12, b + 0.6, IO))
  }
  const k3: Kl[] = [
    { t: N3, az: 34, el: 9, d: 104, cel: [0, 16.6, 0], fov: 28 },
    { t: pok + 0.2, az: 42, el: 12, d: 88, cel: [2, 17.4, 3], fov: 28 },
    { t: dwo, az: 33, el: 14, d: 42, cel: [2.2, 16.2, 14.6], fov: 28 },
    { t: ska, az: 21, el: 13, d: 31, cel: [2.0, 16.2, 16.4], fov: 28 },
    { t: czt + 0.4, az: 17, el: 13, d: 29.5, cel: [2.0, 16.2, 16.4], fov: 28 },
    { t: wew + 0.3, az: 16, el: 12, d: 22, cel: [-0.4, 16.0, 16.8], fov: 28 },
    { t: zew - 0.3, az: 14, el: 12, d: 21.4, cel: [-0.4, 16.0, 16.8], fov: 28 },
    { t: zew + 0.4, az: 34, el: 12, d: 23, cel: [5.4, 15.8, 16.8], fov: 28 },
    { t: s4 + 0.4, az: 38, el: 12, d: 22, cel: [5.6, 15.7, 16.8], fov: 28 },
  ]
  const poza3: Poza = (d, t) => {
    panel(d, GOTOWA)
    lcd(d)
    d.otworz(k(t, T(3, 'otwórz') - 0.02, pok + 0.36, IOQ))
    d.etykiety({ posuw: 20 * SKOK + 3, wystaje: 3, druk: 'druk', ugiecie: 0.8 })
    d.wydruk.gestosc({ od: -1e6, l: BLADA, p: 1 })
    const v = wart3(t)
    d.docisk(v, v)
    const s = st3(t)
    const c0 = lot(t, k3)
    const c = waga(c0, s)
    for (const i of [0, 1]) {
      const ja = i ? k(t, zew - 0.1, zew + 0.2) : k(t, wew - 0.1, wew + 0.2) * (1 - k(t, zew - 0.2, zew))
      const oba = k(t, dwo + 0.02, T(3, 'pokrętłami') + 0.16, OUT) * (1 - k(t, wew - 0.24, wew - 0.04))
      d.skala(i, Math.max(oba, ja), azDo(c, i), TUSZ, 1.12 + 0.2 * impuls(t, i ? T(3, 'pokrętłami') : dwo + 0.1, 0.4))
      d.pokretla[i].scale.setScalar(1 + 0.12 * impuls(t, i ? T(3, 'pokrętłami') : dwo + 0.1, 0.4))
    }
    belka(d, HW - 40, s)
    return { kadr: c, ust: jasno(cien(c)) }
  }
  B.ujecie({ od: N3, doo: s4 + 0.5, sc: zLinii(N3, HW - 40, st3), poza: poza3 })
  krawedzie(B, N3, HW - 40, st3)
  B.napis('dwa pokrętła docisku', doc3 - 0.02, ska - 0.1)
  B.napis('skala od 1 do 4', ska + 0.02, wew - 0.12)
  B.podpis('wewnętrzne przy ściance', pokretlo(0, 2.3), wew - 0.02, zew - 0.14, -60, -200)
  B.podpis('zewnętrzne przy dźwigni', pokretlo(1, 2.3), zew + 0.06, s4 - 0.1, 60, -185)
  B.dz('szum', N3 + 0.08, 0.4)
  B.dz('pokrywa', pok + 0.06, 0.8)
  B.dz('szum', doc3 + 0.1, 0.4)
  B.dz('klik', dwo + 0.1, 0.7)
  B.dz('klik', T(3, 'pokrętłami'), 0.7)
  B.dz('pokretlo', jed + 0.2, 0.9)
  B.dz('klik', czt + 0.1, 0.8)
  B.dz('pokretlo', czt + 0.5, 0.6)
  B.dz('szum', wew, 0.35)
  B.dz('szum', zew, 0.35)

  // ═════ 4–7a. Jedno ujęcie: wydruk próbny, lewa strona, prawa strona, na zapas. Wartości pokręteł stoją na końcach belki ═════
  const wyd = T(4, 'wydrukuj')
  const kto = T(4, 'której')
  const jas = T(4, 'jaśniej')
  const wew5 = T(5, 'wewnętrzne')
  const OK1 = T(5, 'pozycję') + 0.16
  const pra = T(6, 'prawej')
  const OK2 = T(6, 'zewnętrzne') + 0.22
  const zap = T(7, 'zapas')
  const zam = T(7, 'mocny')
  const N4 = s4 - 0.08
  const PR2 = T(6, 'blado') - 0.12 // od tej chwili blada jest prawa strona
  const CZE = zam - 0.12
  const ZAP = zap + 0.1
  const st4 = szala(0, [[jas - 0.08, PRZ], [OK1, 0], [pra - 0.12, -PRZ], [OK2, 0], [ZAP, 0]])
  const V0: [number, number][] = [[-9, 2], [OK1, 2.5], [ZAP - 0.3, 3], [ZAP - 0.16, 3.5], [ZAP, 4]]
  const V1: [number, number][] = [[-9, 2], [OK2, 2.5], [ZAP - 0.3, 3], [ZAP - 0.16, 3.5], [ZAP, 4]]
  const obr = (t: number, W: [number, number][]) => schodki(t, 2, W.slice(1).map(([a, v]): [number, number] => [a + 0.02, v]), 0.24)
  const DRU = [wyd - 0.02, wyd + 0.42, wyd + 0.86] // etykiety próbne
  const PO1 = [OK1 + 0.12, OK1 + 0.56]
  const NA2 = [PR2, PR2 + 0.4]
  const PO2 = [OK2 + 0.12, OK2 + 0.56]
  const SKOKI = [...DRU, ...PO1, ...NA2, ...PO2]
  const P4 = (t: number) => 20 * SKOK + SKOKI.reduce((s, a) => s + wysun(t, a, a + 0.36, SKOK), 0)
  const G4 = [
    { od: -1e6, l: 1, p: 1 },
    { od: P4(DRU[0]) + 1.75, l: BLADA, p: 1 },
    { od: P4(PO1[0]) + 1.75, l: 1, p: 1 },
    { od: P4(NA2[0]) + 1.75, l: 1, p: BLADA },
    { od: P4(PO2[0]) + 1.75, l: 1, p: 1 },
  ]
  const OGOL = { az: 0, el: 15, d: 51, cel: [2.0, 14.2, 17.5] as V3, fov: 28 } // nad mechanizmem zostaje miejsce na napis
  const NIZ = { az: 0, el: 27, d: 33, cel: [1.9, 9.6, 20.4] as V3, fov: 28 }
  const k4: Kl[] = [
    { t: N4, ...OGOL, az: 14, d: 56 },
    { t: wyd + 0.5, ...OGOL, az: 7 },
    { t: T(4, 'zobacz'), ...OGOL, az: 5, d: 50 },
    { t: kto + 0.42, ...NIZ, az: 2 },
    { t: s5 - 0.36, ...NIZ, az: -4 },
    { t: T(5, 'blado') + 0.04, ...OGOL, az: -7, d: 50 },
    { t: wew5 + 0.3, ...OGOL, az: -10, d: 48.6 },
    { t: OK1, ...OGOL, az: -8, d: 48 },
    { t: OK1 + 0.8, ...OGOL, az: -3, el: 19, d: 49 },
    { t: pra + 0.2, ...OGOL, az: 5, el: 19, d: 50 },
    { t: OK2 - 0.6, ...OGOL, az: 9, d: 48.6 },
    { t: OK2, ...OGOL, az: 8, d: 48 },
    { t: s7 + 0.1, ...OGOL, az: 4, d: 49 },
    { t: ZAP, ...OGOL, az: 0, el: 12, d: 44, cel: [2.0, 14.6, 17.2] },
    { t: CZE + 0.9, ...OGOL, az: -3, el: 12, d: 42.5, cel: [2.0, 14.6, 17.2] },
  ]
  const poza4 = (kol: boolean): Poza => (d, t) => {
    mechanizm(d)
    const s = st4(t)
    const c = waga(lot(t, k4), s)
    d.docisk(obr(t, V0), obr(t, V1))
    // na zapas: głowica dobija do wałka
    const wci = k(t, ZAP - 0.1, ZAP, IN)
    d.glowica.position.y -= 0.12 * wci + 0.1 * drga(t, ZAP, 9, 8)
    c.cel[1] += 0.16 * drga(t, ZAP, 8, 8)
    d.etykiety({ posuw: P4(t), wystaje: 2.4 * SKOK, druk: 'druk', ugiecie: 0.8, od: -9 })
    d.wydruk.gestosc(...G4)
    const sk0 = k(t, wew5 - 0.14, wew5 + 0.16, OUT) * (1 - k(t, OK1 + 0.5, OK1 + 0.7))
    const sk1 = k(t, OK2 - 0.62, OK2 - 0.34, OUT) * (1 - k(t, OK2 + 0.5, OK2 + 0.7))
    const skz = k(t, s7 + 0.1, s7 + 0.4, OUT)
    d.skala(0, Math.max(sk0, skz), azDo(c, 0), TUSZ, 1.12 + 0.24 * impuls(t, OK1, 0.4))
    d.skala(1, Math.max(sk1, skz), azDo(c, 1), TUSZ, 1.12 + 0.24 * impuls(t, OK2, 0.4))
    belka(d, HM, s, kol ? { dol: miesz(CZERW, '#000000', 0.18), kol: '#FFB9B0' } : {})
    return { kadr: c, ust: kol ? { ...czerwono(cien(c)), podloga: false } : jasno({ ...cien(c), podloga: false }) }
  }
  B.ujecie({ od: N4, doo: CZE + 0.6, sc: zLinii(N4, HM, st4), poza: poza4(false) })
  krawedzie(B, N4, HM, st4)
  // za mocny docisk: czerwień wychodzi spod głowicy
  const CZEp = (t: number) => {
    const u = k(t, CZE, CZE + 0.4, IOQ)
    if (u >= 1) return null
    if (u <= 0) return 'M0 0Z'
    const [cx, cy] = naEkran(waga(lot(t, k4), st4(t)), [2, WALEK[1] + 0.8, WALEK[2] + 0.8])
    const r = 1500 * u + 2
    return `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`
  }
  const ZUZ = T(7, 'szybciej') - 0.16
  B.ujecie({ od: CZE, doo: ZUZ + 0.5, sc: CZEp, poza: poza4(true) })
  B.N.push({
    od: s4 + 0.16,
    doo: ZUZ + 0.1,
    el: (t) => (
      <Szalki t={t} od={s4 + 0.2} doo={ZUZ + 0.06} y={HM} st={st4(t)} W={[V0, V1]} kol={(i) => (t > CZE ? CZERW : t > ZAP - 0.3 ? ZOLTE : (i ? t > OK2 : t > OK1) ? ZIEL : (i ? t > pra - 0.12 : t > jas - 0.08 && t < pra - 0.12) ? ZOLTE : TUSZ)} />
    ),
  })
  B.napis('kilka etykiet na próbę', T(4, 'kilka') - 0.06, kto - 0.16)
  B.podpis('jaśniejsza strona', [-1.4, 8.2, 21.2], jas - 0.04, s5 - 0.02, -150, 270)
  B.napis('blado po lewej', T(5, 'blado') - 0.02, wew5 - 0.4)
  B.napis('wewnętrzne pokrętło', wew5 - 0.06, T(5, 'jedną') - 0.12)
  B.napis('o jedną pozycję wyżej', T(5, 'jedną') - 0.04, s6 - 0.08)
  B.napis('blado po prawej', T(6, 'blado') - 0.02, T(6, 'jedną') - 0.14)
  B.napis('o jedną pozycję wyżej', T(6, 'jedną') - 0.06, OK2 - 0.36)
  B.napis('zewnętrzne pokrętło', T(6, 'zewnętrzne') - 0.06, s7 - 0.02)
  B.napis('nie na zapas', T(7, 'nie') - 0.02, zam - 0.2)
  B.dz('szum', N4 + 0.08, 0.4)
  B.dz('wysun', s4 + 0.4, 0.5)
  for (const a of SKOKI) B.dz('druk', a, 0.45, { dl: 0.34 })
  B.dz('uderzenie', jas - 0.02, 0.8)
  B.dz('szum', wew5 - 0.1, 0.35)
  B.dz('pokretlo', OK1, 1)
  B.dz('klik', OK1 + 0.02, 0.8)
  B.dz('uderzenie', pra - 0.06, 0.8)
  B.dz('pokretlo', OK2, 1)
  B.dz('klik', OK2 + 0.02, 0.8)
  B.dz('pokretlo', ZAP - 0.1, 0.8)
  B.dz('prasa', ZAP, 1)
  B.dz('uderzenie', ZAP + 0.02, 0.8)
  B.dz('lampka', CZE, 0.9)

  // ═════ 7b. Pasek grzejny pod za mocnym dociskiem: przybywa przetarć ═════
  const zuz = T(7, 'zużywa')
  const st7 = szala(0, [[ZUZ, 0]])
  const k7: Kl[] = [
    { t: ZUZ, az: 20, el: -21, d: 32, cel: [2.4, 16.8, 16], fov: 28 },
    { t: zuz + 0.2, az: 4, el: -26, d: 19, cel: [2.6, 16.5, 16], fov: 28 },
    { t: s8 + 0.4, az: -4, el: -25, d: 17, cel: [2.8, 16.5, 16], fov: 28 },
  ]
  B.ujecie({
    od: ZUZ,
    doo: s8 + 0.5,
    sc: zLinii(ZUZ, 540, st7, 0.4),
    poza: (d, t) => {
      samaGlowica(d)
      d.zuzycie(k(t, ZUZ + 0.3, T(7, 'głowicę') + 0.5, IO))
      const c = lot(t, k7)
      belka(d, 540, 0, { dol: miesz(CZERW, '#000000', 0.18), kol: '#FFB9B0' })
      return { kadr: c, ust: { ...czerwono({ podloga: false, cienR: 12, cienCel: [2.7, 16.4, 16.2], klucz: [8, 18, 46], niebo: 1.2, otoczenie: 0.55 }) } }
    },
  })
  krawedzie(B, ZUZ, 540, st7, 0.4)
  B.podpis('głowica zużywa się szybciej', [4.4, 16.48, 16.14], zuz - 0.1, s8 - 0.12, 60, 250)
  B.dz('szum', ZUZ + 0.06, 0.4)
  B.dz('marszcz', zuz - 0.1, 0.5)

  // ═════ 8. Szala staje w poziomie, z linii otwiera się zieleń: druk równy od brzegu do brzegu; GOTOWE ═════
  const br1 = T(8, 'brzegu')
  const br2 = T(8, 'brzegu', 2)
  const got = T(8, 'gotowe')
  const N8 = s8 - 0.08
  const N9 = s9 + 0.3
  const H8 = 470
  const st8 = szala(-4.5, [[N8 + 0.06, 4], [MOC - 0.22, 0, 1.9]])
  const k8: Kl[] = [
    { t: N8, az: -9, el: 27, d: 37, cel: [1.9, 9.8, 20], fov: 28 },
    { t: MOC, az: 0, el: 29, d: 33, cel: [1.9, 9.4, 20.4], fov: 28 },
    { t: br2 + 0.08, az: 0, el: 30, d: 31.6, cel: [1.9, 9.2, 20.6], fov: 28 },
    { t: got - 0.04, az: 11, el: 7, d: 110, cel: [0, 21.4, 0], fov: 28 },
    { t: N9 + 0.5, az: 16, el: 6, d: 107, cel: [0, 21.4, 0], fov: 28 },
  ]
  const w8 = haslo({ tx: 'GOTOWE', ref: lot(got + 0.3, k8, { dryf: 0 }), gora: GORA200, szer: 0.72 })
  const P8 = (t: number) => 60 * SKOK + 2.4 + wysun(t, N8, MOC - 0.02, 2 * SKOK) + bieg(t, br2 + 0.2, N9 + 0.5, 12)
  const poza8 = (kol: boolean): Poza => (d, t) => {
    const s = st8(t)
    const c = waga(lot(t, k8), s)
    panel(d, GOTOWA)
    lcd(d)
    d.docisk(2.5, 2.5)
    d.etykiety({ posuw: P8(t), wystaje: 2.4 * SKOK, druk: 'druk', ugiecie: 0.8 })
    w8(d, c, kol ? oknoSlowa(t, got - 0.06, N9 + 0.05) : 0, '#FFFFFF', { dy: -0.8 * (1 - k(t, got - 0.06, got + 0.2, OUT)) })
    belka(d, lerp(H8, HW, k(t, br2 + 0.1, got, IO)), s, kol ? { dol: '#0F7F3E', kol: '#7FE3A6' } : {})
    return { kadr: c, ust: kol ? zalane(ZIEL, cien(c)) : jasno(cien(c)) }
  }
  B.ujecie({ od: N8, doo: MOC + 0.5, sc: zLinii(N8, H8, st8, 0.4), poza: poza8(false) })
  krawedzie(B, N8, H8, st8, 0.4)
  B.ujecie({ od: MOC, doo: N9 + 0.6, sc: zLinii(MOC, H8, () => 0, 0.4), poza: poza8(true) })
  krawedzie(B, MOC, H8, () => 0, 0.4)
  // od brzegu do brzegu: wymiar rysuje się po całej szerokości etykiety
  const naEt = (s: number, x: number): V3 => {
    const [z, y] = tor(s, 0.8)
    return [x, y + 0.08, z + 0.04]
  }
  const sW = P8(br1) - Math.floor((P8(br1) - 1.4) / SKOK) * SKOK // przerwa między etykietami, najbliżej środka kadru
  B.N.push({
    od: br1 - 0.24,
    doo: br2 + 0.24,
    el: (t, c) => {
      const [x0, y0] = naEkran(c, naEt(sW, ET_X + 0.1))
      const [x1, y1] = naEkran(c, naEt(sW, ET_X + SZER - 0.1))
      const u = k(t, br1 - 0.22, br2 + 0.02, IO)
      const op = 1 - k(t, br2 + 0.1, br2 + 0.22)
      const [x, y] = [lerp(x0, x1, u), lerp(y0, y1, u)]
      const dr = `M${x0} ${y0}L${x} ${y}M${x0} ${y0 - 44}V${y0 + 44}M${x} ${y - 44}V${y + 44}`
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: op }} fill="none" strokeLinecap="round">
          <path d={dr} stroke="#FFFFFF" strokeWidth={30} />
          <path d={dr} stroke={ZIEL} strokeWidth={16} />
        </svg>
      )
    },
  })
  B.napis('druk równy', T(8, 'druk') + 0.24, br1 - 0.32)
  B.napis('od brzegu do brzegu', T(8, 'od') + 0.02, br2 + 0.26)
  B.dz('druk', N8, 0.5, { dl: MOC - N8 })
  B.dz('szum', N8 + 0.06, 0.4)
  B.dz('klik', MOC - 0.02, 1)
  B.dz('uderzenie', MOC, 1)
  B.dz('lampka', MOC + 0.02, 0.8)
  B.dz('wysun', br1, 0.5)
  B.dz('uderzenie', got, 1)
  B.dz('druk', br2 + 0.2, 0.35, { dl: N9 - br2 })

  // ═════ 9. Dalej blado: szala znowu opada; głowica i wałek czyszczone obok siebie; plansza serwisu ═════
  const bl9 = T(9, 'blado')
  const wyc = T(9, 'wyczyść')
  const gl9 = T(9, 'głowicę')
  const wa9 = T(9, 'wałek')
  const zgl = T(9, 'zgłoś')
  const N9b = wyc - 0.1
  const st9 = szala(0, [[bl9 - 0.06, PRZ]])
  const k9: Kl[] = [
    { t: N9, az: -6, el: 29, d: 38, cel: [1.9, 9.8, 20], fov: 28 },
    { t: bl9 + 0.3, az: -2, el: 30, d: 34, cel: [1.9, 9.4, 20.4], fov: 28 },
    { t: zgl + 0.4, az: 0, el: 30, d: 33, cel: [1.9, 9.4, 20.4], fov: 28 },
  ]
  B.ujecie({
    od: N9,
    sc: zLinii(N9, H8, st9, 0.4),
    poza: (d, t) => {
      const s = st9(t)
      const c = waga(lot(t, k9), s)
      panel(d, GOTOWA)
      lcd(d)
      d.etykiety({ posuw: 70 * SKOK + 9 * (t - N9), wystaje: 2.4 * SKOK, druk: 'druk', ugiecie: 0.8 })
      d.wydruk.gestosc({ od: -1e6, l: BLADA, p: 1 })
      belka(d, H8, s)
      return { kadr: c, ust: jasno(cien(c)) }
    },
  })
  krawedzie(B, N9, H8, st9, 0.4)
  B.dz('szum', N9 + 0.06, 0.4)
  B.dz('uderzenie', bl9, 0.8)
  B.dz('druk', N9, 0.35, { dl: N9b - N9 })
  // dwie połowy: z lewej głowica, z prawej wałek; każda wjeżdża ze swojej strony
  const xL = (t: number) => 960 * k(t, N9b, N9b + 0.4, IOQ)
  const xP = (t: number) => 1920 - 960 * k(t, N9b + 0.1, N9b + 0.5, IOQ)
  const CG: [number, number] = [gl9 - 0.1, gl9 + 1.1]
  const CW: [number, number] = [wa9 - 0.04, zgl - 0.24]
  const kG: Kl[] = [
    { t: N9b, ...SPOD, az: 10, d: 37, cel: [2.8, 15.9, 16.4] },
    { t: zgl + 0.4, ...SPOD, az: -2, d: 35, cel: [2.8, 15.9, 16.4] },
  ]
  const kW: Kl[] = [
    { t: N9b, az: 14, el: 33, d: 38, cel: [2.6, 12.4, 17], fov: 28 },
    { t: zgl + 0.4, az: 4, el: 34, d: 35, cel: [2.6, 12.2, 17], fov: 28 },
  ]
  B.ujecie({
    od: N9b,
    doo: zgl + 0.4,
    sc: (t) => (xL(t) < 1 ? 'M0 0Z' : `M0 0H${xL(t).toFixed(1)}V1080H0Z`),
    poza: (d, t) => {
      samaGlowica(d)
      czyscGlowice(d, t, CG[0], CG[1])
      const c = wBok(lot(t, kG), (xL(t) - 480 - 960) / 1920)
      belka(d, 700, 0)
      return { kadr: c, ust: jasno({ podloga: false, cienR: 12, cienCel: [2.7, 16.4, 16.2], klucz: [8, 18, 46], niebo: 1.2, otoczenie: 0.55 }) }
    },
  })
  B.ujecie({
    od: N9b + 0.1,
    doo: zgl + 0.4,
    sc: (t) => (xP(t) > 1919 ? 'M0 0Z' : `M${xP(t).toFixed(1)} 0H1920V1080H${xP(t).toFixed(1)}Z`),
    poza: (d, t) => {
      mechanizm(d)
      otwarta(d, 1)
      d.tasma.g.visible = d.wydruk.g.visible = false
      czyscWalek(d, t, CW[0], CW[1])
      const c = wBok(lot(t, kW), (xP(t) + 480 - 960) / 1920)
      belka(d, 700, 0)
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false }) }
    },
  })
  B.N.push({
    od: N9b,
    doo: zgl - 0.06,
    el: (t) => {
      const h = 1080 * (1 - k(t, zgl - 0.34, zgl - 0.08, IN)) // kreski schodzą, zanim otworzy się plansza
      return (
        <>
          <div style={{ position: 'absolute', left: xL(t) - 5, top: 0, width: 10, height: h, background: '#FFFFFF', opacity: xL(t) > 8 ? 1 : 0 }} />
          <div style={{ position: 'absolute', left: xP(t) - 5, top: 0, width: 10, height: h, background: '#FFFFFF', opacity: xP(t) < 1912 ? 1 : 0 }} />
        </>
      )
    },
  })
  B.napis('głowica', gl9 - 0.06, zgl - 0.16, { x: 480, y: 930 })
  B.napis('wałek', wa9 - 0.06, zgl - 0.16, { x: 1440, y: 930 })
  B.dz('wysun', N9b + 0.2, 0.5)
  B.dz('wysun', N9b + 0.34, 0.5)
  B.dz('syk', CG[0] + 0.2, 0.4)
  B.dz('pokretlo', CW[0] + 0.3, 0.5)

  const q = { zgl, ad: T(9, 'serwis'), li: T(9, 'link') }
  scenaKoncowa(B, { ...q, p: [1.9, 10.6, 19.6] })
  return q
}

export const Zt220BladoZJednejStrony = utworzFilm('ZT220', film)
export const Zt230BladoZJednejStrony = utworzFilm('ZT230', film)
