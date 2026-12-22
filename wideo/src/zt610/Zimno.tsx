import React from 'react'
import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IO, OUT, TUSZ, drga, k, lerp } from '../hc100/wspolne'
import { IOQ, bieg, jasno, lot, type Kl } from '../zt231/Film'
import { zaokr } from '../zt231/model'
import { ALERTY, type StanEkranu } from './ekrany'
import { EKR, EKR_Z, ET_X, GL_OS, KAL_W, KAL_X, SZER_W, TRZ_T, ZIELONY, naPanelu, type Drukarka } from './model'
import { M, NAW_KAT, SWIECI, ZOLTE, bl, cien, haslo, miesz, oknoSlowa, panel, przesunTasme, scenaKoncowa, utworzFilm, zalane, type Budowa, type Koniec } from './Zestaw'

// „Head Under Temp” na ZT610 i ZT620: głowica jest za zimna.
// Motyw: temperatura jako droga w poziomie. Pokój jest skalą pomalowaną na podłodze i ścianie: z lewej zimno, z prawej ciepło, a 0 °C i 5 °C
// to dwie wyraźne granice; drukarka jedzie wzdłuż skali. Sama głowica rozgrzewa się w przekroju: ciepło rozchodzi się od linii druku.
// W poziomie biegnie też czas: miganie diody STATUS zostawia kreski, a dwa komunikaty na zmianę zapisują się na dwóch ścieżkach.
// Fakty: instrukcja ZT610/ZT620 z ekranem dotykowym (Head Under Temp: STATUS miga na żółto, drukuj dalej, potem cieplejsze miejsce;
// razem z Head Thermistor Fault: kabel głowicy albo czujnik temperatury; praca 5–40 °C z taśmą, 0–40 °C bez taśmy).

const GLEB = '#1D5F95' // poniżej zera
const CHLOD = '#5FA5CF' // od zera do pięciu stopni
const CIEPLO = '#F1E4CC' // tu drukarka może pracować
/** tło przekroju: jaśniejsze niż zimna głowica, żeby było widać jej kształt */
const LOD = '#A9D0E6'
const LOD2 = '#CBE0E6'
/** ile cm podłogi to jeden stopień */
const CM = 12
/** ściana pokoju, na której pasy skali idą w górę */
const SC_Z = -60
/** podziałka na podłodze przed drukarką */
const LIN_Z = 31

// ───────────────────────── własne dodatki do modelu ─────────────────────────

