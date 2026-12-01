import React, { useLayoutEffect, useMemo } from 'react'
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { ThreeCanvas } from '@remotion/three'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import {
  Karta,
  LIMONKA,
  PODLOGA_Y,
  Pyl,
  SZEREG,
  Tlo,
  VERT,
  lerp,
  odcinek,
  useZdjecia,
  type StanKarty,
  type Wektor,
  type Zdjecie,
} from './Tc201Film'

// Reklama Zebra TC201 z lektorem: 10 ujęć zsynchronizowanych ze scenami z docs/youtube/tc201-reklama/sceny.json.
// Fakty na planszach: karta katalogowa Zebry (TC201 spec sheet 06/2026) i takma.com.pl/produkt/zebra-tc201.

export type ReklamaDane = {
  koniec: number
  sceny: { od: number; do: number; tekst: string; tekstOd?: number; tekstDo?: number }[]
}

const PRZEJSCIE = 1.0 // s — ruch kamery i obrót między ujęciami
const WYPRZEDZENIE = 0.45 // przejście zaczyna się chwilę przed sceną

type Strona = 'przod' | 'tyl'
type Ujecie = {
  widok: Zdjecie
  strona: Strona
  x: number
  poz: Wektor // kamera na początku ujęcia
  cel: Wektor
  dryf: Wektor // przesunięcie kamery do końca ujęcia
  kret?: number
  efekt?: 'upadek' | 'fale' | 'skan' | 'szereg'
}

// Urządzenie po prawej → zdjęcia z widocznym lewym bokiem (przodA, tylA); po lewej → przodB, tylB, tylProsto.
const PRAWO = { x: 1.5, poz: [-0.55, 0.15, 8.7] as Wektor, cel: [-0.55, 0.05, 0] as Wektor }
const LEWO = { x: -1.5, poz: [0.55, 0.15, 8.7] as Wektor, cel: [0.55, 0.05, 0] as Wektor }

const UJECIA: Ujecie[] = [
  // 0 — pytanie i przedstawienie
  { widok: 'przodA', strona: 'przod', x: PRAWO.x, poz: [-0.2, 0.55, 11.4], cel: PRAWO.cel, dryf: [-0.35, -0.35, -2.4], kret: 0.04 },
  // 1 — wydajność
  { widok: 'przodB', strona: 'przod', ...LEWO, dryf: [0.15, 0.05, -0.5], kret: -0.03 },
  // 2 — ekran (zbliżenie)
  { widok: 'przodB', strona: 'przod', x: -1.5, poz: [-0.35, 0.3, 5.9], cel: [-0.35, 0.15, 0], dryf: [0.12, -0.12, -0.35], kret: -0.02 },
  // 3 — wytrzymałość: upadek
  { widok: 'przodB', strona: 'przod', x: -1.5, poz: [0.55, -0.25, 9.6], cel: [0.55, 0.3, 0], dryf: [0.05, 0.05, -0.4], efekt: 'upadek' },
  // 4 — skanery: góra obudowy od tyłu
  { widok: 'tylProsto', strona: 'tyl', x: -1.2, poz: [0.6, 1.15, 6.6], cel: [0.6, 0.95, 0], dryf: [-0.1, 0.05, -0.35], efekt: 'skan' },
  // 5 — łączność
  { widok: 'przodA', strona: 'przod', ...PRAWO, dryf: [-0.15, 0.05, -0.5], kret: 0.03, efekt: 'fale' },
  // 6 — bateria
  { widok: 'tylB', strona: 'tyl', ...LEWO, dryf: [0.15, 0.0, -0.45], kret: -0.03 },
  // 7 — bezpieczeństwo i dźwięk
  { widok: 'przodA', strona: 'przod', ...PRAWO, dryf: [-0.15, 0.05, -0.45], kret: 0.03 },
  // 8 — konfiguracje: szereg pięciu ujęć
  { widok: 'tylProsto', strona: 'tyl', x: 0, poz: [-1.0, 2.3, 15.2], cel: [0, 0.6, 0], dryf: [1.9, -0.2, -0.5], efekt: 'szereg' },
  // 9 — zamówienie
  { widok: 'przodB', strona: 'przod', ...LEWO, poz: [0.45, 0.25, 9.0], dryf: [0.15, -0.05, -0.6], kret: -0.04 },
]

