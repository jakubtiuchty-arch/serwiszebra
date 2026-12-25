import React from 'react'
import { Easing } from 'remotion'
import * as THREE from 'three'
import { naEkran, type Kadr, type V3 } from '../hc100/silnik'
import { IN, IO, OUT, TUSZ, clamp01, drga, k, lerp } from '../hc100/wspolne'
import { Kursor, Obwod } from '../zd220/kableNakladki'
import { DRUK, monitorOkien, warstwa } from '../zd220/okna'
import { IOQ, PR, bieg, czerwono, jasno, lerp3, lot, type Kl } from './Film'
import { pasek } from './Goraco'
import { Blona, KAL_SZER, KAL_X, SKOK, torKalki, type Drukarka } from './model'
import type { StanLcd } from './lcd200'
import { BLEDY, GORA200, GOTOWA, KL, RDY, kadry200, poz } from './Zestaw200'
import { Budowa, NAW_KAT, ZIEL, ZOLTE, cien, czyscGlowice, haslo, nawlekanie, panel, samaGlowica, scenaKoncowa, tylkoPustka, utworzFilm, wBok, wcis, zalane, type Koniec } from './Zestaw'
import type { Poza } from './Zasoby'

// ZT220 i ZT230: zrywa się taśma barwiąca (STATUS czerwony, SUPPLIES miga na czerwono, ZT230: ALERT / RIBBON OUT).
// Motyw: napięcie. Czarna taśma napina się przez cały kadr, cienieje w środku i pęka, a kadr pęka razem z nią i rozskakuje się
// na dwie strony. Po każdej czynności taśma jest szersza i wytrzymuje dłużej. Na końcu przechodzi przez kadr równo, ciągnie
// za sobą następną scenę i nie pęka.

// ───────────────────────── taśma w poprzek kadru ─────────────────────────

/** Taśma we współrzędnych kadru: jednostka = połowa wysokości obrazu, (0, 0) = środek, y w górę. */
type Tas = {
  /** miejsce przewężenia i kierunek taśmy (rad) */
  x: number
  y: number
  kat: number
  /** połowa szerokości, o ile cienieje w środku (0..1), jak długie jest przewężenie */
  w: number
  szy?: number
  sig?: number
  /** siła naciągu (podłużne fałdy) i luz (poprzeczne fale) 0..1 */
  nap?: number
  fal?: number
  faz?: number
  /** przesuw materiału z odbitym nadrukiem i jego widoczność */
  pos?: number
  nad?: number
  /** widoczny odcinek wzdłuż taśmy */
  od?: number
  doo?: number
  drg?: number
  /** żar i wypalone dziury na linii głowicy */
  zar?: number
  dz?: number
  /** ziarno kształtu rozdarcia */
  zo?: number
  /** kolor tła = taśma stoi za drukarką */
  tyl?: string
}
/** strona po pęknięciu: −1 lewa, 1 prawa; r = o ile taśma odskoczyła od rozdartego brzegu kadru; tx = przesunięcie warstwy */
type Str = { s?: -1 | 0 | 1; r?: number; tx?: number }

const los = (x: number) => { const v = Math.sin(x * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v) }
const szumik = (x: number) => { const i = Math.floor(x); const f = x - i; return lerp(los(i), los(i + 1), f * f * (3 - 2 * f)) }
const TR = (x: number) => Math.abs(x - Math.floor(x) - 0.5) * 2
/** poszarpana linia pęknięcia: wychylenie wzdłuż taśmy w miejscu b w poprzek (to samo w shaderze) */
const rwa = (b0: number, zo: number) => {
  const b = b0 + zo
  return 0.3 * (0.5 * TR(b * 1.1 + 0.2) + 0.28 * TR(b * 2.7 + 0.45) + 0.14 * TR(b * 6.3 + 0.1) + 0.08 * TR(b * 14 + 0.3) - 0.5)
}
const FRAG = `
precision highp float;
varying vec2 vP;
uniform vec2 uC; uniform vec3 uTlo;
uniform float uTx,uKat,uW,uSzy,uSig,uNap,uFal,uFaz,uPos,uNad,uOd,uDo,uDrg,uZar,uDz,uZo,uSt,uR,uTyl,uBrz,uCien;
float tr(float x){ return abs(fract(x)-.5)*2.; }
float rwa(float b){ b+=uZo; return .3*(.5*tr(b*1.1+.2)+.28*tr(b*2.7+.45)+.14*tr(b*6.3+.1)+.08*tr(b*14.+.3)-.5); }
float G(float x,float m,float s){ x=(x-m)/s; return exp(-x*x); }
float los(float x){ return fract(sin(x*127.1)*43758.5453); }
float szum(float x){ float i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(los(i),los(i+1.),f); }
float szer(float m){ return uW*(1.-uSzy*exp(-m*m/(uSig*uSig))); }
/** x = wzdłuż taśmy (materiał), y = w poprzek, z = pokrycie 0..1 */
vec3 gdzie(vec2 q, float mi){
  float c=cos(uKat), s=sin(uKat);
  float m=q.x*c+q.y*s-uSt*uR, b=-q.x*s+q.y*c;
  b-=uDrg*sin(m*4.6+uFaz)*(uSt==0.?1.:smoothstep(1.6,0.,abs(m)));
  float w=szer(m);
  float a=smoothstep(w+mi,w-mi,abs(b))*smoothstep(uOd-mi,uOd+mi,m)*smoothstep(uDo+mi,uDo-mi,m);
  if(uSt!=0.) a*=smoothstep(-mi,mi,uSt*(m-rwa(b)));
  return vec3(m,b,a);
}
void main(){
  float px=fwidth(vP.y);
  vec2 q=vP+vec2(uTx,0.)-uC;
  vec3 g=gdzie(q,px*.75);
  float m=g.x,b=g.y,w=szer(m),v=b/w,ins=uW>0.?g.z:0.;
  // powierzchnia: przy luzie poprzeczne fale, przy naciągu podłużne fałdy zbiegające się w przewężeniu
  float fala=cos(m*2.7-uFaz*1.1)*.6+cos(m*4.9+1.3-uFaz*1.7)*.4;
  float env=uNap*(.25+.75*exp(-m*m/(uSig*uSig*3.4)));
  float zm=(.5*cos(v*8.+.6+m*.5)+.32*cos(v*15.-1.2-m*.8)+.18*cos(v*27.+2.1))*env;
  float nb=.34*v+.62*zm+uFal*.22*fala*v;
  float nm=uFal*fala;
  float I=.006+.05*G(nb,.2,.09)+.34*G(nb,.44,.075)+.06*G(nb,-.42,.16)+uFal*(.26*G(nm,.52,.15)+.05*G(nm,-.5,.25));
  I+=.05*uNap*uSzy*exp(-m*m/(uSig*uSig*.3));
  I+=.16*smoothstep(w-px*6.,w-px*2.,b)+.05*smoothstep(-w+px*5.,-w+px*2.,b);
  // odbicie nadruku na zużytej taśmie: jedzie razem z nią
  float P=1.05, u=fract((m+uPos)/P)*P, od=0.;
  od+=step(.12,u)*step(u,.62)*step(-.1,v)*step(v,.62)*step(.46,los(floor(u*52.)));
  od+=step(.12,u)*step(u,.5)*step(-.42,v)*step(v,-.28)*step(.3,los(floor(u*34.)+9.));
  od+=step(.12,u)*step(u,.4)*step(-.66,v)*step(v,-.52)*step(.3,los(floor(u*34.)+31.));
  od+=step(.74,u)*step(u,.94)*step(.1,v)*step(v,.62)*.7;
  I+=uNad*.032*od;
  vec3 kol=vec3(.80,.87,.94)*I;
  // żar na linii punktów i przepalone miejsca
  float zr=uZar*G(m,0.,.052);
  kol=mix(kol,mix(vec3(.55,.05,.01),vec3(1.,.42,.05),smoothstep(.35,.85,zr)),smoothstep(.12,.5,zr));
  float dz=smoothstep(0.,.02,uDz*(.05+.13*szum(b*9.+3.)*szum(b*23.))-abs(m-.01*(szum(b*17.)-.5)));
  ins*=1.-dz*step(.001,uDz);
  vec4 o=vec4(0.);
  o.a=uCien*smoothstep(0.,1.,gdzie(q+vec2(-.012,.05),.055).z);
  if(uBrz>0.){
    float c=cos(uKat), s=sin(uKat);
    float m0=vP.x*c+vP.y*s-uC.x*c-uC.y*s, b0=-(vP.x-uC.x)*s+(vP.y-uC.y)*c;
    float d=uSt*(m0-rwa(b0)), sz=.012+.03*tr(b0*7.3+uZo*3.)*tr(b0*2.9+.3);
    float br=smoothstep(sz+px,sz-px,d);
    o=vec4(vec3(1.)*br+o.rgb*(1.-br),br+o.a*(1.-br));
  }
  o=vec4(kol*ins+o.rgb*(1.-ins),ins+o.a*(1.-ins));
  gl_FragColor=uTyl>.5?vec4(o.rgb+uTlo*(1.-o.a),1.):o;
}`
type Plat = THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>
const PLATY = new WeakMap<Drukarka, [Plat, Plat]>()
/** dwie płaszczyzny na cały kadr: przed drukarką i za nią */
const platy = (d: Drukarka) => {
  const j = PLATY.get(d)
  if (j) return j
  const zrob = (tyl: boolean): Plat => {
    const u: Record<string, { value: unknown }> = { uC: { value: new THREE.Vector2() }, uTlo: { value: new THREE.Color() } }
    for (const n of ['uTx', 'uKat', 'uW', 'uSzy', 'uSig', 'uNap', 'uFal', 'uFaz', 'uPos', 'uNad', 'uOd', 'uDo', 'uDrg', 'uZar', 'uDz', 'uZo', 'uSt', 'uR', 'uTyl', 'uBrz', 'uCien']) u[n] = { value: 0 }
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        uniforms: u,
        vertexShader: `varying vec2 vP; void main(){ vP=vec2(position.x*${(16 / 9).toFixed(6)},position.y); gl_Position=vec4(position.xy,${tyl ? '.999' : '-.5'},1.); }`,
        fragmentShader: FRAG,
        transparent: !tyl,
        premultipliedAlpha: true,
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
      })
    )
    m.frustumCulled = false
    m.renderOrder = tyl ? -100 : 900
    m.visible = false
    d.g.add(m)
    return m
  }
  const n: [Plat, Plat] = [zrob(false), zrob(true)]
  d.poZeruj.push(() => n.forEach((m) => (m.visible = false)))
  PLATY.set(d, n)
  return n
}
const wPlat = (m: Plat, a: Tas, st: Str, o: { w?: number; brz?: number; cien?: number }) => {
  const u = m.material.uniforms
  u.uC.value.set(a.x, a.y)
  const v: Record<string, number> = {
    uTx: st.tx ?? 0, uKat: a.kat, uW: o.w ?? a.w, uSzy: a.szy ?? 0, uSig: a.sig ?? 0.55, uNap: a.nap ?? 0, uFal: a.fal ?? 0, uFaz: a.faz ?? 0, uPos: a.pos ?? 0, uNad: a.nad ?? 0,
    uOd: a.od ?? -9, uDo: a.doo ?? 9, uDrg: a.drg ?? 0, uZar: a.zar ?? 0, uDz: a.dz ?? 0, uZo: a.zo ?? 0, uSt: st.s ?? 0, uR: st.r ?? 0, uTyl: a.tyl ? 1 : 0, uBrz: o.brz ?? 0, uCien: o.cien ?? 0,
  }
  for (const n in v) u[n].value = v[n]
  if (a.tyl) u.uTlo.value.set(a.tyl)
  m.visible = true
}
const rysuj = (d: Drukarka, a: Tas, st: Str = {}) => {
  const [p, t] = platy(d)
  if (a.tyl) {
    wPlat(t, a, st, { cien: 0.22 })
    if (st.s) wPlat(p, { ...a, tyl: undefined }, st, { w: 0, brz: 1 })
  } else wPlat(p, a, st, { brz: st.s ? 1 : 0, cien: 0.4 })
}