type Dodane = { tlo: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; ciecie: THREE.Group; map: THREE.ShaderMaterial; chowane: THREE.Object3D[]; pret: THREE.Object3D[] }
const DODANE = new WeakMap<Drukarka, Dodane>()
const dodane = (d: Drukarka): Dodane => {
  const j = DODANE.get(d)
  if (j) return j
  // Tło: promień z kamery trafia w podłogę (y = 0) albo w ścianę (z = SC_Z), a kolor zależy od x, czyli od temperatury na skali.
  // tryb 1: pasy w układzie kadru (widok z boku), krawędź jedzie w poziomie.
  const tlo = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms: {
        tryb: { value: 0 },
        x0: { value: 0 },
        x5: { value: 0 },
        xE: { value: 0 },
        kr: { value: 0 },
        g5: { value: 1 },
        podz: { value: 0 },
        u: { value: 1 },
        cG: { value: new THREE.Color(GLEB) },
        cM: { value: new THREE.Color(CHLOD) },
        cW: { value: new THREE.Color(CIEPLO) },
        cL: { value: new THREE.Color('#FFFFFF') },
      },
      vertexShader: `varying vec2 v; varying vec3 dalej;
        void main(){ v = position.xy * .5 + .5;
          vec4 p = inverse(projectionMatrix * viewMatrix) * vec4(position.xy, 1., 1.);
          dalej = p.xyz / p.w - cameraPosition;
          gl_Position = vec4(position.xy, .999, 1.); }`,
      fragmentShader: `uniform float tryb, x0, x5, xE, kr, g5, podz, u; uniform vec3 cG, cM, cW, cL; varying vec2 v; varying vec3 dalej;
        float kraw(float a, float x, float p){ return smoothstep(a - p * .5, a + p * .5, x); }
        void main(){
          vec3 c;
          if (tryb > .5) {
            float p = fwidth(v.x);
            c = mix(cG, cM, kraw(u, v.x, p));
            c = mix(c, mix(cM, cW, .55), kraw(u + .07, v.x, p));
            c = mix(c, cW, kraw(u + .14, v.x, p));
          } else {
            vec3 r = normalize(dalej);
            vec3 o = cameraPosition;
            float tz = (${SC_Z.toFixed(1)} - o.z) / min(r.z, -1e-4);
            float ty = r.y < -1e-5 ? -o.y / r.y : 1e6;
            float t = min(tz, ty);
            vec3 h = o + r * t;
            float px = length(vec2(dFdx(h.x), dFdy(h.x)));
            px = min(px, 3.);
            float podl = step(ty, tz);
            c = mix(cG, cM, kraw(x0, h.x, px));
            c = mix(c, cW, kraw(min(xE, x5), h.x, px));
            float sz = .55;
            float l0 = 1. - kraw(sz, abs(h.x - x0), px);
            float l5 = (1. - kraw(sz, abs(h.x - x5), px)) * g5;
            c = mix(c, cL, max(l0, l5) * kr);
            if (podz > 0. && podl > .5) {
              float pz = length(vec2(dFdx(h.z), dFdy(h.z)));
              float w = 1. - kraw(.28, abs(h.z - ${LIN_Z.toFixed(1)}), pz);
              float n = (h.x - x0) / ${CM.toFixed(1)};
              float od = abs(n - floor(n + .5)) * ${CM.toFixed(1)};
              w = max(w, (1. - kraw(.24, od, px)) * step(${LIN_Z.toFixed(1)}, h.z) * (1. - kraw(${(LIN_Z + 2.6).toFixed(1)}, h.z, pz)));
              float zas = 1. - kraw(podz * 160., abs(h.x), px);
              vec3 kol = mix(cL, vec3(.012, .022, .035), kraw(min(xE, x5), h.x, px));
              c = mix(c, kol, w * zas);
            }
          }
          gl_FragColor = vec4(c, 1.); }`,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    })
  )
  tlo.frustumCulled = false
  tlo.renderOrder = -100
  d.g.add(tlo)

  // przekrój głowicy tuż przed jej prawym bokiem: korpus, radiator, osłona elektroniki, ceramika, pasek grzejny, płyta czołowa.
  // Kolor = temperatura: schodkowe pasy rozchodzą się od linii druku (z 19,0; y 28,65)
  const map = new THREE.ShaderMaterial({
    uniforms: { q: { value: 0 }, ton: { value: 1 } },
    vertexShader: 'varying vec3 w; attribute float cz; varying float vc; void main(){ w = position; vc = cz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float q; varying vec3 w; varying float vc;
      float kr(float a, float x){ float p = fwidth(x) + 1e-4; return smoothstep(a - p * .5, a + p * .5, x); }
      void main(){
        vec2 r = (w.zy - vec2(19.0, 28.65)) * vec2(1., 1.55);
        float o = length(r);
        vec3 c = vec3(.016, .098, .24);
        c = mix(c, vec3(.09, .34, .58), kr(o, 13. * q));
        c = mix(c, vec3(.47, .70, .80), kr(o, 9.2 * q));
        c = mix(c, vec3(.93, .76, .50), kr(o, 6.2 * q));
        c = mix(c, vec3(.95, .45, .13), kr(o, 3.6 * q));
        c = mix(c, vec3(.80, .12, .03), kr(o, 5.2 * max(0., q - .72)));
        c = mix(c, vec3(.45, .015, .01), kr(o, 5.0 * max(0., q - 1.25)));
        gl_FragColor = vec4(c * vc, 1.); }`,
    toneMapped: false,
    side: THREE.DoubleSide,
  })
  const ciecie = new THREE.Group()
  ciecie.position.set(0, -GL_OS[1], -GL_OS[0])
  const CZ: [number, number, [number, number][]][] = [
    [1, 0, zaokr([[19.9, 29.62, 0.08], [19.9, 31.1, 0.3], [15.0, 31.3, 0.5], [11.4, 31.45, 0.6], [9.3, 31.1, 0.6], [8.5, 30.2, 0.45], [8.9, 29.35, 0.35], [10.2, 29.1, 0.35], [16.2, 29.62, 0.1]], 12)],
    [0.86, 0.004, [[16.1, 29.24], [20.05, 29.24], [20.15, 29.36], [20.15, 29.62], [16.1, 29.62]]],
    [1.12, 0.008, [[19.97, 28.64], [20.14, 28.64], [20.14, 31.5], [19.97, 31.5]]],
    [0.74, 0.012, [[16.35, 28.94], [18.1, 28.92], [18.1, 29.25], [16.35, 29.25]]],
    [1.0, 0.016, [[18.05, 28.77], [19.0, 28.72], [19.9, 28.81], [20.02, 28.98], [20.02, 29.25], [18.05, 29.25]]],
    [1.12, 0.02, [[19.8, 28.73], [19.0, 28.63], [18.1, 28.69], [18.1, 28.77], [19.0, 28.72], [19.8, 28.81]]],
  ]
  for (const [ton, dx, P] of CZ) {
    const s = new THREE.Shape(P.map(([z, y]) => new THREE.Vector2(z, y)))
    const g2 = new THREE.ShapeGeometry(s)
    const a = g2.getAttribute('position')
    const g = new THREE.BufferGeometry()
    const poz: number[] = []
    for (let i = 0; i < a.count; i++) poz.push(10.34 + d.W + dx, a.getY(i), a.getX(i))
    g.setAttribute('position', new THREE.Float32BufferAttribute(poz, 3))
    g.setAttribute('cz', new THREE.Float32BufferAttribute(Array(a.count).fill(ton), 1))
    g.setIndex(g2.getIndex())
    ciecie.add(new THREE.Mesh(g, map))
  }
  d.glowica.add(ciecie)

  const pret: THREE.Object3D[] = []
  d.glowica.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh || m.material === map) return
    m.geometry.computeBoundingBox()
    const s = m.geometry.boundingBox!.getCenter(new THREE.Vector3())
    // oś głowicy i prowadnik taśmy trzymają się płyty mechanizmu: bez niej wisiałyby w powietrzu
    if (Math.hypot(s.y - 28.35, s.z - 8.6) < 0.1 || (Math.hypot(s.y - GL_OS[1], s.z - GL_OS[0]) < 0.1 && s.x > 9)) pret.push(m)
  })
  const n: Dodane = { tlo, ciecie, map, chowane: [], pret }
  const zeruj = () => {
    tlo.visible = ciecie.visible = false
    for (const o of n.chowane) o.visible = true
    for (const o of pret) o.visible = true
    n.chowane.length = 0
  }
  zeruj()
  d.poZeruj.push(zeruj)
  DODANE.set(d, n)
  return n
}

/** x granicy st °C w świecie, gdy środek drukarki (x = W / 2) stoi w miejscu skali o temperaturze tp */
const gdzie = (st: number, tp: number, W: number) => (st - tp) * CM + W / 2
type Skala = { tp: number; /** od ilu stopni jest „ciepło” */ od?: number; kr?: number; podz?: number; g5?: number }
/** pokój pomalowany w skalę: drukarka stoi w miejscu tp °C */
const pokoj = (d: Drukarka, { tp, od = 5, kr = 0, podz = 0, g5 = 1 }: Skala) => {
  const { tlo } = dodane(d)
  tlo.visible = true
  const u = tlo.material.uniforms
  u.tryb.value = 0
  u.cG.value.set(GLEB)
  u.cM.value.set(CHLOD)
  u.x0.value = gdzie(0, tp, d.W)
  u.x5.value = gdzie(5, tp, d.W)
  u.xE.value = gdzie(od, tp, d.W)
  u.kr.value = kr
  u.g5.value = g5
  u.podz.value = podz
}
/** pasy w układzie kadru: u = krawędź chłodu (1 = cały kadr zimny, −0,2 = cały ciepły) */
const pasy = (d: Drukarka, u: number) => {
  const { tlo } = dodane(d)
  tlo.visible = true
  const q = tlo.material.uniforms
  q.tryb.value = 1
  q.u.value = u
  q.cG.value.set(LOD)
  q.cM.value.set(LOD2)
}
/** Przekrój: sama głowica, wałek, etykiety i taśma barwiąca. q = ciepło (0 zimna, 1 normalna praca, 1,7 bardzo gorąca), posuw = cm etykiet */
const przekrojGlowicy = (d: Drukarka, q: number, posuw: number) => {
  const n = dodane(d)
  d.obudowa(false)
  d.plyty(false)
  for (const g of [d.czujnik, d.prowadnica, d.rolka, d.wieszak, d.belka, d.trzpienie, d.napinacz, d.ruchome]) g.visible = false
  for (const o of d.mech.children)
    if (o !== d.walek && o.visible) {
      o.visible = false
      n.chowane.push(o)
    }
  for (const o of n.pret) o.visible = false
  d.barwiaca({ posuw, rolka: false, gilza: false, od: 2, do: 26.4 })
  d.etykiety({ posuw, od: -21, wystaje: 9, druk: 'druk', ugiecie: 0.7 })
  d.walek.rotation.x += posuw / 0.85
  n.ciecie.visible = true
  n.map.uniforms.q.value = q
}

// ───────────────────────── przejścia i nakładki ─────────────────────────

/** robi się chłodniej: scena wjeżdża z lewej (od zimnej strony); cieplej: z prawej */
const zLewej = (a: number, dl = 0.42) => (t: number) => {
  const x = k(t, a, a + dl, IOQ)
  return x >= 1 ? null : x * 1920 < 1 ? 'M0 0Z' : `M0 0H${(1920 * x).toFixed(1)}V1080H0Z`
}
const zPrawej = (a: number, dl = 0.42) => (t: number) => {
  const x = k(t, a, a + dl, IOQ)
  return x >= 1 ? null : x * 1920 < 1 ? 'M0 0Z' : `M${(1920 * (1 - x)).toFixed(1)} 0H1920V1080H${(1920 * (1 - x)).toFixed(1)}Z`
}
/** chwila zmiany stanu między dwiema klatkami (rozmycie ruchu nie miesza wtedy dwóch ekranów w jednej klatce) */
const miedzy = (t: number) => (Math.round(t * 60) + 0.5) / 60

/** okresy świecenia diody [od, do, kolor]; do = Infinity → świeci dalej */
type Swieci = [number, number, string][]
const miganie = (od: number, doo: number): Swieci => Array.from({ length: Math.max(0, Math.ceil(doo - od)) }, (_, i): Swieci[0] => [od + i, Math.min(doo, od + i + 0.53), SWIECI.y])
/**
 * Ślad diody STATUS w czasie: lampka z lewej, a za nią taśma czasu płynąca w prawo. Miganie zostawia kreski, stałe światło ciągłą linię.
 * W wierszu: nazwa z lewej, ewentualnie wniosek z prawej.
 */
const Slad: React.FC<{ t: number; od: number; doo: number; y: number; sw: Swieci; naz: string; wn?: string; wnOd?: number }> = ({ t, od, doo, y, sw, naz, wn, wnOd = 0 }) => {
  const we = k(t, od, od + 0.3, OUT)
  const wy = k(t, doo - 0.14, doo)
  if (we <= 0) return null
  const X0 = 500
  const W = wn ? 890 : 1290
  const OKNO = 4.6 // tyle sekund mieści taśma czasu przy pełnej szerokości
  const PX = 1290 / OKNO
  const pali = sw.find(([a, b]) => t >= a && t < b)
  return (
    <div style={{ position: 'absolute', left: 0, top: y, width: 1920, height: 104, opacity: Math.min(1, we * 2.4) * (1 - wy), transform: `translateX(${(1 - we) * -70}px)` }}>
      <div style={{ position: 'absolute', left: 110, top: 0, width: 366, height: 104, borderRadius: 18, background: '#FFFFFF', color: TUSZ, fontSize: naz.length > 9 ? 50 : 54, fontWeight: 700, letterSpacing: '-0.03em', lineHeight: '100px', textAlign: 'center', whiteSpace: 'pre' }}>{naz}</div>
      <svg width={1920} height={104} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
        <defs>
          <clipPath id={`slad${Math.round(y)}`}>
            <rect x={X0 + 104} y={27} width={Math.max(0, W - 128)} height={50} rx={12} />
          </clipPath>
        </defs>
        <rect x={X0} y={0} width={W} height={104} rx={22} fill={TUSZ} />
        <circle cx={X0 + 54} cy={52} r={27} fill={pali ? pali[2] : '#33414D'} />
        <g clipPath={`url(#slad${Math.round(y)})`}>
          {sw.map(([a, b, kol]) => {
            const x1 = X0 + 104 + (t - Math.min(t, b)) * PX
            const x2 = X0 + 104 + (t - a) * PX
            return t > a && x1 < 1920 ? <rect key={a} x={x1} y={27} width={Math.max(0, x2 - x1)} height={50} fill={kol} rx={b < t ? 8 : 0} /> : null
          })}
        </g>
      </svg>
      {wn && (
        <div style={{ position: 'absolute', left: X0 + 924, top: 0, width: 386, height: 104, borderRadius: 18, background: '#FFFFFF', color: TUSZ, fontSize: 54, fontWeight: 700, letterSpacing: '-0.022em', lineHeight: '100px', textAlign: 'center', whiteSpace: 'pre', opacity: k(t, wnOd, wnOd + 0.16), transform: `translateX(${40 * (1 - k(t, wnOd, wnOd + 0.3, OUT))}px)` }}>{wn}</div>
      )}
    </div>
  )
}
/** trójkąt ostrzeżenia obok płytki napisu */
const Uwaga: React.FC<{ t: number; od: number; doo: number; x: number }> = ({ t, od, doo, x }) => (
  <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: 1 - k(t, doo - 0.12, doo) }}>
    <g transform={`translate(${x} 124) scale(${k(t, od, od + 0.2, OUT) * (1 + 0.1 * drga(t, od + 0.12, 5, 7))})`}>
      <path d="M0 -50L58 46H-58Z" fill={TUSZ} stroke={TUSZ} strokeWidth={14} strokeLinejoin="round" />
      <path d="M0 -22V14M0 30V31" stroke={ZOLTE} strokeWidth={13} strokeLinecap="round" />
    </g>
  </svg>
)
/** opis granicy przy podziałce na podłodze: wielka liczba stopni i płytka, kogo dotyczy */
const Granica: React.FC<{ c: Kadr; st: number; x: number; ciemny: number; uderz?: number; t: number; op: number; pl?: string; plOd?: number }> = ({ c, st, x, ciemny, uderz = 1e9, t, op, pl, plOd = 1e9 }) => {
  const [sx, sy] = naEkran(c, [x, 0, LIN_Z + 2.6])
  // poza kadrem znika, zanim dotknie brzegu obrazu
  const o = op * k(sx, 24, 90, (v) => v) * (1 - k(sx, 1540, 1620, (v) => v))
  if (o <= 0.003) return null
  const s = 1 + 0.16 * Math.abs(drga(t, uderz, 2.2, 4))
  // napis leży równolegle do podziałki, więc kreska nigdy go nie przecina
  const [bx, by] = naEkran(c, [x + 14, 0, LIN_Z + 2.6])
  return (
    <div style={{ position: 'absolute', left: sx, top: sy + 6, opacity: o, transformOrigin: '0 0', transform: `rotate(${Math.atan2(by - sy, bx - sx).toFixed(4)}rad)` }}>
      <div style={{ fontSize: 112, fontWeight: 800, letterSpacing: '-0.04em', lineHeight: '106px', whiteSpace: 'nowrap', color: miesz('#FFFFFF', TUSZ, ciemny), transformOrigin: '0 0', transform: `scale(${s})`, paddingLeft: 14 }}>{st} °C</div>
      {pl && <div style={{ position: 'absolute', left: 288, top: 26, background: '#FFFFFF', color: TUSZ, borderRadius: 14, padding: '6px 22px 10px', fontSize: 46, fontWeight: 700, letterSpacing: '-0.022em', lineHeight: 1.1, whiteSpace: 'pre', opacity: k(t, plOd, plOd + 0.14), transform: `translateX(${-24 * (1 - k(t, plOd, plOd + 0.26, OUT))}px)` }}>{pl}</div>}
    </div>
  )
}