// ───────────────────────── oś czasu ─────────────────────────

const poczatki = (dane: ReklamaDane) => dane.sceny.map((s, i) => (i === 0 ? 0 : s.od - WYPRZEDZENIE))

const stanKamery = (i: number, t: number, start: number[], koniec: number) => {
  const u = UJECIA[i]
  const a = start[i]
  const b = i + 1 < start.length ? start[i + 1] + PRZEJSCIE : koniec
  const k = odcinek(t, a, b, Easing.inOut(Easing.sin))
  return {
    poz: u.poz.map((v, j) => v + u.dryf[j] * k) as Wektor,
    cel: u.cel,
  }
}

// Kąty obrotu: zmiana strony = pół obrotu, inne zdjęcie tej samej strony = pełny obrót
const KATY = UJECIA.reduce<number[]>((acc, u, i) => {
  if (i === 0) return [0]
  const p = UJECIA[i - 1]
  const krok = p.strona !== u.strona ? Math.PI : p.widok !== u.widok ? 2 * Math.PI : 0
  return [...acc, acc[i - 1] + krok]
}, [])

const ostatniWidok = (i: number, strona: Strona, domyslny: Zdjecie): Zdjecie => {
  for (let j = i; j >= 0; j--) if (UJECIA[j].strona === strona) return UJECIA[j].widok
  return domyslny
}

const useOs = (dane: ReklamaDane, t: number) => {
  const start = poczatki(dane)
  let i = 0
  while (i < start.length - 1 && t >= start[i + 1]) i++
  const k = i === 0 ? 1 : odcinek(t, start[i], start[i] + PRZEJSCIE, Easing.inOut(Easing.cubic))
  return { start, i, k }
}

// ───────────────────────── efekty ─────────────────────────

const FRAG_PIERSCIENIE = /* glsl */ `
uniform float czas;
uniform float sila;
uniform vec3 kolor;
uniform float jednorazowo;
varying vec2 vUv;
void main() {
  vec2 p = (vUv - 0.5) * 2.0;
  float r = length(p);
  float m = 0.0;
  if (jednorazowo > 0.5) {
    float f = clamp(czas, 0.0, 1.0);
    m = exp(-pow((r - f * 0.95) / 0.035, 2.0)) * (1.0 - f) * step(0.001, czas);
  } else {
    for (int i = 0; i < 3; i++) {
      float f = fract(czas / 1.6 + float(i) / 3.0);
      m += exp(-pow((r - 0.12 - f * 0.85) / 0.012, 2.0)) * pow(1.0 - f, 1.5) * smoothstep(0.0, 0.08, f);
    }
  }
  gl_FragColor = vec4(kolor * m * sila, 1.0);
}
`

const nowyMatPierscieni = (jednorazowo: boolean, kolor: THREE.Color) =>
  new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG_PIERSCIENIE,
    uniforms: { czas: { value: 0 }, sila: { value: 0 }, kolor: { value: kolor }, jednorazowo: { value: jednorazowo ? 1 : 0 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })

// Fale sygnału za urządzeniem (łączność)
const Fale: React.FC<{ x: number; czas: number; sila: number }> = ({ x, czas, sila }) => {
  const mat = useMemo(() => nowyMatPierscieni(false, new THREE.Color('#cfe98a')), [])
  useLayoutEffect(() => {
    mat.uniforms.czas.value = czas
    mat.uniforms.sila.value = sila
  }, [czas, sila, mat])
  return (
    <mesh position={[x, 0.1, -0.7]} material={mat} renderOrder={0}>
      <planeGeometry args={[9, 9]} />
    </mesh>
  )
}

