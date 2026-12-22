import React from 'react'
import { AbsoluteFill, useCurrentFrame } from 'remotion'
import * as THREE from 'three'
import type { Kadr, V3 } from '../hc100/silnik'
import { k } from '../hc100/wspolne'
import { ciemno } from '../zt231/Film'
import { plotno, tekstura } from '../zt231/model'
import { ALERTY, type StanEkranu } from './ekrany'
import { EKR, EKR_Z, ET_X, GILZA, GL_OS, SKOK, SZER_W, WAL, ZLACZA, naPanelu, torKalki, type Drukarka, type Wersja, type Wstega } from './model'
import { posuwDla, szerEt, ustawCzujnik } from './MediaOut'
import { Plotno, useZasoby, type Poza } from './Zasoby'
import { M, otwarta, panel, samaGlowica, wBok } from './Zestaw'

// Podkłady do miniatur YouTube serii ZT610 i ZT620: sam element omawiany w filmie, z bliska, bez napisów (klatka = kadr).
// Element stoi po prawej, lewa strona zostaje ciemna i pusta na napis. Wzór: zt510/Miniatury.tsx. ZT620 jest szersza: kadry liczone od W.

const orb = (cel: V3, d: number, az: number, el: number, fov = 28): Kadr => {
  const a = (az * Math.PI) / 180
  const e = (el * Math.PI) / 180
  return { poz: [cel[0] + d * Math.sin(a) * Math.cos(e), cel[1] + d * Math.sin(e), cel[2] + d * Math.cos(a) * Math.cos(e)], cel, fov, dy: 0 }
}
const TLO = '#0B0D10'
const swiatlo = (cel: V3, r: number, klucz: V3 = [12, 58, 40], sila = 1.8) => ciemno({ tlo: TLO, cienR: r, cienCel: cel, klucz, kluczSila: sila, niebo: 0.9, otoczenie: 0.7 })

/** sam mechanizm: bez obudowy, ścianki, rolki etykiet i taśmy barwiącej */
const bezObudowy = (d: Drukarka) => {
  d.obudowa(false)
  for (const x of [d.kalka, d.wieszak, d.rolka, d.trzpienie]) x.visible = false
}
const zeSciana = (d: Drukarka) => {
  bezObudowy(d)
  d.czesci.sciana.visible = true
}