/** środek kabla głowicy od ścianki do wtyczki (punkty jak w d.kabelGl, w świecie) */
const KABEL = new THREE.CatmullRomCurve3([[-2.8, 35.9, 5.8], [-0.2, 35.6, 6.4], [1.2, 34.4, 8.2], [3.2, 33.3, 10.8], [3.2, 32.75, 11.6]].map(([x, y, z]) => new THREE.Vector3(x, y, z)), false, 'catmullrom', 0.5).getPoints(40).map((p): V3 => M(p.x, p.y, p.z))

/**
 * Dwa komunikaty na zmianę: dwie ścieżki jedna pod drugą, taśma czasu płynie w prawo. Ścieżka zapisuje się wtedy, gdy ekran pokazuje jej komunikat,
 * więc klocki układają się naprzemiennie. zm = chwile zmian (pierwszy komunikat = ścieżka 0).
 */
const Sciezki: React.FC<{ t: number; od: number; doo: number; naz: [string, string]; zm: number[] }> = ({ t, od, doo, naz, zm }) => {
  const wy = k(t, doo - 0.14, doo)
  const X0 = 762
  const SZ = 1048
  const PX = 215 // px na sekundę
  const nr = zm.filter((a) => t >= a).length - 1 // który odcinek trwa teraz
  return (
    <>
      {naz.map((n, w) => {
        const we = k(t, od + w * 0.1, od + 0.32 + w * 0.1, OUT)
        const teraz = nr >= 0 && nr % 2 === w
        return (
          <div key={n} style={{ position: 'absolute', left: 0, top: 56 + w * 122, width: 1920, height: 104, opacity: Math.min(1, we * 2.4) * (1 - wy), transform: `translateX(${(1 - we) * -70}px)` }}>
            <div style={{ position: 'absolute', left: 110, top: 0, width: 628, height: 104, borderRadius: 18, background: '#FFFFFF', color: TUSZ, fontSize: 54, fontWeight: 700, letterSpacing: '-0.03em', lineHeight: '100px', textAlign: 'center', whiteSpace: 'pre' }}>{n}</div>
            <svg width={1920} height={104} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
              <defs>
                <clipPath id={`sciezka${w}`}>
                  <rect x={X0 + 104} y={27} width={SZ - 128} height={50} rx={12} />
                </clipPath>
              </defs>
              <rect x={X0} y={0} width={SZ} height={104} rx={22} fill={TUSZ} />
              <circle cx={X0 + 54} cy={52} r={27} fill={teraz ? '#FFFFFF' : '#33414D'} />
              <g clipPath={`url(#sciezka${w})`}>
                {zm.map((a, i) => {
                  if (i % 2 !== w || t <= a) return null
                  const b = zm[i + 1] ?? Infinity
                  const x1 = X0 + 104 + (t - Math.min(t, b)) * PX
                  const x2 = X0 + 104 + (t - a) * PX
                  return x1 < 1920 ? <rect key={i} x={x1 + (b < t ? 3 : 0)} y={27} width={Math.max(0, x2 - x1 - (b < t ? 6 : 3))} height={50} fill="#FFC21A" rx={8} /> : null
                })}
              </g>
            </svg>
          </div>
        )
      })}
    </>
  )
}