// ───────────────────────── naciąg i pęknięcie ─────────────────────────

/** od a taśma wpada w kadr i się napina, w p pęka; szarp = ile razy szarpnie, zanim puści */
type Pek = { a: number; p: number; x: number; y: number; kat: number; w: number; szy: number; sig?: number; zo: number; szarp: number; zPrawej?: boolean; stan?: (t: number) => Partial<Tas>; tlo?: boolean }
const W2 = 1.7778
const naciag = (e: Pek, t: number) => {
  const a = e.a + 0.24
  const x = clamp01((t - a) / (e.p - a)) * e.szarp
  const i = Math.min(e.szarp - 1, Math.floor(x))
  const f = x - i
  // każde szarpnięcie: szybko w górę, chwila oporu, odrobina powrotu
  return clamp01((i + k(f, 0, 0.45, OUT) - 0.16 * k(f, 0.5, 1, IO) * (i < e.szarp - 1 ? 1 : 0)) / e.szarp)
}
const przedPeknieciem = (e: Pek, t: number): Tas => {
  const n = naciag(e, t)
  const we = lerp(-2.6, 2.9, k(t, e.a, e.a + 0.3, Easing.bezier(0.3, 0, 0.5, 1)))
  const puszcza = k(t, e.p - 0.09, e.p, IN)
  return {
    x: e.x,
    y: e.y,
    kat: e.kat,
    w: e.w,
    zo: e.zo,
    sig: (e.sig ?? 0.55) * lerp(1.5, 1, n) * lerp(1, 0.6, puszcza),
    szy: e.szy * n ** 1.4 + (0.94 - e.szy) * 0.6 * puszcza,
    nap: n,
    fal: 0.95 * (1 - k(n, 0.05, 0.5, (v) => v)),
    faz: t * 7,
    pos: 2.2 * (t - e.a),
    nad: 1,
    drg: (0.05 * (1 - k(n, 0, 0.35, (v) => v)) + 0.006 * n) * Math.sin(t * 2 * Math.PI * lerp(3, 19, n)),
    ...(e.zPrawej ? { od: -we } : { doo: we }),
    ...e.stan?.(t),
  }
}
const DL = 0.46 // tyle rozskakuje się kadr
const poPeknieciu = (e: Pek, t: number): [Tas, number] => {
  const q = przedPeknieciem(e, e.p - 1e-4)
  const x = t - e.p
  return [{ ...q, zar: (q.zar ?? 0) * (1 - k(x, 0, 0.05)), szy: (q.szy ?? 0) * (1 - 0.55 * k(x, 0, 0.16, OUT)), nap: 1 - k(x, 0, 0.12), fal: 0.7 * k(x, 0, 0.1), faz: (q.faz ?? 0) - 30 * x, drg: 0.09 * Math.sin(x * 46) * Math.exp(-x * 4) }, 1.9 * k(x, 0, 0.34, OUT)]
}
/** tyle (w połowach wysokości) odjechała już każda połowa kadru */
const odskok = (e: Pek, t: number) => 2.75 * k(t, e.p + 0.025, e.p + DL, Easing.bezier(0.25, 0.5, 0.55, 1))
/** połowa kadru po jednej stronie pęknięcia, jako ścieżka SVG */
const polowa = (e: Pek, s: -1 | 1) => {
  const [c, z] = [Math.cos(e.kat), Math.sin(e.kat)]
  const px = (m: number, b: number) => `${((e.x + m * c - b * z) * 540 + 960).toFixed(1)} ${(540 - (e.y + m * z + b * c) * 540).toFixed(1)}`
  const L: string[] = []
  for (let b = -2.6; b <= 2.6001; b += 0.02) L.push(px(rwa(b, e.zo), b))
  return `M${px(s * 5, -2.6)}L${L.join('L')}L${px(s * 5, 2.6)}Z`
}

/** Taśmy całego filmu: opakowuje pozy ujęć i dokłada połowy pękniętych kadrów na wierzch. */
class Tasmy {
  E: { e: Pek; stara: Poza }[] = []
  S: { od: number; doo: number; f: (t: number) => Tas }[] = []
  constructor(private B: Budowa) {}
  /** poza ujęcia razem z taśmą, która jest właśnie w kadrze */
  z(p: Poza, tx?: (t: number) => number): Poza {
    return (d, t) => {
      const w = p(d, t)
      for (const { e } of this.E) if (t >= e.a && t < e.p && !e.tlo) rysuj(d, przedPeknieciem(e, t))
      for (const s of this.S) if (t >= s.od && t < s.doo) rysuj(d, s.f(t), { tx: tx?.(t) })
      return w
    }
  }
  pek(e: Pek, stara: Poza) {
    this.E.push({ e, stara })
    const { B } = this
    if (e.a < e.p - 0.05 && !e.tlo) {
      B.dz('marszcz', e.a + 0.12, 0.45)
      const a = e.a + 0.24
      for (let i = 0; i < e.szarp; i++) B.dz('napiecie', a + ((i + 0.12) * (e.p - a)) / e.szarp, 0.45 + (0.35 * (i + 1)) / e.szarp)
    }
    B.dz('oderwij', e.p + 0.02, 0.8)
    B.dz('uderzenie', e.p + 0.02, 1)
    B.dz('szum', e.p + 0.12, 0.4)
  }
  /** na końcu listy ujęć: połowy kadrów leżą nad nową sceną */
  koniec() {
    for (const { e, stara } of this.E)
      for (const s of [-1, 1] as const) {
        const sc = polowa(e, s)
        const [c, z] = [Math.cos(e.kat), Math.sin(e.kat)]
        this.B.ujecie({
          od: e.p,
          doo: e.p + DL,
          sc: () => sc,
          styl: (t) => ({ transform: `translate(${(s * c * odskok(e, t) * 540).toFixed(1)}px,${(-s * z * odskok(e, t) * 540).toFixed(1)}px)` }),
          poza: (d, t) => {
            const w = stara(d, t)
            const [q, r] = poPeknieciu(e, t)
            rysuj(d, q, { s, r })
            return w
          },
        })
      }
  }
}

/** wielkie słowo wchodzi jak napinana taśma: ściśnięte rozciąga się na całą szerokość i staje */
const naprez = (d: Drukarka, w: ReturnType<typeof haslo>, tx: string, c: Kadr, t: number, a: number, b: number, kol: string) => {
  if (t <= a || t >= b) return
  const M = w.miejsce(d)
  const m = d.haslo(tx, M.poz, M.h, M.a, kol, 0)
  w(d, c, k(t, a, a + 0.1) * (1 - k(t, b - 0.12, b)), kol)
  const e = lerp(0.25, 1, k(t, a, a + 0.2, OUT)) + 0.07 * drga(t, a + 0.14, 4.4, 9)
  m.scale.x *= e
  m.scale.y *= 1 + 0.35 * (1 - e)
}