// ── nadruki: etykieta blada i etykieta z pasem oraz belką, na której białą linię widać od razu
const TX = new Map<string, THREE.Texture>()
const etykieta = (d: Drukarka, rodz: 'blada' | 'linie') => {
  const kl = `${rodz}|${d.SZ}`
  const jest = TX.get(kl)
  if (jest) return jest
  const SK = 150
  const [W, HH] = [Math.round(d.SZ * SK), SKOK * SK]
  const kn = plotno(W, HH)
  const c = kn.getContext('2d')!
  c.fillStyle = '#E7D9B4'
  c.fillRect(0, 0, W, HH)
  const m = 0.2 * SK
  c.save()
  c.shadowColor = 'rgba(70,50,10,.45)'
  c.shadowBlur = 5
  c.fillStyle = '#FBFBF8'
  c.beginPath()
  c.roundRect(m, 0.15 * SK, W - 2 * m, HH - 0.3 * SK, 0.16 * SK)
  c.fill()
  c.restore()
  // druk osobno, żeby blady wydruk mógł mieć nierówną gęstość tylko na farbie
  const dr = plotno(W, HH)
  const f = dr.getContext('2d')!
  f.fillStyle = '#15171A'
  const L = m + 0.35 * SK
  const R = W - L
  const KR: number[] = []
  let x = 11
  const N = d.SZ > 12 ? 151 : 101
  for (let i = 0; i < N; i++) KR.push(1 + ((x = (x * 31 + 17) % 101) % 4))
  const j = (R - L) / KR.reduce((a, b) => a + b, 0)
  const kreski = (y: number, h: number) => {
    let u = L
    KR.forEach((g, i) => {
      if (i % 2 === 0) f.fillRect(u, y, g * j, h)
      u += g * j
    })
  }
  if (rodz === 'linie') {
    f.fillRect(L, 0.45 * SK, R - L, 1.45 * SK)
    f.fillStyle = '#FBFBF8'
    f.font = `800 ${0.78 * SK}px InterHC, Inter, Arial, sans-serif`
    f.fillText('PALETA 0417', L + 0.28 * SK, 1.455 * SK)
    f.textAlign = 'right'
    f.fillText('A12', R - 0.28 * SK, 1.455 * SK)
    f.fillStyle = '#15171A'
    kreski(2.2 * SK, 1.85 * SK)
    f.fillRect(L, 4.35 * SK, R - L, 0.5 * SK)
  } else {
    kreski(0.55 * SK, 2.95 * SK)
    f.font = `600 ${0.72 * SK}px InterHC, Inter, Arial, sans-serif`
    f.textAlign = 'center'
    f.fillText('5 901234 123457', W / 2, 4.55 * SK)
    // nierówny, słaby druk: drobne przerwy i chmury bez farby
    let z = 7
    const los = () => (z = (z * 16807) % 2147483647) / 2147483647
    f.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 5200; i++) {
      f.fillStyle = `rgba(0,0,0,${0.25 + 0.6 * los()})`
      f.fillRect(los() * W, los() * HH, 2 + 26 * los() ** 3, 2 + 4 * los())
    }
    f.globalCompositeOperation = 'source-over'
    c.globalAlpha = 0.5
  }
  c.drawImage(dr, 0, 0)
  c.globalAlpha = 1
  const t = tekstura(kn, true)
  TX.set(kl, t)
  return t
}
const nadruk = (t: Wstega, tx: THREE.Texture) => {
  ;(t as unknown as { matG: THREE.MeshStandardMaterial }).matG.map = tx
}

/** etykieta z poszarpanym kodem i linią skanera (nieczytelny kod) oraz pas, na którym co druga etykieta jest pusta */
const pasek2 = (d: Drukarka, rodz: 'poszarpany' | 'coDruga') => {
  const kl = `${rodz}|${d.SZ}`
  const jest = TX.get(kl)
  if (jest) return jest
  const SK = 150
  const ile = rodz === 'coDruga' ? 2 : 1
  const [W, H1] = [Math.round(d.SZ * SK), SKOK * SK]
  const kn = plotno(W, H1 * ile)
  const c = kn.getContext('2d')!
  c.fillStyle = '#E7D9B4'
  c.fillRect(0, 0, W, H1 * ile)
  const m = 0.2 * SK
  for (let i = 0; i < ile; i++) {
    c.save()
    c.shadowColor = 'rgba(70,50,10,.45)'
    c.shadowBlur = 5
    c.fillStyle = '#FBFBF8'
    c.beginPath()
    c.roundRect(m, i * H1 + 0.15 * SK, W - 2 * m, H1 - 0.3 * SK, 0.16 * SK)
    c.fill()
    c.restore()
  }
  const dr = plotno(W, H1)
  const f = dr.getContext('2d')!
  f.fillStyle = '#15171A'
  const L = m + 0.45 * SK
  const R = W - L
  const KR: number[] = []
  let x = 11
  const N = d.SZ > 12 ? 101 : 67
  for (let i = 0; i < N; i++) KR.push(1 + ((x = (x * 31 + 17) % 101) % 4))
  const j = (R - L) / KR.reduce((p, q) => p + q, 0)
  let u = L
  KR.forEach((g, i) => {
    if (i % 2 === 0) f.fillRect(u, (rodz === 'coDruga' ? 1.55 : 0.6) * SK, g * j, (rodz === 'coDruga' ? 2.2 : 3.0) * SK)
    u += g * j
  })
  f.textAlign = 'center'
  f.font = `600 ${(rodz === 'coDruga' ? 0.6 : 0.72) * SK}px InterHC, Inter, Arial, sans-serif`
  f.fillText('5 901234 123457', W / 2, (rodz === 'coDruga' ? 4.5 : 4.62) * SK)
  if (rodz === 'coDruga') {
    f.textAlign = 'left'
    f.font = `800 ${0.86 * SK}px InterHC, Inter, Arial, sans-serif`
    f.fillText('A12-04', L, 1.22 * SK)
  } else {
    // za jasny druk: kreski z dziurami i poszarpanym brzegiem
    let z = 7
    const los = () => (z = (z * 16807) % 2147483647) / 2147483647
    f.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < (d.SZ > 12 ? 2600 : 1700); i++) {
      const [w, h] = [3 + 15 * los() ** 2, 4 + 20 * los() ** 2]
      f.beginPath()
      f.ellipse(los() * W, 0.5 * SK + los() * 3.2 * SK, w, h, los() * 3, 0, 7)
      f.fill()
    }
    f.globalCompositeOperation = 'source-over'
  }
  c.drawImage(dr, 0, 0)
  const t = tekstura(kn, true)
  t.repeat.set(1, 1 / ile)
  TX.set(kl, t)
  return t
}