const ZIMNA: StanEkranu = ALERTY.underTemp
/** drugi komunikat (nie ma go w ALERTY); potwierdzony jest sam tytuł, więc bez wymyślonego wiersza opisu */
const CZUJNIK: StanEkranu = { e: 'alert', tyt: 'Head Thermistor Fault', l: [], kol: 'y' }
const GOTOWA: StanEkranu = { e: 'home', stan: 'idle' }

const zimno = (B: Budowa): Koniec => {
  const { T, H } = B
  const { LED, W } = H
  // ZT620 jest szersza: kadry ogólne z większej odległości i z celem na środku bryły
  const F = H.z620 ? 1.13 : 1
  const P = W / 2
  const [s2, s3, s4, s5, s6, s7, s8] = [2, 3, 4, 5, 6, 7, 8].map((n) => B.S(n))
  const L0 = LED(0)
  const XC = KAL_X + KAL_W[H.w] / 2
  /** kadr na diody i górną część ekranu; dy przesuwa w górę */
  const EK = (dy = 0): V3 => naPanelu(EKR.x, 27.6 + dy, EKR_Z)
  /** STATUS miga na żółto od chwili f (zapala się co sekundę) */
  const miga = (d: Drukarka, t: number, f: number) => {
    panel(d, [null, null, null, null, null])
    if (t >= f) d.dioda('status', SWIECI.y, bl(t, f))
  }
  /** druk: taśma barwiąca i etykiety razem */
  const druk = (d: Drukarka, p: number, wystaje = 11) => {
    d.barwiaca({ posuw: p })
    d.etykiety({ posuw: p, wystaje, druk: 'druk', ugiecie: 0.85 })
  }

  // ═════ 1. Zimno nachodzi od lewej, przykrywa drukarkę: STATUS zaczyna migać, HEAD UNDER TEMP ═════
  const hea = T(1, 'head')
  const sta = T(1, 'status')
  const MIG = miedzy(1.0) // chłód dochodzi do diody
  const k1: Kl[] = [
    { t: 0, az: 40, el: 11, d: 94 * F, cel: [P, 25, 2], fov: 28 },
    { t: 1.0, az: 32, el: 9, d: 88 * F, cel: [P, 25, 2], fov: 28 },
    { t: 2.1, az: 22, el: 8, d: 78 * F, cel: [-1.6 + P * 0.6, 26, 5], fov: 28 },
    { t: hea - 0.12, az: 5, el: 5, d: 120 * F, cel: [P, 25.2, 0], fov: 28 },
    { t: sta - 0.1, az: 2.5, el: 5, d: 117 * F, cel: [P, 25.2, 0], fov: 28 },
    { t: sta + 0.44, az: -8, el: 4, d: 22, cel: EK(1.9), fov: 27 },
    { t: s2 + 0.4, az: -3, el: 4, d: 19, cel: EK(1.6), fov: 27 },
  ]
  const s1 = haslo({ tx: 'HEAD UNDER TEMP', ref: lot(hea + 0.5, k1, { dryf: 0 }), szer: 0.86 })
  B.ujecie({
    od: 0,
    poza: (d, t) => {
      const c = lot(t, k1)
      // granica 5 °C przecina drukarkę ok. 1,0 s, granica 0 °C ok. 1,5 s
      pokoj(d, { tp: lerp(10.5, -10, k(t, 0.1, 2.3, (x) => x * x * (3 - 2 * x))), kr: 1 - k(t, 2, 2.3) })
      druk(d, 20 + bieg(t, -0.5, MIG, 16))
      if (t < MIG) {
        panel(d, ['g', null, null, null, null])
        d.pokaz(GOTOWA)
      } else {
        miga(d, t, MIG)
        d.pokaz(ZIMNA)
      }
      s1(d, c, oknoSlowa(t, hea - 0.06, sta - 0.08), '#FFFFFF', { dy: -0.9 * (1 - k(t, hea - 0.06, hea + 0.2, OUT)) })
      return { kadr: c, ust: zalane(GLEB, cien(c)) }
    },
  })
  B.N.push({ od: sta + 0.3, doo: s2 + 0.5, el: (t) => <Slad t={t} od={sta + 0.32} doo={s2 + 0.16} y={96} sw={miganie(MIG, 9)} naz="STATUS miga" /> })
  B.dz('druk', 0, 0.45, { dl: MIG })
  B.dz('powietrze', 0.7, 0.6)
  B.dz('lampka', MIG, 0.9)
  for (const i of [1, 2, 3, 4, 5]) B.dz('lampka', MIG + i, i > 3 ? 0.7 : 0.35)
  B.dz('uderzenie', hea, 1)
  B.dz('szum', sta + 0.1, 0.45)

  // ═════ 2a. Przekrój głowicy: cała jest zimna ═════
  const LINIA = M(10.3 + W, 28.65, 19.0)
  const ZGL = s2 + 0.06
  const naj = T(2, 'najczęściej')
  const POK = naj - 0.08
  const k2: Kl[] = [
    { t: ZGL, az: 58, el: 9, d: 33, cel: M(8.4 + W, 30.0, 14.8), fov: 28 },
    { t: s2 + 0.95, az: 78, el: 4, d: 22.5, cel: M(10.3 + W, 30.0, 14.9), fov: 28 },
    { t: POK + 0.4, az: 84, el: 3, d: 20.5, cel: M(10.3 + W, 30.0, 14.9), fov: 28 },
  ]
  B.ujecie({
    od: ZGL,
    sc: zLewej(ZGL),
    poza: (d, t) => {
      przekrojGlowicy(d, 0.0, 4)
      pasy(d, 1.2)
      const c = lot(t, k2)
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false, tlo: GLEB }) }
    },
  })
  B.podpis('głowica za zimna', M(10.4 + W, 30.6, 13.2), T(2, 'za') - 0.06, POK - 0.02, 230, -290)
  B.dz('szum', ZGL + 0.1, 0.45)
  B.dz('dotyk', T(2, 'za'), 0.5)

  // ═════ 2b. Pokój jako skala: drukarka stoi poniżej zera ═════
  const TP0 = -3
  const k2b: Kl[] = [
    { t: POK, az: 32, el: 8, d: 152 * F, cel: [2 + P, 17.6, 0], fov: 28 },
    { t: s3 - 0.6, az: 13, el: 7, d: 170 * F, cel: [12 + P, 17.4, 0], fov: 28 },
    { t: s3 + 0.5, az: 10, el: 7, d: 173 * F, cel: [12 + P, 17.4, 0], fov: 28 },
  ]
  const tp2 = (t: number) => lerp(3.4, TP0, k(t, POK + 0.15, POK + 1.6, IO))
  B.ujecie({
    od: POK,
    sc: zLewej(POK),
    poza: (d, t) => {
      const c = lot(t, k2b)
      pokoj(d, { tp: tp2(t), kr: 1, podz: k(t, POK + 0.2, POK + 1.1, IO) })
      druk(d, 4)
      miga(d, t, MIG)
      d.pokaz(ZIMNA)
      return { kadr: c, ust: zalane(GLEB, cien(c)) }
    },
  })
  B.N.push({ od: POK + 0.2, doo: s3 + 0.5, el: (t, c) => <Granica c={c} st={0} x={gdzie(0, tp2(t), W)} ciemny={0} t={t} op={k(t, POK + 0.4, POK + 0.7) * (1 - k(t, s3 + 0.04, s3 + 0.2))} uderz={POK + 1.45} /> })
  B.napis('w pomieszczeniu za chłodno', T(2, 'pomieszczeniu') - 0.04, s3 + 0.02)
  B.dz('szum', POK + 0.1, 0.45)
  B.dz('wysun', POK + 0.8, 0.5)
  B.dz('lampka', POK + 1.5, 0.5)

  // ═════ 3a. Drukuj dalej (ciepłe wejście muzyki): w przekroju ciepło rozchodzi się od linii druku, kadr robi się ciepły z prawej ═════
  const dru = T(3, 'drukuj')
  const nag = T(3, 'nagrzeje')
  const kom = T(3, 'komunikat')
  const zni = T(3, 'zniknie')
  const EKRAN = kom - 0.02
  const START = dru + 0.04
  const DRU = s3 - 0.02
  const k3: Kl[] = [
    { t: DRU, az: 88, el: 3, d: 22.5, cel: M(10.3 + W, 30.0, 14.9), fov: 28 },
    { t: nag, az: 84, el: 4, d: 20, cel: M(10.3 + W, 29.9, 15.2), fov: 28 },
    { t: EKRAN + 0.4, az: 76, el: 5, d: 18.5, cel: M(10.3 + W, 29.8, 15.6), fov: 28 },
  ]
  const grzeje = (t: number) => k(t, START + 0.25, EKRAN - 0.05, (x) => 1 - (1 - x) ** 1.7)
  B.ujecie({
    od: DRU,
    sc: zPrawej(DRU),
    poza: (d, t) => {
      przekrojGlowicy(d, grzeje(t), 4 + bieg(t, START, 30, 11))
      pasy(d, lerp(1.02, -0.2, k(t, START + 0.35, EKRAN - 0.1, IO)))
      const c = lot(t, k3)
      return { kadr: c, ust: jasno({ ...cien(c), podloga: false, tlo: GLEB }) }
    },
  })
  B.napis('drukuj dalej', dru - 0.04, nag - 0.3)
  B.napis('głowica się nagrzewa', nag - 0.14, kom - 0.1)
  B.dz('szum', DRU + 0.12, 0.5)
  B.dz('druk', START, 0.5, { dl: EKRAN - START + 0.1 })
  B.dz('prad', START + 0.5, 0.35)

  // ═════ 3b. Komunikat znika: kreski na śladzie diody zmieniają się w zieloną linię ═════
  const ZNI = miedzy(zni + 0.02)
  const kE: Kl[] = [
    { t: EKRAN, az: -9, el: 5, d: 26, cel: EK(1.5), fov: 27 },
    { t: ZNI, az: -3, el: 4, d: 21.5, cel: EK(1.6), fov: 27 },
    { t: s4 + 0.4, az: 1, el: 4, d: 20, cel: EK(1.6), fov: 27 },
  ]
  B.ujecie({
    od: EKRAN,
    krag: { p: LINIA, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, kE)
      pokoj(d, { tp: 30 })
      if (t < ZNI) {
        miga(d, t, MIG)
        d.pokaz(ZIMNA)
      } else {
        panel(d, ['g', null, null, null, null])
        d.pokaz(GOTOWA)
      }
      druk(d, 20 + bieg(t, EKRAN - 0.5, s4 + 0.6, 11))
      return { kadr: c, ust: zalane(CIEPLO, cien(c)) }
    },
  })
  B.N.push({ od: EKRAN + 0.1, doo: s4 + 0.5, el: (t) => <Slad t={t} od={EKRAN + 0.16} doo={s4 + 0.2} y={96} sw={[...miganie(MIG, ZNI), [ZNI, 1e9, ZIELONY]]} naz="STATUS" /> })
  B.dz('druk', EKRAN + 0.1, 0.3, { dl: s4 - EKRAN - 0.1 })
  B.dz('lampka', ZNI, 1)
  B.dz('klik', ZNI, 0.6)

  // ═════ 4–5. Komunikat zostaje: drukarka jedzie wzdłuż skali, 5 °C z taśmą, 0 °C bez taśmy. Jedno ujęcie ═════
  const zos = T(4, 'zostaje')
  const prz = T(4, 'przenieś')
  const tas = T(4, 'taśmą')
  const pie = T(4, 'pięciu')
  const bez = T(5, 'bez')
  const etk = T(5, 'etykietach')
  const wys = T(5, 'wystarczy')
  const zer = T(5, 'zero')
  const PIEC = miedzy(pie + 0.04) // granica 5 °C mija środek drukarki
  const ZERO = zer + 0.04
  const J1: [number, number] = [prz - 0.02, prz + 1.4]
  const J2: [number, number] = [PIEC - 0.62, PIEC + 0.62]
  const J3: [number, number] = [etk + 0.45, wys + 0.2]
  const jazda = ([a, b]: [number, number]) => (t: number) => k(t, a, b, (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2))
  const [j1, j2, j3] = [J1, J2, J3].map(jazda)
  /** gdzie na skali stoi drukarka */
  const tp = (t: number) => TP0 + 5.4 * j1(t) + 5.2 * j2(t) - 5.0 * j3(t)
  /** ciepła strefa: z taśmą od 5 °C, bez taśmy od 0 °C */
  const ciepla = (t: number) => lerp(5, 0, k(t, wys + 0.16, ZERO + 0.06, IOQ))
  const k4: Kl[] = [
    { t: s4, az: 17, el: 8, d: 162 * F, cel: [4 + P, 16.4, 0], fov: 28 },
    { t: prz - 0.1, az: 11, el: 7, d: 171 * F, cel: [10 + P, 17.4, 0], fov: 28 },
    { t: J1[1], az: 17, el: 8, d: 171 * F, cel: [6 + P, 17.4, 0], fov: 28 },
    { t: tas + 0.9, az: 29, el: 11, d: 188 * F, cel: [6 + P, 15.6, 0], fov: 28 },
    { t: PIEC + 0.3, az: 24, el: 10, d: 180 * F, cel: [3 + P, 17.4, 0], fov: 28 },
    { t: bez + 0.6, az: 36, el: 12, d: 166 * F, cel: [5 + P, 18.4, 0], fov: 28 },
    { t: etk + 0.5, az: 34, el: 11, d: 162 * F, cel: [5 + P, 18, 0], fov: 28 },
    { t: ZERO, az: 14, el: 7, d: 168 * F, cel: [4 + P, 16, 0], fov: 28 },
    { t: s6 + 0.4, az: 7, el: 7, d: 164 * F, cel: [4 + P, 16, 0], fov: 28 },
  ]
  const kam4 = (t: number) => {
    const c = lot(t, k4)
    // przy ruszaniu drukarka wyprzedza kamerę, przy hamowaniu kamera ją dogania
    const v = (f: (t: number) => number) => (f(t + 0.05) - f(t - 0.05)) / 0.1
    const wyprz = -(5.4 * v(j1) + 5.2 * v(j2) - 5.0 * v(j3)) * 1.15
    return { ...c, poz: [c.poz[0] + wyprz, c.poz[1], c.poz[2]] as V3, cel: [c.cel[0] + wyprz, c.cel[1], c.cel[2]] as V3 }
  }
  const DRZ: [number, number] = [tas - 0.12, etk + 0.95] // drzwi w górę i z powrotem
  const W1 = bez + 0.12 // taśma wyjeżdża
  B.ujecie({
    od: s4,
    sc: zLewej(s4),
    poza: (d, t) => {
      const c = kam4(t)
      pokoj(d, { tp: tp(t), od: ciepla(t), kr: 1, podz: k(t, s4, s4 + 0.4), g5: lerp(1, 0.55, k(t, ZERO - 0.2, ZERO + 0.2)) })
      d.otworz(k(t, DRZ[0], DRZ[0] + 0.55, IOQ) * (1 - k(t, DRZ[1], DRZ[1] + 0.55, IOQ)))
      const gl = k(t, bez - 0.32, bez + 0.08, IO) * (1 - k(t, W1 + 0.62, W1 + 0.92, IO))
      d.podnies(gl, gl)
      const w = k(t, W1, W1 + 0.72, (x) => x ** 2.6)
      if (w < 1) {
        d.barwiaca({ posuw: 4, kat: NAW_KAT * gl })
        przesunTasme(d, (90 + W) * w)
      }
      d.etykiety({ posuw: 4, wystaje: 11, druk: 'druk', ugiecie: 0.85 })
      if (t < PIEC) {
        miga(d, t, MIG)
        d.pokaz(ZIMNA)
      } else {
        panel(d, ['g', null, null, null, null])
        d.pokaz(GOTOWA)
      }
      return { kadr: c, ust: zalane(GLEB, cien(c)) }
    },
  })
  const wid4 = (t: number) => k(t, s4 + 0.3, s4 + 0.6) * (1 - k(t, s6 - 0.12, s6 + 0.04))
  B.N.push({
    od: s4 + 0.2,
    doo: s6 + 0.1,
    el: (t, c) => (
      <>
        <Granica c={c} st={0} x={gdzie(0, tp(t), W)} ciemny={1 - k(ciepla(t), 0.6, 1.8, (v) => v)} t={t} op={wid4(t)} uderz={ZERO} pl="bez taśmy" plOd={ZERO - 0.04} />
        <Granica c={c} st={5} x={gdzie(5, tp(t), W)} ciemny={1} t={t} op={wid4(t) * lerp(1, 0.45, k(t, ZERO - 0.3, ZERO))} uderz={PIEC} pl="z taśmą" plOd={T(4, 'najmniej') - 0.04} />
      </>
    ),
  })
  B.napis('komunikat zostaje', zos - 0.3, prz - 0.12)
  B.napis('cieplejsze miejsce', T(4, 'cieplejsze') - 0.1, tas - 0.14)
  B.podpis('taśma barwiąca', M(XC, TRZ_T[1] + 1.5, TRZ_T[0] + 3), T(4, 'barwiącą') - 0.02, PIEC - 0.5, 420, -40)
  B.podpis('etykiety termiczne', M(ET_X + SZER_W[H.w], 25.5, -9.5), etk - 0.04, wys - 0.06, 400, -230)
  B.dz('szum', s4 + 0.1, 0.45)
  B.dz('lampka', s4 + 0.3, 0.7)
  B.dz('wysun', J1[0] + 0.45, 0.8)
  B.dz('klik', J1[1] - 0.1, 0.5)
  B.dz('pokrywa', DRZ[0] + 0.25, 0.6)
  B.dz('wysun', PIEC - 0.25, 0.7)
  B.dz('uderzenie', PIEC, 1)
  B.dz('lampka', PIEC + 0.02, 0.8)
  B.dz('dzwignia', bez, 0.6)
  B.dz('nasun', W1 + 0.4, 0.7)
  B.dz('pokrywa', DRZ[1] + 0.45, 0.6)
  B.dz('wysun', (J3[0] + J3[1]) / 2, 0.6)
  B.dz('uderzenie', ZERO, 1)
  void s5

  // ═════ 6. Żółty zalewa kadr z ekranu (napięte wejście muzyki): dwa komunikaty na zmianę, każdy zapisuje się na swojej ścieżce ═════
  const zmn = T(6, 'na')
  const hut = T(6, 'head')
  const htf = T(6, 'head', 2)
  const fau = T(6, 'fault')
  const ZM = [s6 - 0.2, zmn - 0.1, hut - 0.08, htf - 0.08, fau + 0.62].map(miedzy)
  const k6: Kl[] = [
    { t: s6 - 0.1, az: -10, el: 4, d: 26, cel: EK(1.2), fov: 27 },
    { t: zmn, az: -5, el: 4, d: 21.8, cel: EK(1.55), fov: 27 },
    { t: htf, az: 1, el: 3, d: 20.8, cel: EK(1.6), fov: 27 },
    { t: s7 + 0.4, az: 5, el: 3, d: 20, cel: EK(1.6), fov: 27 },
  ]
  B.ujecie({
    od: s6 - 0.06,
    krag: { p: H.EKR, dl: 0.4 },
    poza: (d, t) => {
      const c = lot(t, k6)
      miga(d, t, MIG)
      d.pokaz(ZM.filter((a) => t >= a).length % 2 ? ZIMNA : CZUJNIK)
      druk(d, 4)
      return { kadr: c, ust: zalane(ZOLTE, cien(c)) }
    },
  })
  B.N.push({ od: s6 + 0.1, doo: s7 + 0.3, el: (t) => <Sciezki t={t} od={s6 + 0.22} doo={s7 + 0.06} naz={['Head Under Temp', 'Head Thermistor Fault']} zm={ZM} /> })
  B.dz('uderzenie', s6 + 0.02, 1)
  B.dz('wysun', s6 + 0.3, 0.4)
  for (const a of ZM.slice(1)) B.dz('klik', a, 0.8)
  B.dz('lampka', ZM[2], 0.6)
  B.dz('lampka', ZM[3], 0.8)

  // ═════ 7a. Kabel głowicy albo czujnik temperatury ═════
  const kab = T(7, 'kabel')
  const alb = T(7, 'albo')
  const czu = T(7, 'czujnik')
  const nie = T(7, 'nie')
  const moz = T(7, 'może')
  const KAB = s7 - 0.04
  const GOR = alb - 0.02
  const LUZ = kab + 0.42 // wtyczka jest poluzowana, sygnał staje
  const luz = (t: number) => 0.42 * k(t, kab, LUZ, IO) + 0.04 * drga(t, LUZ, 4, 6)
  const k7: Kl[] = [
    { t: KAB, az: 40, el: 46, d: 44 + W, cel: M(3.6 + P * 0.5, 31.6, 12.6), fov: 28 },
    { t: kab + 0.25, az: 26, el: 58, d: 25, cel: M(2.2, 33.2, 9.8), fov: 28 },
    { t: GOR + 0.4, az: 17, el: 55, d: 23.5, cel: M(2.2, 33.2, 9.8), fov: 28 },
  ]
  B.ujecie({
    od: KAB,
    krag: { p: H.EKR, dl: 0.38 },
    poza: (d, t) => {
      const c = lot(t, k7)
      d.obudowa(false)
      d.czesci.sciana.visible = true
      // belka z osłoną zakrywa wtyczkę od góry: w tym ujęciu jest zdjęta, tak samo boczne płyty
      d.belka.visible = false
      d.plyty(false)
      d.kalka.visible = false
      d.etykiety({ posuw: 4, wystaje: 2, druk: 'druk' })
      d.kabelGlowicy.visible = true
      // wtyczka nie siedzi do końca: unosi się i zostaje poluzowana
      d.kabelGl(1 - luz(t))
      return { kadr: c, ust: zalane(ZOLTE, { ...cien(c), podloga: false }) }
    },
  })
  // sygnał w kablu: białe kreski płyną do głowicy, przy poluzowanej wtyczce stają i robią się czerwone
  B.N.push({
    od: KAB + 0.3,
    doo: GOR + 0.3,
    el: (t, c) => {
      const PK = KABEL.map(([x, y, z]) => naEkran(c, [x, y + 0.24 + 2.2 * luz(t), z]))
      const ile = k(t, KAB + 0.32, kab + 0.05, OUT)
      const N = Math.max(2, Math.round(PK.length * ile))
      const zle = k(t, LUZ - 0.06, LUZ + 0.06)
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: k(t, KAB + 0.3, KAB + 0.5) * (1 - k(t, GOR + 0.02, GOR + 0.14)) }}>
          <polyline points={PK.slice(0, N).map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')} fill="none" stroke={miesz('#FFFFFF', '#FF4A36', zle)} strokeWidth={13} strokeLinecap="round" strokeDasharray="30 30" strokeDashoffset={-260 * Math.min(t, LUZ)} />
        </svg>
      )
    },
  })
  B.podpis('kabel głowicy', M(1.0, 34.9, 7.9), kab - 0.04, GOR - 0.02, -470, 60)
  B.dz('szum', KAB + 0.1, 0.4)
  B.dz('wtyczka', LUZ - 0.1, 0.7)

  // ═════ 7b. Czujnik temperatury w głowicy; nie dotykaj: ten sam przekrój, tym razem bardzo gorący ═════
  /** czujnik w przekroju: położenie schematyczne (w ceramice, nad paskiem grzejnym) */
  const TER = M(10.4 + W, 29.5, 17.5)
  const k7b: Kl[] = [
    { t: GOR, az: 64, el: 7, d: 27, cel: M(9.5 + W, 30.1, 14.9), fov: 28 },
    { t: czu + 0.4, az: 76, el: 5, d: 20, cel: M(10.3 + W, 30.0, 15.3), fov: 28 },
    { t: moz, az: 80, el: 4, d: 21, cel: M(10.3 + W, 30.1, 14.9), fov: 28 },
    { t: s8 + 0.3, az: 85, el: 4, d: 19, cel: M(10.3 + W, 30.1, 15.1), fov: 28 },
  ]
  B.ujecie({
    od: GOR,
    krag: { p: M(3.2, 32.4, 11.8), dl: 0.38 },
    poza: (d, t) => {
      przekrojGlowicy(d, lerp(0.75, 2.3, k(t, nie, T(7, 'gorąca') + 0.1, IO)), 4)
      const c = lot(t, k7b)
      return { kadr: c, ust: zalane(ZOLTE, { ...cien(c), podloga: false }) }
    },
  })
  B.N.push({
    od: GOR + 0.2,
    doo: nie + 0.1,
    el: (t, c) => {
      const [x, y] = naEkran(c, TER)
      const s = k(t, czu - 0.2, czu + 0.05, OUT) * (1 - k(t, nie - 0.14, nie + 0.02)) * (1 + 0.12 * drga(t, czu, 3, 5))
      return (
        <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0 }}>
          <circle cx={x} cy={y} r={34 * s} fill="#FFFFFF" />
          <circle cx={x} cy={y} r={24 * s} fill={TUSZ} />
        </svg>
      )
    },
  })
  B.podpis('czujnik temperatury', TER, czu - 0.04, nie - 0.14, 120, -330)
  B.napis('nie dotykaj głowicy', nie - 0.02, moz - 0.1)
  B.napis('może być bardzo gorąca', moz - 0.04, s8 - 0.12)
  B.N.push({ od: moz - 0.04, doo: s8 - 0.06, el: (t) => <Uwaga t={t} od={moz - 0.04} doo={s8 - 0.06} x={505} /> })
  B.dz('szum', GOR + 0.1, 0.4)
  B.dz('dotyk', czu, 0.6)
  B.dz('syk', moz, 0.6)
  B.dz('lampka', moz, 0.5)

  // ═════ 8. Serwis (wejście muzyki na starcie sceny) ═════
  const zgl = T(8, 'zgłoś')
  const q = { zgl, ad: T(8, 'serwis'), li: T(8, 'link') }
  const SER = s8 - 0.1
  const k8: Kl[] = [
    { t: SER, az: -9, el: 5, d: 119 * F, cel: [P, 25.4, 0], fov: 28 },
    { t: zgl + 0.4, az: -2, el: 5, d: 114 * F, cel: [P, 25.4, 0], fov: 28 },
  ]
  const s8w = haslo({ tx: 'SERWIS', ref: lot(s8 + 0.7, k8, { dryf: 0 }), szer: 0.7 })
  B.ujecie({
    od: SER,
    krag: { p: LINIA, dl: 0.36 },
    poza: (d, t) => {
      const c = lot(t, k8)
      miga(d, t, MIG)
      d.pokaz(CZUJNIK)
      druk(d, 4)
      s8w(d, c, oknoSlowa(t, SER + 0.32, zgl - 0.14), TUSZ, { dy: -0.9 * (1 - k(t, SER + 0.32, SER + 0.56, OUT)) })
      return { kadr: c, ust: zalane(ZOLTE, cien(c)) }
    },
  })
  B.dz('szum', SER + 0.1, 0.4)
  B.dz('uderzenie', SER + 0.36, 1)
  scenaKoncowa(B, { ...q, p: H.EKR })
  return q
}

export const Zt610HeadUnderTemp = utworzFilm('ZT610', zimno)
export const Zt620HeadUnderTemp = utworzFilm('ZT620', zimno)