// ───────────────────────── zerwana taśma w drukarce ─────────────────────────

const zabki = (x: number) => 0.5 * TR(x * 2.3 + 0.2) + 0.28 * TR(x * 6.1 + 0.45) + 0.14 * TR(x * 14.7 + 0.1) + 0.08 * TR(x * 31 + 0.3)
const URWANA = new WeakMap<Drukarka, Blona[]>()
/** taśma zerwana przy głowicy: dolny kawałek kończy się sa cm za linią druku, górny zwisa ze szpuli zwijającej od sb; dx = zsunięcie z trzpieni */
const zerwana = (d: Drukarka, o: { rz?: number; rn?: number; kat?: number; sa?: number; sb?: number; dx?: number; luz?: number }) => {
  const { rz = 3.4, rn = 1.9, kat = 0, sa = 2.2, sb = 6.4, dx = 0, luz = 0 } = o
  let B = URWANA.get(d)
  if (!B) {
    const n = [new Blona(), new Blona()]
    for (const x of n) d.g.add(x.g)
    d.poZeruj.push(() => n.forEach((x) => (x.g.visible = false)))
    URWANA.set(d, (B = n))
  }
  d.barwiaca({ rz, rn, kat, posuw: 8, folia: false })
  d.rolkaK.position.x += dx
  d.gilza.position.x += dx
  const T = torKalki(rz, rn, kat, d.wersja)
  const kawalek = (b: Blona, dl: number, pkt: (s: number) => [number, number], zab: (x: number) => number, odg: number) => {
    b.ustaw(0, dl, pkt, KAL_X, KAL_SZER)
    b.g.position.x = dx
    const P = b.g.geometry.attributes.position as THREE.BufferAttribute
    const W = b.g.geometry.drawRange.count / (72 * 6)
    const od = W - Math.min(W, Math.ceil((2.8 * W) / dl))
    const s0 = (dl * od) / W
    for (let j = 0; j <= 72; j++)
      for (let i = od; i <= W; i++) {
        const u = (i - od) / (W - od)
        const [z, y] = pkt(s0 + (dl - zab(j / 72) - s0) * u)
        P.setXYZ(i * 73 + j, KAL_X + (j / 72) * KAL_SZER, y, z + odg * u ** 3)
      }
    P.needsUpdate = true
  }
  kawalek(B[0], T.druk + sa + 1, (s) => T.p(s - 1), (x) => 1.1 * zabki(x) + 0.9 * x, 0.5 + 0.5 * luz)
  kawalek(B[1], T.L + 1 - T.druk - sb, (s) => T.p(T.L + 1 - s), (x) => 1.1 * zabki(1 - x) + 0.9 * (1 - x), 0.7 + 1.1 * luz)
}
type Barw = NonNullable<Parameters<Drukarka['barwiaca']>[0]>
/** taśma bez fałd; przy podniesionej głowicy folia napina się przed przednią listwą (bez tego listwa ją przebija) */
const barw = (d: Drukarka, o: Barw = {}) => {
  const kat = o.kat ?? 0
  const T = torKalki(o.rz ?? 3.5, o.rn ?? 1.62, kat, d.wersja)
  const y = 13.9 + 9.9 * Math.sin(kat)
  let s0 = T.druk + 1.5
  while (s0 < T.L && T.p(s0)[1] < y) s0 += 0.1
  const w = 0.62 * k(kat, 0.02, 0.2, (v) => v)
  const zw = o.zwis
  Object.getPrototypeOf(d).barwiaca.call(d, { ...o, zm: 0, zwis: w > 0.003 || zw ? (x: number, s: number) => (zw ? zw(x, s) : 0) - w * Math.exp(-(((s - s0) / 1.9) ** 2)) : undefined })
}
const nawijanie = (d: Drukarka, f: () => void) => {
  d.barwiaca = (o) => barw(d, o ?? {})
  f()
  delete (d as Partial<Drukarka>).barwiaca
}

// ───────────────────────── głowica od spodu: strzępki, alkohol ─────────────────────────

/** środek paska grzejnego podniesionej głowicy i kierunek w poprzek paska (świat, głowica −0,5 rad) */
const PAS: V3 = [KAL_X + KAL_SZER / 2, 16.48, 16.14]
const WPOP: V3 = [0, 0.479, 0.878]
const NORM: V3 = [0, -0.878, 0.479]
const naSpodzie = (x: number, u: number, n: number): V3 => [x, PAS[1] + u * WPOP[1] + n * NORM[1], PAS[2] + u * WPOP[2] + n * NORM[2]]
type Spod = { strz: THREE.Mesh[]; mokro: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshPhysicalMaterial> }
const SPODY = new WeakMap<Drukarka, Spod>()
const STRZ: [number, number, number, number][] = [[-1.7, 0.1, 1.5, 0.95], [0.9, -0.12, 1.9, 0.8], [3.4, 0.16, 1.2, 1.05], [5.6, -0.05, 2.1, 0.85], [7.6, 0.1, 1.1, 0.7]] // x, u, szerokość, głębokość
const spody = (d: Drukarka): Spod => {
  const j = SPODY.get(d)
  if (j) return j
  const mat = new THREE.MeshPhysicalMaterial({ color: '#0B0C0E', roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.2, side: THREE.DoubleSide })
  const strz = STRZ.map(([, , sz, gl], n) => {
    // strzępek folii: poszarpany płatek, lekko odgięty od głowicy
    const s = new THREE.Shape()
    const N = 26
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2
      const r = 0.62 + 0.38 * TR(i * 0.37 + n * 0.71) + 0.12 * TR(i * 0.81 + n)
      s[i ? 'lineTo' : 'moveTo']((sz / 2) * r * Math.cos(a), (gl / 2) * r * Math.sin(a))
    }
    const g = new THREE.ShapeGeometry(s)
    const p = g.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < p.count; i++) p.setZ(i, 0.06 + 0.34 * Math.max(0, p.getY(i)) ** 2 + 0.05 * Math.sin(p.getX(i) * 5 + n))
    g.computeVertexNormals()
    const m = new THREE.Mesh(g, mat)
    m.castShadow = true
    return m
  })
  const mokro = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.15), new THREE.MeshPhysicalMaterial({ color: '#CFE6F2', transparent: true, opacity: 0.4, roughness: 0.04, clearcoat: 1, envMapIntensity: 2.2, depthWrite: false }))
  mokro.renderOrder = 4
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(...WPOP), new THREE.Vector3(...NORM)))
  for (const m of [...strz, mokro]) {
    m.quaternion.copy(q)
    m.visible = false
    d.g.add(m)
  }
  d.poZeruj.push(() => [...strz, mokro].forEach((m) => (m.visible = false)))
  const n = { strz, mokro }
  SPODY.set(d, n)
  return n
}

// ───────────────────────── rolka z odwiniętym końcem i etykieta do próby ─────────────────────────