/** etykieta owinięta na wałku (dwa zwoje) z luźnym końcem; tor jak w Zaciecie.tsx */
const naWalku = (d: Drukarka) => {
  const [, WY, WZ] = d.WALEK
  const [R0, P4, KON] = [WAL.r + 0.015, 0.045 / (4 * Math.PI), -0.5]
  const w = 4 * Math.PI
  const L = R0 * w + P4 * w * w
  const r1 = R0 + 2 * P4 * w
  const [cz, cy] = [WZ + r1 * Math.sin(KON), WY + r1 * Math.cos(KON)]
  d.walek.rotation.x = KON
  d.tasma.g.visible = d.wydruk.g.visible = false
  d.tasmy[0].ustaw(
    0,
    L + 6.4,
    (s) => {
      if (s < L) {
        const a = (-R0 + Math.sqrt(R0 * R0 + 4 * P4 * Math.max(0, s))) / (2 * P4)
        const r = R0 + 2 * P4 * a
        return [WZ + r * Math.sin(KON - w + a), WY + r * Math.cos(KON - w + a)]
      }
      const u = s - L
      // luźny koniec: wychodzi do przodu nad listwą, łamie się w dwa zagięcia i zwisa
      const f = 0.42 * Math.sin(u * 2.1) * Math.min(1, u / 1.2) * Math.min(1, (6.8 - u) / 1.5)
      return [cz + u * Math.cos(KON) * 0.86, cy - u * Math.sin(KON) - 0.115 * u * u + f]
    },
    ET_X,
    2.2,
    'druk',
    SZER_W[d.wersja]
  )
}