// Fala uderzeniowa na podłodze (upadek)
const Uderzenie: React.FC<{ x: number; czas: number; sila: number }> = ({ x, czas, sila }) => {
  const mat = useMemo(() => nowyMatPierscieni(true, LIMONKA.clone().lerp(new THREE.Color('#ffffff'), 0.3)), [])
  useLayoutEffect(() => {
    mat.uniforms.czas.value = czas
    mat.uniforms.sila.value = sila
  }, [czas, sila, mat])
  return (
    <mesh position={[x, PODLOGA_Y + 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mat} renderOrder={0}>
      <planeGeometry args={[7, 7]} />
    </mesh>
  )
}

const FRAG_WIAZKA = /* glsl */ `
uniform float sila;
uniform float czas;
varying vec2 vUv;
void main() {
  float x = (vUv.x - 0.5) * 2.0;
  float rdzen = exp(-x * x / 0.004) + 0.35 * exp(-x * x / 0.08);
  float wzdluz = smoothstep(0.0, 0.04, vUv.y) * pow(1.0 - vUv.y, 1.6);
  float puls = 0.8 + 0.2 * sin(czas * 11.0);
  vec3 kolor = mix(vec3(1.0, 0.82, 0.2), vec3(1.0, 0.95, 0.75), exp(-x * x / 0.002));
  gl_FragColor = vec4(kolor * rdzen * wzdluz * sila * puls, 1.0);
}
`
const FRAG_BLASK = /* glsl */ `
uniform float sila;
uniform float czas;
varying vec2 vUv;
void main() {
  vec2 p = (vUv - 0.5) * vec2(2.0, 3.2);
  float m = exp(-dot(p, p) * 2.4);
  float puls = 0.75 + 0.25 * sin(czas * 11.0);
  gl_FragColor = vec4(vec3(1.0, 0.8, 0.25) * m * sila * puls, 1.0);
}
`

// Celownik skanera: blask okna skanera i wiązka z górnej krawędzi urządzenia
const Skan: React.FC<{ x: number; czas: number; sila: number }> = ({ x, czas, sila }) => {
  const [wiazka, blask] = useMemo(
    () =>
      [FRAG_WIAZKA, FRAG_BLASK].map(
        (frag) =>
          new THREE.ShaderMaterial({
            vertexShader: VERT,
            fragmentShader: frag,
            uniforms: { sila: { value: 0 }, czas: { value: 0 } },
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          })
      ),
    []
  )
  useLayoutEffect(() => {
    for (const m of [wiazka, blask]) {
      m.uniforms.sila.value = sila
      m.uniforms.czas.value = czas
    }
  }, [sila, czas, wiazka, blask])
  const dlugosc = 0.2 + 5.5 * odcinek(czas, 0, 0.7, Easing.out(Easing.cubic))
  return (
    <group position={[x, 0, 0]}>
      <mesh position={[0, 1.62 + dlugosc / 2, 0.05]} material={wiazka} renderOrder={6}>
        <planeGeometry args={[0.5, dlugosc]} />
      </mesh>
      <mesh position={[0, 1.55, 0.2]} material={blask} renderOrder={6}>
        <planeGeometry args={[1.3, 0.6]} />
      </mesh>
    </group>
  )
}

const KameraRig: React.FC<{ poz: Wektor; cel: Wektor }> = ({ poz, cel }) => {
  const camera = useThree((s) => s.camera)
  useLayoutEffect(() => {
    camera.position.set(...poz)
    camera.lookAt(...cel)
    camera.updateMatrixWorld()
  })
  return null
}

// ───────────────────────── scena ─────────────────────────

const Scena: React.FC<{ t: number; dane: ReklamaDane }> = ({ t, dane }) => {
  const zdj = useZdjecia()
  const { start, i, k } = useOs(dane, t)
  const u = UJECIA[i]
  const p = UJECIA[Math.max(0, i - 1)]

  // kamera: płynne przejście z ujęcia poprzedniego (z jego dryfem) do bieżącego
  const teraz = stanKamery(i, t, start, dane.koniec)
  const wczesniej = stanKamery(Math.max(0, i - 1), t, start, dane.koniec)
  const poz = teraz.poz.map((v, j) => lerp(wczesniej.poz[j], v, k)) as Wektor
  const cel = teraz.cel.map((v, j) => lerp(wczesniej.cel[j], v, k)) as Wektor

  // obrót i zdjęcia na przodzie i tyle bryły
  const obrot = lerp(KATY[Math.max(0, i - 1)], KATY[i], k)
  const pelnyObrot = i > 0 && p.strona === u.strona && p.widok !== u.widok
  const przodTeraz = ostatniWidok(i, 'przod', 'przodA')
  const przodWczesniej = ostatniWidok(Math.max(0, i - 1), 'przod', 'przodA')
  const tylTeraz = ostatniWidok(i, 'tyl', 'tylProsto')
  const tylWczesniej = ostatniWidok(Math.max(0, i - 1), 'tyl', 'tylProsto')
  const zamiana = pelnyObrot ? k >= 0.5 : true // przy pół obrocie ukryta strona zmienia się od razu
  const przod = zdj[zamiana ? przodTeraz : przodWczesniej]
  const tyl = zdj[zamiana ? tylTeraz : tylWczesniej]

  // wejście na początku filmu
  const wejscie = odcinek(t, 0.15, 2.4, Easing.out(Easing.cubic))
  const swiatlo = odcinek(t, 0, 1.6, Easing.out(Easing.quad))

  // upadek (ujęcie 3): uniesienie, spadek z odbiciem, fala na podłodze
  const tU = t - start[3] - 0.55
  const uniesienie = odcinek(tU, 0, 0.55, Easing.out(Easing.cubic))
  const spadek = odcinek(tU, 0.55, 1.45, Easing.bounce)
  const yUpadek = i === 3 ? 2.3 * uniesienie * (1 - spadek) : 0
  const tUderzenia = tU - (0.55 + 0.9 * 0.3636)

  const x = lerp(p.x, u.x, i === 0 ? 1 : k)
  const kret = lerp(p.kret ?? 0, u.kret ?? 0, k) + Math.sin(t * 0.45) * 0.025
  const sekunda = t - start[i]

  // przelot światła na początku każdego ujęcia
  const przelot = lerp(-0.3, 1.9, odcinek(sekunda, 1.0, 2.6, Easing.inOut(Easing.quad)))

  const glowny: StanKarty = {
    przod,
    tyl,
    x,
    y: lerp(-0.55, 0, wejscie) + yUpadek + Math.sin(t * 1.1) * 0.025,
    z: 0,
    obrot,
    krecenie: kret,
    krycie: wejscie,
    jasnosc: lerp(0.15, 1, wejscie),
    przelot,
    przelotSila: u.strona === 'tyl' ? 0.2 : 0.28,
    poswiata: 0.28,
  }

  // szereg (ujęcie 8): pozostałe zdjęcia wysuwają się zza urządzenia, w ujęciu 9 odlatują
  const tS = start[8]
  const szereg = SZEREG.map((s, n) => {
    const wysun = odcinek(t, tS + 0.2 + n * 0.12, tS + 1.7 + n * 0.12, Easing.out(Easing.cubic))
    const odlot = odcinek(t, start[9] - 0.1, start[9] + 0.7, Easing.in(Easing.cubic))
    return {
      klucz: s.zdj,
      stan: {
        przod: zdj[s.zdj],
        x: lerp(0, s.x, wysun) * (1 + odlot * 0.7),
        y: Math.sin(t * 1.15 + n * 1.7) * 0.035,
        z: lerp(-1.4, s.z, wysun) - odlot * 2.5,
        obrot: 0,
        krecenie: -s.x * 0.035,
        krycie: odcinek(t, tS + 0.2 + n * 0.12, tS + 0.65 + n * 0.12, Easing.out(Easing.quad)) * (1 - odlot),
        jasnosc: lerp(0.4, 1, wysun) * (1 - odlot * 0.6),
        przelot: lerp(-0.3, 1.9, odcinek(t, tS + 2.2 + n * 0.25, tS + 3.8 + n * 0.25, Easing.inOut(Easing.quad))),
        przelotSila: 0.26,
        poswiata: 0.25,
      } satisfies StanKarty,
    }
  })

  const silaEfektu = (nr: number) =>
    i === nr ? odcinek(t, start[nr] + 0.6, start[nr] + 1.2) : i === nr + 1 ? 1 - odcinek(t, start[nr + 1], start[nr + 1] + 0.4) : 0

  return (
    <>
      <KameraRig poz={poz} cel={cel} />
      <ambientLight intensity={0.5} />
      <directionalLight position={[3, 4, 6]} intensity={1.4} />
      <directionalLight position={[-4, 2, -3]} intensity={0.6} color="#d6f07a" />
      <Tlo jasnosc={swiatlo} />
      {szereg.map((s) => (s.stan.krycie > 0.001 ? <Karta key={s.klucz} {...s.stan} /> : null))}
      <Karta {...glowny} />
      {(i === 5 || i === 6) && <Fale x={UJECIA[5].x} czas={t - start[5]} sila={0.55 * silaEfektu(5)} />}
      {i === 3 && <Uderzenie x={UJECIA[3].x} czas={tUderzenia / 0.9} sila={tUderzenia > 0 ? 0.9 : 0} />}
      {(i === 4 || i === 5) && <Skan x={UJECIA[4].x} czas={Math.max(0, t - start[4] - 1.0)} sila={0.85 * silaEfektu(4) * (t > start[4] + 1.0 ? 1 : 0)} />}
      <Pyl t={t} sila={0.35 * swiatlo} />
    </>
  )
}

// ───────────────────────── plansze z parametrami ─────────────────────────

type Plansza = { etykieta: string; tytul: string; linie: string[]; bateria?: boolean }

const PLANSZE: (Plansza | null)[] = [
  { etykieta: 'NOWOŚĆ', tytul: 'Zebra TC201', linie: ['Następca TC21, TC22, TC26 i TC27', 'Czwarta generacja terminali TC2x'] },
  {
    etykieta: 'WYDAJNOŚĆ',
    tytul: 'do +150%',
    linie: ['wydajności względem TC21, TC22, TC26 i TC27', 'Qualcomm Dragonwing Q-6690, do 2,0 GHz', 'RAM / pamięć: 6 / 64 GB lub 8 / 128 GB'],
  },
  {
    etykieta: 'EKRAN',
    tytul: '6″ Full HD+',
    linie: ['2160 × 1080, jasność 450 nitów', 'Corning Gorilla Glass: ekran i okno skanera', 'Dotyk w rękawiczkach, odporny na krople wody'],
  },
  {
    etykieta: 'WYTRZYMAŁOŚĆ',
    tytul: 'IP68 / IP65',
    linie: ['Upadki na beton z 1,53 m (od −10 do +50°C)', '1,83 m w temp. pokojowej, do 2,13 m w osłonie', 'Praca od −20°C do +50°C'],
  },
  {
    etykieta: 'SKANOWANIE',
    tytul: 'do 30 m',
    linie: ['AC670: kody z 30 m i kolorowe zdjęcia', 'SR500: kody 1D/2D, żółty celownik LED', 'Bez skanera: skanowanie aparatem 16 Mpx'],
  },
  {
    etykieta: 'ŁĄCZNOŚĆ',
    tytul: 'Wi-Fi 7 + 5G',
    linie: ['5G w wersjach TC201G: SIM + dwie eSIM', 'Bluetooth 6.0 i NFC', 'GPS dwuzakresowy L1 + L5 (wersje 5G)'],
  },
  {
    etykieta: 'ZASILANIE',
    tytul: '3800 / 5200 mAh',
    linie: ['Bateria wymienna przez użytkownika', 'Hot swap bez wyłączania (wybrane wersje)', 'Pasują baterie z TC22 i TC27'],
    bateria: true,
  },
  {
    etykieta: 'BEZPIECZEŃSTWO I DŹWIĘK',
    tytul: 'FIPS 140-3',
    linie: ['Certyfikat Common Criteria', 'Secure Element (wybrane wersje)', 'Audio AI: bez echa i hałasu w rozmowach'],
  },
  null, // konfiguracje — osobny układ
  { etykieta: 'ZAMÓW W TAKMA', tytul: 'Zebra TC201', linie: ['takma.com.pl', 'Autoryzowany partner Zebra'] },
]

const KONFIGURACJE: [string, string[]][] = [
  ['Łączność', ['Wi-Fi 7', '5G + Wi-Fi 7']],
  ['Skaner', ['SR500', 'AC670 (30 m)', 'bez skanera']],
  ['Pamięć', ['6 / 64 GB', '8 / 128 GB']],
  ['Bateria', ['standardowa', 'rozszerzona']],
]

const FONT = 'Inter, Helvetica, Arial, sans-serif'
const LIM = '#b8dc2a'

const wjazd = (t: number, od: number, zPrawej: boolean) => {
  const k = odcinek(t, od, od + 0.7, Easing.out(Easing.cubic))
  return { opacity: k, transform: `translateX(${(1 - k) * (zPrawej ? 50 : -50)}px)` }
}

const PanelParametrow: React.FC<{ p: Plansza; t: number; od: number; do_: number; lewa: boolean; cta: boolean }> = ({
  p,
  t,
  od,
  do_,
  lewa,
  cta,
}) => {
  const wyjscie = cta ? 1 : 1 - odcinek(t, do_ - 0.35, do_)
  const kreska = odcinek(t, od + 0.25, od + 1.0, Easing.out(Easing.cubic))
  const ladowanie = odcinek(t, od + 0.8, od + 2.8, Easing.inOut(Easing.quad))
  return (
    <div
      style={{
        position: 'absolute',
        left: lewa ? 140 : 1000,
        top: 0,
        bottom: 0,
        width: 880,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        fontFamily: FONT,
        color: '#fff',
        opacity: wyjscie,
      }}
    >
      <div style={{ ...wjazd(t, od, !lewa), fontSize: 26, letterSpacing: '0.3em', fontWeight: 700, color: LIM }}>{p.etykieta}</div>
      <div
        style={{
          ...wjazd(t, od + 0.1, !lewa),
          fontSize: cta ? 118 : 104,
          fontWeight: 800,
          letterSpacing: '-0.02em',
          lineHeight: 1.02,
          marginTop: 14,
          whiteSpace: 'nowrap',
        }}
      >
        {p.tytul}
      </div>
      <div style={{ height: 6, width: 150 * kreska, background: LIM, borderRadius: 3, marginTop: 28 }} />
      {p.bateria && (
        <div style={{ ...wjazd(t, od + 0.3, !lewa), marginTop: 30, display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ width: 300, height: 64, border: '5px solid #e6ebee', borderRadius: 14, padding: 6, boxSizing: 'border-box' }}>
            <div style={{ height: '100%', width: `${100 * ladowanie}%`, background: LIM, borderRadius: 6 }} />
          </div>
          <div style={{ width: 12, height: 26, background: '#e6ebee', borderRadius: 3 }} />
        </div>
      )}
      <div style={{ marginTop: 30 }}>
        {p.linie.map((l, n) =>
          cta && n === 0 ? (
            <div key={l} style={{ ...wjazd(t, od + 0.35, !lewa), fontSize: 54, fontWeight: 800, color: LIM, marginBottom: 14 }}>
              {l}
            </div>
          ) : (
            <div
              key={l}
              style={{
                ...wjazd(t, od + 0.35 + n * 0.15, !lewa),
                display: 'flex',
                alignItems: 'center',
                gap: 20,
                fontSize: cta ? 34 : 32,
                whiteSpace: 'nowrap',
                fontWeight: 600,
                color: '#dfe5ea',
                marginBottom: 16,
              }}
            >
              {!cta && <div style={{ width: 12, height: 12, background: LIM, borderRadius: 2, flexShrink: 0 }} />}
              {l}
            </div>
          )
        )}
      </div>
    </div>
  )
}

const PanelKonfiguracji: React.FC<{ t: number; od: number; do_: number }> = ({ t, od, do_ }) => {
  const wyjscie = 1 - odcinek(t, do_ - 0.35, do_)
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 62, fontFamily: FONT, color: '#fff', opacity: wyjscie, textAlign: 'center' }}>
      <div style={{ ...wjazd(t, od + 0.6, true), fontSize: 26, letterSpacing: '0.3em', fontWeight: 700, color: LIM }}>KONFIGURACJE</div>
      <div style={{ ...wjazd(t, od + 0.7, true), fontSize: 64, fontWeight: 800, marginTop: 8 }}>Wybierz wersję dla siebie</div>
      <div style={{ display: 'flex', justifyContent: 'center', gap: 34, marginTop: 26, flexWrap: 'wrap' }}>
        {KONFIGURACJE.map(([nazwa, opcje], n) => (
          <div key={nazwa} style={{ ...wjazd(t, od + 1.0 + n * 0.2, true), display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 24, fontWeight: 700, color: '#9aa4ad', marginRight: 4 }}>{nazwa}</span>
            {opcje.map((o) => (
              <span
                key={o}
                style={{
                  fontSize: 24,
                  fontWeight: 700,
                  padding: '8px 16px',
                  borderRadius: 999,
                  border: `2px solid ${LIM}`,
                  color: '#eef3d8',
                  background: 'rgba(184,220,42,0.10)',
                }}
              >
                {o}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

const Plansze: React.FC<{ t: number; dane: ReklamaDane }> = ({ t, dane }) => {
  const start = poczatki(dane)
  return (
    <>
      {dane.sceny.map((s, n) => {
        const od = n === 0 ? 4.5 : s.od + 0.45 // w pierwszej scenie plansza po pytaniu
        const do_ = n + 1 < start.length ? start[n + 1] + 0.2 : dane.koniec + 1
        if (t < od - 0.1 || t > do_ + 0.1) return null
        if (n === 8) return <PanelKonfiguracji key={n} t={t} od={od} do_={do_} />
        const p = PLANSZE[n]
        if (!p) return null
        const lewa = UJECIA[n].x > 0 // urządzenie po prawej → tekst po lewej
        return <PanelParametrow key={n} p={p} t={t} od={od} do_={do_} lewa={lewa} cta={n === 9} />
      })}
    </>
  )
}

// Głośność podkładu: ciszej pod lektorem, głośniej w przerwach i na planszy końcowej, wyciszenie na końcu
const glosnoscMuzyki = (t: number, dane: ReklamaDane) => {
  const POD_GLOSEM = 0.2
  const PRZERWA = 0.42
  let g = PRZERWA
  for (const s of dane.sceny) {
    const od = s.tekstOd ?? s.od
    const doo = s.tekstDo ?? s.do
    const k = Math.min(odcinek(t, od - 0.35, od), 1 - odcinek(t, doo, doo + 0.45))
    g = Math.min(g, lerp(PRZERWA, POD_GLOSEM, k))
  }
  const wejscie = odcinek(t, 0, 1.2)
  const wyjscie = 1 - odcinek(t, dane.koniec - 2.5, dane.koniec)
  return g * wejscie * wyjscie
}

export const Tc201Reklama: React.FC<{ dane: ReklamaDane; lektor: string | null; muzyka?: string | null }> = ({ dane, lektor, muzyka }) => {
  const frame = useCurrentFrame()
  const { fps, width, height } = useVideoConfig()
  const t = frame / fps
  const wyciemnienie = interpolate(t, [dane.koniec - 0.6, dane.koniec], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  return (
    <AbsoluteFill style={{ backgroundColor: '#000' }}>
      <ThreeCanvas
        linear
        flat
        width={width}
        height={height}
        camera={{ fov: 30, near: 0.1, far: 200, position: [0, 0, 10] }}
        gl={{ antialias: true, preserveDrawingBuffer: true }}
      >
        <Scena t={t} dane={dane} />
      </ThreeCanvas>
      <Plansze t={t} dane={dane} />
      <AbsoluteFill style={{ backgroundColor: '#000', opacity: wyciemnienie }} />
      {lektor && <Audio src={staticFile(lektor)} />}
      {muzyka && <Audio src={staticFile(muzyka)} volume={(f) => glosnoscMuzyki(f / fps, dane)} />}
    </AbsoluteFill>
  )
}