const YR = 60 // rolka stoi w pustej przestrzeni
const RR = 3.5
const RL = 10.9
type Proba = { g: THREE.Group; pas: [Blona, Blona]; et: THREE.Group; siat: [THREE.Mesh, THREE.Mesh]; slad: THREE.Mesh }
const PROBY = new WeakMap<Drukarka, Proba>()
const [ES, EW] = [10.0, 5.1] // etykieta: szerokość i wysokość
const [EN, EM] = [60, 30]
export const proba = (d: Drukarka): Proba => {
  const j = PROBY.get(d)
  if (j) return j
  const g = new THREE.Group()
  const farba = new THREE.MeshStandardMaterial({ color: '#0A0B0D', roughness: 0.62, envMapIntensity: 0.9 })
  const bok = new THREE.MeshStandardMaterial({ color: '#1B1D20', roughness: 0.7 })
  const tekt = new THREE.MeshStandardMaterial({ color: '#B98B5E', roughness: 0.85, side: THREE.DoubleSide })
  const cyl = (r: number, l: number, m: THREE.Material, otw = false) => {
    const c = new THREE.CylinderGeometry(r, r, l, 128, 1, otw)
    c.rotateZ(Math.PI / 2)
    const s = new THREE.Mesh(c, m)
    s.castShadow = s.receiveShadow = true
    g.add(s)
    return s
  }
  cyl(RR, RL, farba, true)
  for (const z of [-1, 1]) {
    const k0 = new THREE.Mesh(new THREE.RingGeometry(1.62, RR, 128), bok)
    k0.position.x = (z * RL) / 2
    k0.rotation.y = (z * Math.PI) / 2
    const k1 = new THREE.Mesh(new THREE.RingGeometry(1.24, 1.62, 96), tekt)
    k1.position.x = z * (RL / 2 + 0.3)
    k1.rotation.y = (z * Math.PI) / 2
    g.add(k0, k1)
    // zwoje na boku rolki
    for (let i = 1; i < 9; i++) {
      const o = new THREE.Mesh(new THREE.RingGeometry(1.62 + i * 0.2, 1.645 + i * 0.2, 128), new THREE.MeshBasicMaterial({ color: '#2C2F33' }))
      o.position.x = z * (RL / 2 + 0.012)
      o.rotation.y = (z * Math.PI) / 2
      g.add(o)
    }
  }
  cyl(1.62, RL + 0.6, tekt, true)
  const w = cyl(1.24, RL + 0.6, new THREE.MeshStandardMaterial({ color: '#7E5E3E', roughness: 0.9, side: THREE.BackSide }), true)
  w.castShadow = false
  // odwinięty koniec: z wierzchu matowa farba, od spodu błyszcząca folia
  const pas: [Blona, Blona] = [new Blona(170, 60), new Blona(170, 60)]
  Object.assign(pas[0].mat, { side: THREE.FrontSide, roughness: 0.62, clearcoat: 0, envMapIntensity: 0.9 })
  pas[0].mat.color.set('#0A0B0D')
  Object.assign(pas[1].mat, { side: THREE.BackSide, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.7 })
  pas[1].mat.color.set('#5C666E')
  g.add(pas[0].g, pas[1].g)
  // miejsce, z którego etykieta zabrała farbę
  const sg = new THREE.PlaneGeometry(1.9, 1.7, 10, 12)
  {
    const p = sg.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < p.count; i++) {
      const [x, y] = [p.getX(i), p.getY(i)]
      p.setXYZ(i, x, (RR + 0.012) * Math.sin(y / RR), (RR + 0.012) * Math.cos(y / RR))
    }
    sg.computeVertexNormals()
  }
  const plama = document.createElement('canvas')
  plama.width = plama.height = 256
  {
    const c = plama.getContext('2d')!
    c.fillStyle = '#fff'
    c.beginPath()
    for (let i = 0; i < 120; i++) {
      const a = (i / 120) * Math.PI * 2
      const r = 86 + 26 * szumik(5 + 2 * Math.cos(a)) + 14 * szumik(9 + 3 * Math.sin(a)) + 5 * szumik(i * 0.6)
      c.lineTo(128 + r * Math.cos(a), 128 + r * Math.sin(a))
    }
    c.fill()
  }
  const pt = new THREE.CanvasTexture(plama)
  const slad = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ color: '#4A535B', alphaMap: pt, transparent: true, roughness: 0.42 }))
  g.add(slad)
  // etykieta: z przodu nadruk, z tyłu klej z czarną plamą na rogu
  const et = new THREE.Group()
  const geo = new THREE.PlaneGeometry(ES, EW, EN, EM)
  const przod = (d.teks.druk as THREE.Texture).clone()
  przod.needsUpdate = true
  przod.wrapS = przod.wrapT = THREE.ClampToEdgeWrapping
  przod.repeat.set(ES / 10.4, EW / 5.4)
  przod.offset.set(0.2 / 10.4, 0.15 / 5.4)
  const tyl = document.createElement('canvas')
  tyl.width = 1200
  tyl.height = 612
  {
    const c = tyl.getContext('2d')!
    c.fillStyle = '#EEE7D2'
    c.fillRect(0, 0, 1200, 612)
    c.fillStyle = '#121315'
    c.beginPath()
    // róg, który dotykał rolki: lewy dolny od przodu
    c.moveTo(0, 612)
    c.lineTo(0, 612 - 236)
    for (let i = 0; i <= 90; i++) {
      const a = -Math.PI / 2 + (i / 90) * (Math.PI / 2)
      const r = 196 + 52 * szumik(i * 0.09 + 3) + 22 * szumik(i * 0.27 + 8) + 7 * szumik(i * 0.8)
      c.lineTo(r * Math.cos(a), 612 + r * Math.sin(a))
    }
    c.lineTo(236, 612)
    c.fill()
    // prześwity, bo farba schodzi nierówno
    c.globalCompositeOperation = 'source-atop'
    c.fillStyle = '#EEE7D2'
    for (let i = 0; i < 60; i++) c.fillRect(236 * los(i), 612 - 236 * los(i + 77), 2 + 12 * los(i + 31) ** 2, 1.5 + 2.5 * los(i + 53))
  }
  const tt = new THREE.CanvasTexture(tyl)
  tt.colorSpace = THREE.SRGBColorSpace
  tt.anisotropy = 8
  const siat: [THREE.Mesh, THREE.Mesh] = [
    new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: przod, roughness: 0.6, side: THREE.FrontSide })),
    new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tt, roughness: 0.42, side: THREE.BackSide })),
  ]
  siat[0].castShadow = true
  siat[0].receiveShadow = true
  et.add(...siat)
  d.g.add(g, et)
  const n: Proba = { g, pas, et, siat, slad }
  const zeruj = () => (g.visible = et.visible = false)
  zeruj()
  d.poZeruj.push(zeruj)
  PROBY.set(d, n)
  return n
}
/** odwinięty koniec taśmy: dl = długość poza rolką, wyw = jak mocno koniec wywija się spodem do góry (0..1) */
const torKonca = (wyw: number) => {
  // tor: po wierzchu rolki do przodu, łagodnie w dół, potem w górę i z powrotem
  const N = 160
  const P: [number, number][] = []
  let [z, y, a] = [0, RR + 0.03, 0]
  const ds = 0.1
  for (let i = 0; i <= N; i++) {
    P.push([z, y])
    const s = i * ds
    const kr = s < 3 ? -0.2 : s < 6 ? lerp(-0.12, 0.05, (s - 3) / 3) : 0.05 + 0.6 * wyw * k(s, 6, 8.5, (v) => v)
    a += kr * ds
    z += Math.cos(a) * ds
    y += Math.sin(a) * ds
  }
  const pkt = (s: number): [number, number] => {
    if (s <= 0) return [RR * Math.sin(s / RR) * 1.008, RR * Math.cos(s / RR) * 1.008]
    const i = Math.min(N - 1, Math.floor(s / ds))
    const f = Math.min(1, s / ds - i)
    return [lerp(P[i][0], P[i + 1][0], f), lerp(P[i][1], P[i + 1][1], f)]
  }
  return pkt
}
export const koniecTasmy = (q: Proba, dl: number, wyw: number) => {
  const pkt = torKonca(wyw)
  for (const b of q.pas) b.ustaw(-1.5, Math.max(-1.4, dl), pkt, -RL / 2, RL)
}
/** wygina etykietę przy przyklejonym rogu: zg = jak mocno reszta odchodzi od rolki */
const zegnij = (q: Proba, zg: number, klei: number) => {
  const geo = q.siat[0].geometry as THREE.PlaneGeometry
  const p = geo.attributes.position as THREE.BufferAttribute
  for (let i = 0; i <= EM; i++)
    for (let j = 0; j <= EN; j++) {
      const x = -ES / 2 + (j / EN) * ES
      const y = EW / 2 - (i / EM) * EW
      const [u, v] = [x + ES / 2, y + EW / 2] // od rogu
      const D = Math.max(0, (u * 0.86 + v * 0.5) - 1.3)
      const c = klei * -((Math.min(v, 1.5) - 0.8) ** 2 / (2 * RR)) // róg układa się na walcu
      p.setXYZ(i * (EN + 1) + j, x, y, c + zg * D ** 1.55)
    }
  p.needsUpdate = true
  geo.computeVertexNormals()
}

// ───────────────────────── film ─────────────────────────