/** żar paska grzejnego od spodu głowicy */
const PASEK = new WeakMap<Drukarka, { m: THREE.ShaderMaterial; g: THREE.Group }>()
const pasek = (d: Drukarka) => {
  let z = PASEK.get(d)
  if (!z) {
    const m = new THREE.ShaderMaterial({
      vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec2 vU;
        void main(){ float h = 1.3 - abs(vU.y - .5) * 1.5; float p = fwidth(h) + .004;
          vec3 c = vec3(.19, .026, .008);
          c = mix(c, vec3(.5, .05, .012), smoothstep(.38 - p, .38 + p, h));
          c = mix(c, vec3(.86, .2, .014), smoothstep(.62 - p, .62 + p, h));
          c = mix(c, vec3(1., .54, .04), smoothstep(.9 - p, .9 + p, h));
          gl_FragColor = vec4(c, smoothstep(.14 - p, .14 + p, h)); }`,
      transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
    })
    const g = new THREE.Group()
    g.position.set(0, -GL_OS[1], -GL_OS[0])
    for (const [z0, y0, z1, y1, v0, v1] of [[19.8, 28.74, 19.0, 28.65, 0, 0.5], [19.0, 28.65, 18.1, 28.7, 0.5, 1]]) {
      const b = new THREE.BufferGeometry()
      const [xa, xb, e] = [-2.5, 9.8 + d.W, 0.03]
      b.setAttribute('position', new THREE.Float32BufferAttribute([xa, y0 - e, z0, xb, y0 - e, z0, xa, y1 - e, z1, xb, y1 - e, z1], 3))
      b.setAttribute('uv', new THREE.Float32BufferAttribute([0, v0, 1, v0, 0, v1, 1, v1], 2))
      b.setIndex([0, 2, 1, 1, 2, 3])
      const s = new THREE.Mesh(b, m)
      s.renderOrder = 3
      g.add(s)
    }
    d.glowica.add(g)
    d.poZeruj.push(() => (g.visible = false))
    z = { m, g }
    PASEK.set(d, z)
  }
  z.g.visible = true
}
const PAMIEC: StanEkranu = { e: 'alert', tyt: 'Out of Memory', l: ['Graphic was not stored.'], kol: 'r' }

export const kadry = (w: Wersja): Record<string, Poza> => {
  const z = w === 'ZT620'
  const S = SZER_W[w]
  const XS = ET_X + S / 2
  const EK: V3 = naPanelu(EKR.x, EKR.y, EKR_Z)
  const n = w.toLowerCase()
  const ekran = (st: Parameters<typeof panel>[1], e: StanEkranu): Poza => (d) => {
    panel(d, st)
    d.pokaz(e)
    return { kadr: wBok(orb([EK[0] + 0.2, EK[1] + 1.0, EK[2]], 25, z ? 19 : 14, z ? 6 : 4, 26), 0.22), ust: swiatlo([-8, 26, 22], 12, [10, 52, 62]) }
  }
  return {
    // etykiety założone górą zatrzymują światło czujnika taśmy: czerwona plama pod etykietą, nad nią taśma barwiąca
    [`${n}-ribbon-out`]: (d) => {
      zeSciana(d)
      d.trzpienie.visible = d.kalka.visible = true
      d.barwiaca({})
      d.etykiety({ posuw: 0, wystaje: 3, druk: 'kod', ugiecie: 0.8 })
      return { kadr: wBok(orb(M(XS, 32.4, 12), z ? 52 : 42, 38, 16), 0.27), ust: swiatlo(M(XS, 31, 12), 18, [26, 60, 44]) }
    },
    [`${n}-media-out`]: (d) => {
      zeSciana(d)
      d.plyty(false)
      d.odslon(1)
      const X = ET_X + szerEt(d) * 0.5
      d.etykiety({ posuw: posuwDla(0.42), wystaje: 0.6, druk: 'puste', szer: szerEt(d) })
      const cel = ustawCzujnik(d, { x: X, roz: 4, zas: 1 })
      return { kadr: wBok(orb([cel[0] + 0.5, cel[1], cel[2] + 1.4], z ? 21 : 20, 4, 46), z ? 0.29 : 0.24), ust: swiatlo(cel, 12, [26, 60, 34]) }
    },
    [`${n}-head-open`]: (d) => {
      zeSciana(d)
      otwarta(d, 1)
      d.etykiety({ posuw: 0, wystaje: 1.4, druk: 'kod', ugiecie: 0.8 })
      return { kadr: wBok(orb(M(XS + 0.5, 32.0, 17), z ? 42 : 34, 32, 8), 0.22), ust: swiatlo(M(XS, 31, 16), 16, [20, 56, 44]) }
    },
    [`${n}-blady-wydruk`]: (d) => {
      bezObudowy(d)
      d.etykiety({ posuw: 22, wystaje: 13, druk: 'kod', ugiecie: 0.7 })
      nadruk(d.wydruk, etykieta(d, 'blada'))
      return { kadr: wBok(orb(M(XS, WAL.y - 2.4, 23), z ? 44 : 32, 14, 32), 0.23), ust: swiatlo(M(XS, 26, 21), 17, [10, 58, 46]) }
    },
    [`${n}-docisk`]: (d) => {
      zeSciana(d)
      d.etykiety({ posuw: 0, wystaje: 1.2, druk: 'kod', ugiecie: 0.8 })
      return { kadr: wBok(orb(M(z ? 7.4 : 4.2, 33.4, 17), z ? 40 : 28, 22, 12), 0.25), ust: swiatlo(M(XS, 32, 16), 15, [16, 58, 40]) }
    },
    [`${n}-marszczenie-tasmy`]: (d) => {
      zeSciana(d)
      d.trzpienie.visible = d.kalka.visible = true
      d.etykiety({ posuw: 22, wystaje: 13, druk: 'kod', ugiecie: 0.7 })
      d.wydruk.kreski(1, 4.6)
      const T0 = torKalki(3.6, GILZA + 0.12, 0)
      const okno = (s: number) => k(s, T0.druk + 0.3, T0.druk + 1.6) * (1 - k(s, T0.druk + 6, T0.druk + 8.6)) // przy górnej rolce taśma leży gładko
      d.barwiaca({ posuw: 8, zm: (s) => 1.15 * (1 - k(s, T0.druk + 5.5, T0.druk + 8.8)) * (1 - 0.94 * Math.exp(-(((s - T0.druk - 1.05) / 0.8) ** 2))), zwis: (_, s) => -0.28 * okno(s) })
      return { kadr: wBok(orb(M(XS, 31, 21), z ? 48 : 36, 14, 24), 0.21), ust: swiatlo(M(XS, 30, 19), 17, [12, 60, 46]) }
    },
    [`${n}-head-over-temp`]: (d) => {
      samaGlowica(d, -0.2)
      pasek(d)
      const cel = M(XS, 30.6, 19)
      return { kadr: wBok(orb(cel, z ? 34 : 26, 14, -24), z ? 0.29 : 0.27), ust: ciemno({ tlo: TLO, cienR: 12, cienCel: cel, klucz: [14, 16, 50], kluczSila: 1.2, niebo: 0.8, otoczenie: 0.6 }) }
    },
    [`${n}-head-under-temp`]: ekran(['y', null, null, null, null], ALERTY.underTemp),
    [`${n}-cutter-error`]: (d) => {
      bezObudowy(d)
      // etykieta stoi na ostrzu, które zatrzymało się w połowie drogi
      d.etykiety({ posuw: 0, wystaje: 5.2, druk: 'kod', ugiecie: 0.55 })
      d.gilotynaUstaw({ oslona: 1, sruba: 99, noz: 0.6 })
      return { kadr: wBok(orb(M(XS, 28.0, 22), z ? 26 : 18.5, 18, 26), 0.32), ust: swiatlo(M(XS, 27, 22), 13, [12, 56, 52]) }
    },
    [`${n}-biale-linie`]: (d) => {
      bezObudowy(d)
      d.etykiety({ posuw: 2 * SKOK, wystaje: 13, ugiecie: 0.7 })
      nadruk(d.wydruk, etykieta(d, 'linie'))
      d.wydruk.martwe([z ? 6.4 : 4], z ? 0.08 : 0.06)
      return { kadr: wBok(orb(M(XS, WAL.y - 2.7, 23), z ? 46 : 33, 14, 34), 0.23), ust: swiatlo(M(XS, 26, 21), 17, [10, 58, 46]) }
    },
    [`${n}-brak-sieci`]: (d) => {
      const [x, y, zz] = ZLACZA.lan
      d.lan(0.85, false, [[x - 3, y - 7, zz - 4], [x - 10, 1, zz - 6], [x - 40, 0.5, zz - 10]])
      const cel: V3 = [x - 0.6, y - 0.6, zz - 2.2]
      return { kadr: wBok(orb(cel, z ? 28 : 24, -150, 10, 26), 0.27), ust: swiatlo(cel, 14, [-26, 46, -54]) }
    },
    [`${n}-out-of-memory`]: ekran(['r', null, null, null, null], PAMIEC),
    [`${n}-nie-wlacza-sie`]: (d) => {
      const [x, y, zz] = ZLACZA.zasilanie
      d.wlacznik(0)
      d.zasilanie(1, [[x - 2.5, y - 3.6, zz - 9], [x - 9, 0.8, zz - 13], [x - 40, 0.5, zz - 16]])
      const cel: V3 = [x - 0.2, y + 2.0, zz - 2]
      return { kadr: wBok(orb(cel, z ? 28 : 25, -152, 12, 26), 0.27), ust: swiatlo(cel, 14, [-26, 46, -54]) }
    },
    // etykieta owinięta na wałku pod podniesioną głowicą
    [`${n}-nie-podaje-etykiet`]: (d) => {
      zeSciana(d)
      otwarta(d, 1)
      naWalku(d)
      return { kadr: wBok(orb(M(XS - (z ? 1.2 : 0), 28.9, 20.4), z ? 28 : 21, 24, 30), 0.26), ust: swiatlo(M(XS, 29, 18), 14, [10, 50, 60]) }
    },
    [`${n}-kody-sie-nie-skanuja`]: (d) => {
      bezObudowy(d)
      d.etykiety({ posuw: 22, wystaje: 13, druk: 'kod', ugiecie: 0.7 })
      nadruk(d.wydruk, pasek2(d, 'poszarpany'))
      return { kadr: wBok(orb(M(XS, WAL.y - 3.6, 24), z ? 40 : 28, 14, 34), 0.24), ust: swiatlo(M(XS, 26, 21), 17, [10, 58, 46]) }
    },
    [`${n}-drukuje-co-druga-etykiete`]: (d) => {
      bezObudowy(d)
      d.etykiety({ posuw: 2 * SKOK, wystaje: 15.5, druk: 'kod', ugiecie: 0.62 })
      nadruk(d.wydruk, pasek2(d, 'coDruga'))
      return { kadr: wBok(orb(M(XS, WAL.y - 3.8, 23.5), z ? 50 : 37, 16, 32), 0.23), ust: swiatlo(M(XS, 26, 21), 18, [10, 58, 46]) }
    },
    // głowica od spodu, chłodna: brązowy pasek grzejny i spód z bliska
    [`${n}-nie-rozpoznaje-glowicy`]: (d) => {
      samaGlowica(d, -0.42)
      // prowadnik taśmy pod głowicą zostaje poza kadrem
      const cel = M(XS, z ? 34.0 : 33.5, 18.4)
      return { kadr: wBok(orb(cel, z ? 29 : 25, 20, -26), z ? 0.29 : 0.27), ust: ciemno({ tlo: TLO, cienR: 12, cienCel: cel, klucz: [16, 10, 52], kluczSila: 1.6, niebo: 1.1, otoczenie: 0.9 }) }
    },
  }
}
export const MIN: Record<Wersja, Record<string, Poza>> = { ZT610: kadry('ZT610'), ZT620: kadry('ZT620') }

const min =
  (w: Wersja): React.FC<{ probki: number; skala: number }> =>
  ({ probki, skala }) => {
    const f = useCurrentFrame()
    const plan = useZasoby(w, true)
    const K = Object.values(MIN[w])
    return <AbsoluteFill style={{ background: TLO }}>{plan && <Plotno plan={plan} t={f} poza={K[f % K.length]} probki={probki} skala={skala} migawka={0} />}</AbsoluteFill>
  }
export const MiniaturyZT610 = min('ZT610')
export const MiniaturyZT620 = min('ZT620')