const film = (B: Budowa): Koniec => {
  const { T, H } = B
  const S = (n: number) => B.S(n)
  const Z230 = H.w === 'ZT230'
  const { LED } = H
  const { DP, ED } = kadry200(H)
  const F = new Tasmy(B)
  const [s4, s5, s6, s7, s8, s9, s10] = [4, 5, 6, 7, 8, 9, 10].map(S)
  const mig = (t: number) => BLEDY.tasma.st(t - 0.3) // pierwsze mignięcie tuż po pęknięciu taśmy
  const lcd = (d: Drukarka, s: StanLcd) => Z230 && d.lcd(s)
  const RO = BLEDY.tasma.lcd

  // chwile pęknięć
  const P1 = T(1, 'zrywa') - 0.02
  const P2 = T(2, 'przepala') - 0.3
  const P3 = S(3) - 0.2
  const P4 = s4 - 0.05
  const P5 = s5 - 0.05
  const P6 = s6 + 0.24
  const P7 = T(7, 'zrywa') - 0.02
  const P8 = T(10, 'zrywa') - 0.02

  // ═════ 1. Nazwa modelu, druk; taśma napina się przez kadr i pęka; czerwona SUPPLIES zalewa kadr; ZERWANA TAŚMA ═════
  const FL = P1 + 0.44
  const SL = FL + 0.66
  const k1: Kl[] = [
    { t: 0, az: 21, el: 6, d: 114, cel: [0, 21.8, 0], fov: 28 },
    { t: P1, az: 12, el: 5, d: 106, cel: [0, 21.9, 0], fov: 28 },
    { t: P1 + 0.6, az: 10, el: 5, d: 104, cel: [0, 21.9, 0], fov: 28 },
  ]
  const w0 = haslo({ tx: H.w, ref: lot(1.7, k1, { dryf: 0 }), gora: GORA200, szer: 0.72 })
  const poza1: Poza = (d, t) => {
    const c = lot(t, k1)
    panel(d, GOTOWA)
    lcd(d, RDY)
    const p = bieg(t, 0.05, P1, 11)
    d.etykiety({ posuw: 7 + p, wystaje: 1.4 + Math.min(p, 12.4), druk: 'druk', ugiecie: 0.8 })
    w0(d, c, 1, TUSZ)
    return { kadr: c, ust: jasno(cien(c)) }
  }
  F.pek({ a: 0.7, p: P1, x: 0.16, y: -0.5, kat: 0.07, w: 0.17, szy: 0.5, zo: 0.3, szarp: 3 }, poza1)
  B.ujecie({ od: 0, doo: P1, poza: F.z(poza1) })
  B.dz('szum', 0.05, 0.4)
  B.dz('druk', 0.05, 0.4, { dl: P1 })

  const k1b: Kl[] = [
    { t: P1, az: -14, el: 4, d: Z230 ? 13 : 11.4, cel: ED, fov: 28 },
    { t: FL + 0.12, az: -6, el: 3, d: Z230 ? 12 : 10.4, cel: ED, fov: 28 },
    { t: SL + 0.04, az: -14, el: 5, d: 108, cel: [0, 22.2, 0], fov: 28 },
    { t: P2, az: -8, el: 5, d: 105, cel: [0, 22.2, 0], fov: 28 },
    { t: P2 + 0.6, az: -5, el: 5, d: 104, cel: [0, 22.2, 0], fov: 28 },
  ]
  const wZ = haslo({ tx: 'ZERWANA TAŚMA', ref: lot(P2, k1b, { dryf: 0 }), gora: GORA200, szer: 0.84 })
  const p1b = (d: Drukarka, t: number): Kadr => {
    const c = lot(t, k1b)
    panel(d, mig(t))
    lcd(d, RO)
    d.etykiety({ posuw: 20, wystaje: 13.8, druk: 'druk', ugiecie: 0.8 })
    return c
  }
  const poza1b: Poza = (d, t) => { const c = p1b(d, t); return { kadr: c, ust: jasno(cien(c)) } }
  const poza1c: Poza = (d, t) => {
    const c = p1b(d, t)
    naprez(d, wZ, 'ZERWANA TAŚMA', c, t, SL - 0.06, P2 + 9, '#FFFFFF')
    return { kadr: c, ust: czerwono(cien(c)) }
  }
  B.ujecie({ od: P1, doo: FL + 0.6, poza: poza1b })
  F.pek({ a: P2 - 0.62, p: P2, x: 0.3, y: -0.5, kat: -0.06, w: 0.17, szy: 0.55, zo: 1.1, szarp: 1, zPrawej: true }, poza1c)
  B.ujecie({ od: FL, doo: P2, krag: { p: LED(3), dl: 0.46 }, poza: F.z(poza1c) })
  B.dz('lampka', P1 + 0.12, 1)
  B.dz('lampka', FL, 0.8)
  B.dz('uderzenie', SL + 0.06, 0.9)

  // ═════ 2. Od spodu: gorąca linia głowicy przepala przeciąganą taśmę; zaczernienie za wysokie ═════
  const prz = T(2, 'przepala')
  const zac = T(2, 'zaczernienie')
  const k2: Kl[] = [
    { t: P2, az: 24, el: -20, d: 40, cel: [2.4, 16.9, 15.8], fov: 28 },
    { t: prz + 0.5, az: 8, el: -25, d: 30, cel: [2.15, 16.6, 16], fov: 28 },
    { t: zac + 0.1, az: 2, el: -26, d: 29, cel: [2.15, 16.5, 16], fov: 28 },
    { t: P3 + 0.6, az: -4, el: -27, d: 27, cel: [2.15, 16.5, 16], fov: 28 },
  ]
  // skala dochodzi do tej samej wartości, od której zaczyna się scena ustawień
  const zaczern = (t: number) => lerp(6, Z230 ? 20 : 19, k(t, zac - 0.1, T(2, 'wysokie') + 0.1, IO))
  const zar2 = (t: number) => 0.45 * k(t, prz - 0.2, prz + 0.5) + 0.55 * k(t, zac - 0.1, T(2, 'wysokie') + 0.1, IO)
  /** taśma pod głowicą: środek, kierunek i szerokość liczone z rzutu głowicy na kadr */
  const podGlowica = (t: number): Partial<Tas> => {
    const c = lot(t, k2)
    const q = (p: V3) => { const [x, y] = naEkran(c, p); return [(x - 960) / 540, (540 - y) / 540] }
    const o = q(naSpodzie(PAS[0], 0, 0.1))
    const u = q(naSpodzie(PAS[0], 3, 0.1))
    const b = q(naSpodzie(PAS[0] + KAL_SZER / 2, 0, 0.1))
    const peka = k(t, P3 - 0.5, P3, (v) => v)
    return {
      x: o[0], y: o[1], kat: Math.atan2(u[1] - o[1], u[0] - o[0]) + (u[1] < o[1] ? Math.PI : 0), w: Math.hypot(b[0] - o[0], b[1] - o[1]),
      od: -9, doo: 9, pos: 1.5 * (t - P2) - 0.9 * k(t, zac, P3) , zar: zar2(t), dz: 0.12 * k(t, zac, P3 - 0.5) + 0.75 * peka, szy: 0.05 + 0.1 * k(t, zac, P3 - 0.4) + 0.3 * peka,
      fal: 0.16 * (1 - k(t, zac, P3 - 0.6)), nap: 0.25 + 0.6 * k(t, zac, P3 - 0.3), sig: 0.5, drg: 0.004 * peka * Math.sin(t * 120), faz: t * 3,
    }
  }
  const poza2: Poza = (d, t) => {
    const c = lot(t, k2)
    samaGlowica(d)
    pasek(d, 0.25 + 0.75 * zar2(t))
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false, klucz: [8, 18, 46], niebo: 1.2, otoczenie: 0.55 }) }
  }
  // kształt rozdarcia bierze położenie z chwili pęknięcia
  const G3 = podGlowica(P3)
  F.pek({ a: P2, p: P3, x: G3.x!, y: G3.y!, kat: G3.kat!, w: G3.w!, szy: 0.4, zo: 2.3, szarp: 1, stan: podGlowica }, poza2)
  B.ujecie({ od: P2, doo: P3, poza: F.z(poza2) })
  B.napis('głowica przepala taśmę', prz - 0.04, zac - 0.12)
  B.napis('za wysokie zaczernienie', zac - 0.02, P3 - 0.22)
  // skala zaczernienia 0–30 przy prawym brzegu
  B.N.push({
    od: zac - 0.2,
    doo: P3,
    el: (t) => {
      const u = k(t, zac - 0.2, zac + 0.16, OUT)
      const wy = k(t, P3 - 0.16, P3 - 0.01)
      const y = (v: number) => 900 - 21.5 * v
      const v = zaczern(t)
      return (
        <div style={{ position: 'absolute', inset: 0, color: TUSZ, fontWeight: 650, opacity: k(t, zac - 0.2, zac - 0.05) * (1 - wy), transform: `translateX(${360 * (1 - u)}px)` }}>
          <div style={{ position: 'absolute', left: 1600, top: y(30), width: 92, height: 645, background: '#FFFFFF' }} />
          <div style={{ position: 'absolute', left: 1600, top: y(v), width: 92, height: 900 - y(v), background: TUSZ }} />
          {[30, 0].map((x) => (
            <div key={x} style={{ position: 'absolute', left: 1586, width: 120, textAlign: 'center', top: x ? y(30) - 66 : y(0) + 8, fontSize: 50, lineHeight: '56px' }}>{x}</div>
          ))}
          <div style={{ position: 'absolute', left: 1716, width: 180, top: y(v) - 62, fontSize: 132, lineHeight: '124px', fontWeight: 800, letterSpacing: '-0.04em', fontVariantNumeric: 'tabular-nums' }}>{Math.round(v)}</div>
        </div>
      )
    },
  })
  B.dz('marszcz', P2 + 0.3, 0.4)
  B.dz('prad', prz - 0.1, 0.5)
  B.dz('licznik', zac + 0.1, 0.5)
  B.dz('napiecie', zac + 0.3, 0.6)
  B.dz('syk', P3 - 0.62, 0.6)

  // ═════ 3. Pokrywa, głowica, zerwana taśma zjeżdża z trzpieni ═════
  const otw = T(3, 'otwórz')
  const pod3 = T(3, 'podnieś')
  const wyj = T(3, 'wyjmij')
  const uwa = T(3, 'uważaj')
  const gor = T(3, 'gorąca')
  const ZDJ = T(3, 'zerwaną') + 0.1
  const k3: Kl[] = [
    { t: P3, az: 44, el: 11, d: 118, cel: [0, 20.4, 0], fov: 28 },
    { t: otw + 0.56, az: 38, el: 12, d: 122, cel: [0, 23, 0], fov: 28 },
    { t: pod3 + 0.12, az: 47, el: 13, d: 74, cel: [1.6, 18.2, 8], fov: 28 },
    { t: wyj - 0.1, az: 52, el: 11, d: 46, cel: [2.4, 17.6, 11.4], fov: 28 },
    { t: ZDJ + 0.5, az: 44, el: 13, d: 52, cel: [3.6, 18.4, 10], fov: 28 },
    { t: uwa + 0.5, az: 36, el: 8, d: 34, cel: [2.6, 16.6, 13], fov: 28 },
    { t: P4 + 0.6, az: 24, el: 5, d: 29, cel: [2.4, 16.4, 13.6], fov: 28 },
  ]
  const poza3: Poza = (d, t) => {
    const c = lot(t, k3)
    panel(d, mig(t))
    lcd(d, RO)
    d.otworz(k(t, otw - 0.04, otw + 0.58, IOQ) + 0.012 * drga(t, otw + 0.58, 5, 7))
    d.etykiety({ posuw: 10.6, wystaje: 2.2, druk: 'puste', ugiecie: 0.75 })
    const o = k(t, pod3 + 0.3, pod3 + 0.72, IO)
    d.dzwignia.rotation.x = 1.35 * k(t, pod3, pod3 + 0.36, IO)
    d.glowica.rotation.x = -NAW_KAT * o + 0.02 * drga(t, pod3 + 0.72, 7, 8)
    const z = k(t, ZDJ, ZDJ + 0.8, IN)
    if (z < 1) zerwana(d, { kat: NAW_KAT * o, dx: 54 * z, luz: o })
    return { kadr: c, ust: jasno(cien(c)) }
  }
  F.pek({ a: P4 - 0.78, p: P4, x: -0.34, y: -0.52, kat: 0.05, w: 0.22, szy: 0.5, zo: 3.1, szarp: 2 }, poza3)
  B.ujecie({ od: P3, doo: P4, poza: F.z(poza3) })
  B.podpis('zerwana taśma', [KAL_X + KAL_SZER - 0.6, 17.6, 18.8], wyj - 0.24, ZDJ + 0.06, 330, -240)
  B.napis('głowica może być gorąca', T(3, 'może') - 0.24, P4 - 0.1)
  B.dz('pokrywa', otw + 0.2, 0.7)
  B.dz('dzwignia', pod3 + 0.2, 0.9)
  B.dz('wysun', ZDJ + 0.4, 0.7)
  B.dz('klik', T(3, 'głowica'), 0.4)

  // ═════ 4. Głowica od spodu: strzępki taśmy, patyczek z alkoholem, wysycha ═════
  const res = T(4, 'resztki')
  const CA = T(4, 'przetrzyj') + 0.28
  const CB = T(4, 'poczekaj') - 0.1
  const SCH: [number, number] = [T(4, 'poczekaj') + 0.05, T(4, 'wyschnie') + 0.36]
  const k4: Kl[] = [
    { t: P4, az: 26, el: -20, d: 30, cel: [2.6, 16.8, 15.8], fov: 28 },
    { t: res + 0.2, az: 8, el: -25, d: 20.5, cel: [2.5, 16.4, 16], fov: 28 },
    { t: CA + 0.2, az: 4, el: -25, d: 21, cel: [2.5, 16.2, 16], fov: 28 },
    { t: CB, az: -9, el: -23, d: 22, cel: [2.7, 16.2, 16], fov: 28 },
    { t: P5 + 0.6, az: -15, el: -23, d: 21, cel: [2.7, 16.3, 16], fov: 28 },
  ]
  const poza4: Poza = (d, t) => {
    const c = lot(t, k4)
    samaGlowica(d)
    const x = czyscGlowice(d, t, CA, CB)
    const { strz, mokro } = spody(d)
    STRZ.forEach(([sx, su], i) => {
      // patyczek zabiera strzępek ze sobą i razem z nim odjeżdża w dół
      const wz = t > CA && x > sx - 0.25
      const px = wz ? Math.min(x + 0.25 - 0.04 * i, x + 0.3) : sx
      const dol = 3.2 * k(t, CB, CB + 0.34, IN)
      strz[i].visible = t < CB + 0.36
      const [a, b, e] = naSpodzie(px, wz ? 0.3 + 0.1 * i * 0.5 : su, 0.03 + (wz ? 0.1 + 0.05 * i : 0))
      strz[i].position.set(a, b - dol, e)
      strz[i].scale.setScalar(wz ? 0.72 : 1)
    })
    // za patyczkiem zostaje mokry ślad, który wysycha od lewej
    const [a, b] = [lerp(-3.4, 8.9, k(t, SCH[0], SCH[1], (v) => v)), Math.min(8.9, x)]
    mokro.visible = t > CA && b - a > 0.05
    mokro.scale.x = Math.max(0.01, b - a)
    mokro.position.set(...naSpodzie((a + b) / 2, 0, 0.045))
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false, klucz: [8, 18, 46], niebo: 1.2, otoczenie: 0.55 }) }
  }
  F.pek({ a: P5 - 0.86, p: P5, x: 0.4, y: -0.56, kat: -0.05, w: 0.27, szy: 0.48, zo: 4.4, szarp: 2, zPrawej: true }, poza4)
  B.ujecie({ od: P4, doo: P5, poza: F.z(poza4) })
  B.podpis('resztki taśmy', naSpodzie(0.9, -0.1, 0.1), res - 0.06, CA - 0.24, -300, -250)
  B.napis('alkohol izopropylowy', T(4, 'alkoholem') - 0.06, CB + 0.02)
  B.napis('aż wyschnie', T(4, 'aż') - 0.04, P5 - 0.1)
  B.dz('nasun', CA + 0.2, 0.4)
  B.dz('wysun', CA + 1, 0.4)
  B.dz('syk', SCH[0] + 0.1, 0.4)

  // ═════ 5. Nowe nawleczenie: rolka, gilza, pod głowicą, kilka obrotów, dźwignia ═════
  const zal = T(5, 'załóż')
  const pce = T(5, 'przeciągnij')
  const pod5 = T(5, 'pod')
  const naw = T(5, 'nawiń')
  const kil = T(5, 'kilka')
  const opu = P6 - 0.98
  const zab = opu + 0.36
  const nawlecz = nawlekanie({ rol: zal - 0.1, gil: zal + 0.2, sci: zal + 0.86, pce: pce + 0.02, pod: pod5 + 0.08, gora: naw - 0.2, naw: naw + 0.2, obr: kil - 0.1, nap: opu - 0.04, opu, zab }, H.w)
  const k5: Kl[] = [
    { t: P5, az: 46, el: 14, d: 62, cel: [3.4, 18.6, 8], fov: 28 },
    { t: zal + 0.5, az: 36, el: 15, d: 50, cel: [3.6, 19.2, 9.8], fov: 28 },
    { t: pce + 0.1, az: 38, el: 12, d: 40, cel: [2.6, 18.2, 9.4], fov: 28 },
    { t: pod5 + 0.2, az: 58, el: 7, d: 34, cel: [2.6, 15.6, 11.4], fov: 28 },
    { t: naw - 0.1, az: 40, el: 9, d: 33, cel: [2.2, 17, 14], fov: 28 },
    { t: naw + 0.56, az: 26, el: 13, d: 30, cel: [2.2, 19.4, 13.6], fov: 28 },
    { t: kil + 0.5, az: 32, el: 12, d: 30, cel: [2.4, 19, 13.8], fov: 28 },
    { t: zab, az: 50, el: 10, d: 44, cel: [3, 16.6, 12.4], fov: 28 },
    { t: P6 + 0.6, az: 44, el: 11, d: 46, cel: [2.8, 17, 12], fov: 28 },
  ]
  const poza5: Poza = (d, t) => {
    const c = lot(t, k5)
    panel(d, mig(t))
    lcd(d, RO)
    d.otworz(1)
    d.etykiety({ posuw: 10.6, wystaje: 2.2, druk: 'puste', ugiecie: 0.75 })
    nawijanie(d, () => nawlecz(d, t))
    return { kadr: c, ust: jasno({ ...cien(c), klucz: lerp3(PR, [56, 40, 20], k(t, pce, pce + 0.6, IO) * (1 - k(t, naw, kil, IO))) }) }
  }
  F.pek({ a: P6 - 0.92, p: P6, x: -0.3, y: -0.5, kat: 0.05, w: 0.32, szy: 0.46, zo: 5.2, szarp: 3 }, poza5)
  B.ujecie({ od: P5, doo: P6, poza: F.z(poza5) })
  B.napis('pod głowicą', pod5 - 0.14, naw - 0.16)
  B.napis('na gilzę', naw - 0.04, kil - 0.12)
  B.napis('kilka obrotów', kil - 0.04, P6 - 0.12)
  B.dz('nasun', zal + 0.14, 0.6)
  B.dz('nasun', zal + 0.44, 0.6)
  B.dz('uderzenie', zal + 0.96, 0.6)
  B.dz('marszcz', pce + 0.2, 0.5)
  B.dz('wysun', pod5 + 0.2, 0.5)
  B.dz('wysun', naw + 0.1, 0.4)
  B.dz('pokretlo', kil, 0.6)
  B.dz('dzwignia', zab, 1)

  // ═════ 6. Zaczernienie w dół: z lewej prawdziwe okno sterownika (ZT220) albo menu (ZT230), z prawej druk; dzieli je taśma, która z każdym krokiem cienieje mniej ═════
  const naj = T(6, 'najniższe')
  const ust6 = T(6, 'ustaw')
  const DK = Z230 ? [0, 1, 2, 3].map((i) => T(6, 'zaczernienie') + 0.06 + i * 0.36) : [0, 1, 2, 3].map((i) => T(6, 'zaczernienie') + 0.06 + i * 0.38)
  const EB = ust6 + 0.02
  const PALE = naj + 0.3
  const DOBR = T(6, 'druk') + 0.1
  const PODZ = 1190
  const X = (t: number) => PODZ - (PODZ + 160) * k(t, EB, EB + 0.56, IOQ)
  const KOL = PODZ / 2 / 1920
  const ET = { az: 8, el: 17, d: 50, cel: [2.9, 9.6, 20.4] as V3, fov: 28 }
  const k6: Kl[] = [
    { t: P6, ...ET, az: 16, el: 14, d: 56 },
    { t: DK[0], ...ET },
    { t: EB, ...ET, az: 4, d: 48 },
    { t: EB + 0.62, ...ET, az: 2, el: 21, d: 35, cel: [1.9, 9.4, 21.4] },
    { t: P7 + 0.6, ...ET, az: -6, el: 22, d: 31, cel: [1.9, 9.4, 21.4] },
  ]
  const K6 = (t: number) => wBok(lot(t, k6), KOL * (Math.max(0, X(t)) / PODZ))
  const VM = 13
  const p6 = (t: number) => 20 * SKOK + VM * (t - P6)
  const Q = (t: number) => p6(t) + 1.75
  const MOCE: [number, number][] = [[-1e5, 1], [Q(DK[0]), 0.96], [Q(DK[1]), 0.92], [Q(DK[2]), 0.88], [Q(DK[3]), 0.84], [Q(PALE), 0.4], [Q(DOBR), 0.84]]
  const lcd6 = (t: number): StanLcd => {
    let s: StanLcd = RDY
    for (const z of KROKI) if (t >= z.t + 0.08) s = z.lcd
    return s
  }
  const KROKI: { t: number; kl: number; lcd: StanLcd }[] = Z230
    ? [
        { t: T(6, 'przycisk') + 0.02, kl: KL.lewy, lcd: { menu: 0 } },
        { t: T(6, 'ustawienia') + 0.06, kl: KL.ok, lcd: poz('DARKNESS', '20.0') },
        ...DK.map((t, i) => ({ t, kl: KL.wDol as number, lcd: poz('DARKNESS', `${19 - i}.0`) })),
        { t: PALE - 0.05, kl: KL.wDol, lcd: poz('DARKNESS', '15.0') },
        { t: DOBR - 0.05, kl: KL.wGore, lcd: poz('DARKNESS', '16.0') },
      ]
    : []
  const poza6: Poza = (d, t) => {
    const c = K6(t)
    panel(d, GOTOWA)
    lcd(d, lcd6(t))
    d.etykiety({ posuw: p6(t), wystaje: 2.5 * SKOK, druk: 'druk', ugiecie: 0.8 })
    d.wydruk.gestosc(...MOCE.map(([od, m]) => ({ od, l: m, p: m })))
    return { kadr: c, ust: jasno(cien(c)) }
  }
  F.S.push({
    od: P6,
    doo: EB + 0.62,
    f: (t) => {
      // każdy krok w dół: przewężenie się cofa, taśma przestaje drżeć
      const u = DK.reduce((s, a) => s + (k(t, a, a + 0.14, OUT) + 0.35 * drga(t, a, 6, 9)) / DK.length, 0)
      return { x: (X(t) - 960) / 540, y: 0, kat: Math.PI / 2, w: 0.105, sig: 0.62, szy: lerp(0.72, 0.03, u), nap: lerp(1, 0.18, u), fal: 0.05, faz: t * 4, pos: 0.9 * (t - P6), nad: 0.6, drg: 0.007 * (1 - u) * Math.sin(t * 110) }
    },
  })
  F.pek({ a: P7 - 1.24, p: P7, x: 0.28, y: -0.46, kat: -0.04, w: 0.38, szy: 0.42, zo: 6.3, szarp: 4, zPrawej: true }, poza6)
  B.ujecie({ od: P6, doo: P7, poza: F.z(poza6) })
  const lewa = (t: number) => (X(t) > 1 ? `M0 0H${X(t).toFixed(1)}V1080H0Z` : 'M0 0Z')
  const srL = (t: number) => (X(t) - PODZ / 2 - 960) / 1920
  if (Z230) {
    const kP: Kl[] = [
      { t: P6, az: -9, el: 5, d: DP * 0.96, cel: [-8.05, 20.7, 21.3], fov: 28 },
      { t: DK[0], az: -2, el: 5, d: DP * 0.84, cel: [-8.05, 20.8, 21.3], fov: 28 },
      { t: EB + 0.6, az: 5, el: 5, d: DP * 0.82, cel: [-8.05, 20.8, 21.3], fov: 28 },
    ]
    const pozaP: Poza = (d, t) => {
      panel(d, GOTOWA)
      d.lcd(lcd6(t))
      for (const kl of new Set(KROKI.map((z) => z.kl))) d.wcisnij(kl, Math.max(...KROKI.filter((z) => z.kl === kl).map((z) => wcis(t, z.t))))
      const c = wBok(lot(t, kP, { dryf: 0.4 }), srL(t))
      return { kadr: c, ust: jasno(cien(c)) }
    }
    B.ujecie({ od: P6, doo: EB + 0.6, poza: F.z(pozaP), sc: lewa })
    for (const z of KROKI.filter((q) => q.t < EB)) {
      B.R.push({ i: z.kl, od: z.t - 0.08, doo: z.t + 0.1, poza: pozaP })
      B.dz('dotyk', z.t, 0.9)
      B.dz('klik', z.t + 0.02, 0.6)
    }
  } else {
    const M = monitorOkien([-46, 0, -4], 0)
    const kM: Kl[] = [M.kam(P6, 600, 62, { az: 6 }), M.kam(DK[0] - 0.3, 668, 47, { az: 2 }), M.kam(EB + 0.6, 664, 45, { az: -2 })]
    const pozaM: Poza = (d, t) => {
      const n = DK.filter((a) => t >= a).length
      const W = [warstwa('druk-zt220', DRUK)]
      if (n < 4) W.push(warstwa(n ? `druk-z${19 - n}` : 'druk-z19b', DRUK))
      d.op.pokazMonitor([-46, 0, -4], 0, { warstwy: W })
      const c = wBok(lot(t, kM, { dryf: 0.4 }), srL(t))
      return { kadr: c, ust: jasno({ ...cien(c), cienCel: [-46, 20, 0] }) }
    }
    B.ujecie({ od: P6, doo: EB + 0.6, poza: F.z(pozaM), sc: lewa })
    const PZ = M.srodek(DRUK, DRUK.zacz)
    B.N.push({ od: DK[0] - 0.3, doo: EB + 0.1, poza: pozaM, el: (t, c) => <Obwod t={t} od={DK[0] - 0.3} doo={EB + 0.1} kadr={c} P={M.rogi(DRUK, DRUK.zacz)} kol={ZOLTE} ods={8} /> })
    B.N.push({ od: P6 + 0.6, doo: EB + 0.1, poza: pozaM, el: (t, c) => <Kursor t={t} od={P6 + 0.6} doo={EB + 0.1} kadr={c} p={lerp3([PZ[0] + 8, PZ[1] - 6, PZ[2]], [PZ[0] + 3.7, PZ[1] - 0.1, PZ[2]], k(t, P6 + 0.8, DK[0] - 0.16, IO))} klik={DK} /> })
    for (const a of DK) B.dz('klik', a, 0.9)
  }
  const KN = { x: PODZ + (1920 - PODZ) / 2, y: 74, rozm: 54 }
  B.napis('niższe zaczernienie', DK[0] - 0.16, EB - 0.04, KN)
  B.napis('druk za blady', PALE + 0.1, DOBR - 0.02)
  B.napis('najniższe z wyraźnym drukiem', DOBR + 0.1, P7 - 0.12)
  B.dz('druk', P6 + 0.1, 0.3, { dl: P7 - P6 - 0.2 })
  for (const a of DK) B.dz('napiecie', a + 0.02, 0.35)
  B.dz('wysun', EB + 0.2, 0.5)
  B.dz('klik', PALE, 0.5)
  B.dz('klik', DOBR, 0.9)

  // ═════ 7–8. Rolka: farba na zewnątrz; próba rogiem etykiety ═════
  const spr = T(7, 'sprawdź')
  const far = T(7, 'farba')
  const zew = T(7, 'zewnątrz')
  const prk = T(8, 'przyklej')
  const rog = T(8, 'róg')
  const ode = T(8, 'oderwij')
  const zos = T(8, 'została')
  const dob = T(8, 'dobra')
  const [MA, MB] = [s9 - 0.18, s9 + 0.36] // taśma ciągnie następną scenę
  const k7: Kl[] = [
    { t: P7, az: 40, el: 17, d: 37, cel: [0.8, YR - 0.2, 2.6], fov: 28 },
    { t: far, az: 28, el: 21, d: 29, cel: [0.6, YR + 0.2, 3.6], fov: 28 },
    { t: zew + 0.3, az: 17, el: 15, d: 25, cel: [0.4, YR + 0.5, 1.6], fov: 28 },
    { t: rog, az: 10, el: 12, d: 29, cel: [3.6, YR + 1, 1], fov: 28 },
    { t: ode + 0.3, az: 2, el: 10, d: 31, cel: [4.8, YR + 1, 1.4], fov: 28 },
    { t: zos + 0.4, az: -5, el: 7, d: 34, cel: [6.6, YR + 0.7, 2], fov: 28 },
    { t: MB, az: -9, el: 6, d: 33, cel: [6.8, YR + 0.7, 2], fov: 28 },
  ]
  const KQ: V3 = [3.4, 0, 0] // miejsce styku na rolce: x; kąt niżej
  const KA = 0.42 // nachylenie styku: punkt na walcu, z przodu nieco ku górze
  /** ustawienie etykiety: w płaszczyźnie stycznej do rolki, rogiem na walcu */
  const styk = (): { p: THREE.Vector3; q: THREE.Quaternion } => {
    const n = new THREE.Vector3(0, Math.sin(KA), Math.cos(KA))
    const g = new THREE.Vector3(0, Math.cos(KA), -Math.sin(KA))
    const x = new THREE.Vector3(1, 0, 0)
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, g, n))
    const r = new THREE.Vector3(KQ[0], YR, 0).addScaledVector(n, RR + 0.07) // tu leży środek przyklejonego rogu
    return { p: r.addScaledVector(x, ES / 2 - 0.9).addScaledVector(g, EW / 2 - 0.8), q }
  }
  const POKAZ = { p: new THREE.Vector3(11.9, YR + 1.9, 4.4), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(0.02, Math.PI - 0.16, 0.05)) }
  const poza7: Poza = (d, t) => {
    const c = lot(t, k7)
    tylkoPustka(d)
    const q = proba(d)
    q.g.visible = true
    q.g.position.set(0, YR, 0)
    // koniec taśmy odwija się, wywija spodem do góry, potem nawija się z powrotem
    const wys = k(t, P7 + 0.1, spr + 0.5, IOQ) * (1 - k(t, zew - 0.1, zew + 0.62, IOQ))
    koniecTasmy(q, 12.4 * wys, k(t, spr, far - 0.1, IO))
    const st = styk()
    const we = k(t, prk + 0.02, rog - 0.02, Easing.bezier(0.2, 0, 0.2, 1))
    const zg = k(t, ode, ode + 0.4, IN)
    const od = k(t, ode + 0.4, zos + 0.34, Easing.bezier(0.2, 0.4, 0.2, 1))
    q.et.visible = t > prk
    q.slad.visible = t > rog
    q.slad.rotation.x = -KA
    q.slad.position.set(KQ[0], 0, 0)
    const p = st.p.clone().add(new THREE.Vector3(26 * (1 - we), 3 * (1 - we), 5 * (1 - we) + 0.35 * (1 - k(t, rog, rog + 0.14, IN))))
    q.et.position.copy(p.lerp(POKAZ.p, od))
    q.et.quaternion.copy(st.q).slerp(POKAZ.q, od)
    zegnij(q, 0.05 * zg * (1 - k(t, ode + 0.4, ode + 0.5)) + 0.012 * drga(t, ode + 0.42, 5, 6), 1 - k(t, ode + 0.38, ode + 0.5))
    return { kadr: c, ust: jasno({ podloga: false, klucz: [-14, 34, 40], cienCel: [2, YR, 2], cienR: 20 }) }
  }
  const pchnij = (t: number) => k(t, MA, MB, Easing.bezier(0.45, 0, 0.2, 1))
  B.ujecie({ od: P7, doo: MB, poza: F.z(poza7, (t) => -pchnij(t) * 2 * W2), styl: (t) => (t >= MA ? { transform: `translateX(${(-1920 * pchnij(t)).toFixed(1)}px)` } : null) })
  B.podpis('farba', [-3.6, YR + RR * 0.94, RR * 0.34], far - 0.06, zew - 0.3, -330, -90)
  B.podpis('folia', (t) => { const [z, y] = torKonca(k(t, spr, far - 0.1, IO))(10.6); return [2.6, YR + y, z] }, far + 0.34, zew - 0.3, 330, 250)
  B.napis('farba na zewnątrz rolki', zew - 0.06, prk - 0.06)
  B.podpis('róg etykiety', [KQ[0] + 0.4, YR + RR * Math.sin(KA) + 0.2, RR * Math.cos(KA) + 0.1], rog + 0.02, ode + 0.1, -330, 270)
  B.podpis('farba na rogu', [15.9, YR + 0.2, 5.3], zos + 0.42, dob - 0.16, -200, 300)
  B.napis('taśma dobra', dob - 0.08, MA - 0.06)
  B.dz('wysun', spr, 0.5)
  B.dz('marszcz', far - 0.3, 0.4)
  B.dz('klik', far, 0.5)
  B.dz('wysun', zew + 0.2, 0.5)
  B.dz('wysun', prk + 0.2, 0.5)
  B.dz('nasun', rog + 0.1, 0.6)
  B.dz('oderwij', ode + 0.4, 0.9)
  B.dz('klik', dob, 0.7)

  // ═════ 9. Taśma nie pęka: ciągnie kadr za sobą i biegnie równo za drukarką; zieleń z diody STATUS; GOTOWE ═════
  const MOC = s9 + 0.5
  const got = T(9, 'gotowe')
  const YT = -0.3
  /** równa taśma: wpada w kadr rolki, potem leży za drukarką */
  const rowna = (t: number): Tas => {
    const n = k(t, MA - 0.5, MA - 0.1)
    return { x: 0.1, y: YT, kat: 0, w: 0.25, sig: 0.8, szy: 0.05 * drga(t, MA, 3, 4), nap: 0.22 * n, fal: 0.7 * (1 - n), faz: t * 5, pos: 2 * W2 * pchnij(t) + bieg(t, MB - 0.12, 99, 0.62), nad: 1, doo: lerp(-2.6, 2.9, k(t, MA - 0.62, MA - 0.3, Easing.bezier(0.3, 0, 0.5, 1))) }
  }
  F.S.push({ od: MA - 0.62, doo: MB, f: rowna })
  const k9: Kl[] = [
    { t: MA, az: -20, el: 6, d: 110, cel: [0, 21.6, 0], fov: 28 },
    { t: MOC + 0.5, az: -15, el: 6, d: 107, cel: [0, 21.8, 0], fov: 28 },
    { t: got, az: 2, el: 6, d: 105, cel: [0, 21.8, 0], fov: 28 },
    { t: P8 + 0.6, az: 12, el: 6, d: 103, cel: [0, 21.8, 0], fov: 28 },
  ]
  const w9 = haslo({ tx: 'GOTOWE', ref: lot(got + 0.4, k9, { dryf: 0 }), gora: GORA200, szer: 0.72 })
  const poza9 = (kol: boolean, tx?: (t: number) => number): Poza => (d, t) => {
    const c = lot(t, k9)
    const u = kol ? zalane(ZIEL, cien(c)) : jasno(cien(c))
    panel(d, GOTOWA)
    lcd(d, RDY)
    const p = bieg(t, MB - 0.1, P8, 11)
    d.etykiety({ posuw: 5 + p, wystaje: 0.6 + Math.min(p, 13.2), druk: 'druk', ugiecie: 0.8 })
    if (kol) naprez(d, w9, 'GOTOWE', c, t, got - 0.16, P8 + 9, '#FFFFFF')
    // tuż przed pęknięciem taśma za drukarką zaczyna cienieć
    if (t < P8 + 0.0001) {
      const z = k(t, s10 + 0.1, P8, IN)
      const r = rowna(t)
      rysuj(d, { ...r, tyl: u.tlo, zo: 7.7, szy: (r.szy ?? 0) + 0.5 * z, sig: 0.55, nap: Math.max(r.nap ?? 0, z) }, { tx: tx?.(t) })
    }
    return { kadr: c, ust: u }
  }
  B.ujecie({ od: MA, doo: MOC + 0.5, poza: poza9(false, (t) => (1 - pchnij(t)) * 2 * W2), styl: (t) => (t < MB ? { transform: `translateX(${(1920 * (1 - pchnij(t))).toFixed(1)}px)` } : null) })
  B.ujecie({ od: MOC, doo: P8, krag: { p: LED(0), dl: 0.46 }, poza: poza9(true) })
  F.pek({ a: P8, p: P8, x: 0.1, y: YT, kat: 0, w: 0.25, szy: 0.5, zo: 7.7, szarp: 1, tlo: true, stan: () => ({ ...rowna(P8), szy: 0.6, nap: 1, tyl: ZIEL }) }, poza9(true))
  B.napis('taśma cała', T(9, 'cała') - 0.1, T(9, 'druk') - 0.1)
  B.podpis('czysty druk', (t) => { void t; return [2, 7.4, 22.4] }, T(9, 'czysty') - 0.2, got - 0.2, 440, -30)
  B.dz('marszcz', MA - 0.5, 0.5)
  B.dz('napiecie', MA - 0.1, 0.6)
  B.dz('szum', MA + 0.2, 0.5)
  B.dz('lampka', MOC, 1)
  B.dz('uderzenie', MOC + 0.24, 1)
  B.dz('uderzenie', got + 0.02, 0.9)
  B.dz('druk', MB, 0.4, { dl: P8 - MB })
  B.dz('napiecie', P8 - 0.4, 0.8)

  // ═════ 10. Dalej się zrywa: linia druku głowicy do sprawdzenia; koniec ═════
  const mo10 = T(10, 'może')
  const zgl = T(10, 'zgłoś')
  const kC: Kl[] = [
    { t: P8, az: -22, el: -20, d: 32, cel: [2.6, 16.9, 15.8], fov: 28 },
    { t: mo10 + 0.3, az: 4, el: -25, d: 21, cel: [2.6, 16.4, 16], fov: 28 },
    { t: zgl + 0.4, az: 12, el: -24, d: 19.5, cel: [2.6, 16.4, 16], fov: 28 },
  ]
  const poza10: Poza = (d, t) => {
    const c = lot(t, kC)
    samaGlowica(d)
    d.zuzycie(1)
    return { kadr: c, ust: jasno({ ...cien(c), podloga: false, klucz: [8, 18, 46], niebo: 1.2, otoczenie: 0.55 }) }
  }
  B.ujecie({ od: P8, poza: poza10 })
  B.podpis('głowica do sprawdzenia', naSpodzie(4.4, 0, 0.05), mo10 - 0.1, zgl - 0.14, 250, -270)
  B.dz('klik', mo10, 0.5)
  const q = { zgl, ad: T(10, 'serwis'), li: T(10, 'link') }
  scenaKoncowa(B, { ...q, p: naSpodzie(2.6, 0, 0) })
  void s7
  void s8
  F.koniec()
  return q
}

export const Zt220ZrywaTasme = utworzFilm('ZT220', film, ['druk-zt220', 'druk-z19b', 'druk-z18', 'druk-z17', 'druk-z16'])
export const Zt230ZrywaTasme = utworzFilm('ZT230', film)
