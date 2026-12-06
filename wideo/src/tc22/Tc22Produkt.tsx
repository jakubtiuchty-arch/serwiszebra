import React, { useEffect, useState } from 'react'
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  Sequence,
  continueRender,
  delayRender,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion'

// Film produktowy Zebra TC22 (seria produktowa, zasady: docs/youtube/wideo-produktowe-zasady.md).
// Minimalizm: jedno ciemne tło, urządzenie na środku kadru, każda animacja pokazuje prawdziwą funkcję
// z karty katalogowej Zebry TC22/TC27. Zdjęcia: producent (public/sklep_photo), wycięte z białego tła.
// Animacje wchodzą razem ze słowami lektora (docs/youtube/tc22-produkt/slowa.json).

export type Tc22Dane = {
  koniec: number
  sceny: { od: number; do: number; tekst: string; tekstOd?: number; tekstDo?: number }[]
}
export type Tc22Slowa = { sceny: { s: string; t: number }[][] }
export type Tc22Props = { dane: Tc22Dane; slowa: Tc22Slowa; lektor: string | null; muzyka: string | null }

const KAT = 'tc22-produkt/'
const BG = '#0C0D0F'
const BIALY = '#F5F5F7'
const SZARY = '#8D9199'
const LINIA = '#2E3137'
const ZOLTY = '#F2B231' // żółte przyciski skanowania TC22
const CZERWONY = '#FF453A'
const LASER_ZIELONY = '#3DFF7A'
const OK = '#30D158'
const FONT = 'InterTC22, Inter, Helvetica, Arial, sans-serif'

// ───────────────────────── narzędzia ─────────────────────────

const clamp01 = (x: number) => Math.max(0, Math.min(1, x))
const k = (t: number, a: number, b: number, e: (x: number) => number = Easing.inOut(Easing.cubic)) =>
  e(clamp01((t - a) / (b - a)))
const wej = (t: number, a: number, d = 0.45) => k(t, a, a + d, Easing.out(Easing.cubic))
const lerp = (a: number, b: number, x: number) => a + (b - a) * x
// widoczność elementu: wchodzi w `od`, znika w `doo`
const widac = (t: number, od: number, doo = Infinity, d = 0.45) =>
  Number.isFinite(doo) ? Math.min(wej(t, od, d), 1 - k(t, doo, doo + 0.35)) : wej(t, od, d)

type Zdj = { plik: string; w: number; h: number }
const PRZOD: Zdj = { plik: 'tc22-przod.png', w: 394, h: 837 }
const TYL: Zdj = { plik: 'tc22-tyl.png', w: 322, h: 796 }
const SKOS: Zdj = { plik: 'tc22-skos.png', w: 326, h: 838 }
const SKOS_LEWY: Zdj = { plik: 'tc22-skos-lewy.png', w: 322, h: 838 }
const OSLONA: Zdj = { plik: 'oslona.png', w: 621, h: 1110 }
const UCHWYT: Zdj = { plik: 'uchwyt.png', w: 705, h: 1191 }
const STACJA: Zdj = { plik: 'stacja5.png', w: 1142, h: 281 }

// Ekran na zdjęciu z przodu (px zdjęcia) i punkty na zdjęciu skośnym
const EKRAN = { x: 24, y: 76, w: 346, h: 688 }
const OKNO_SKANERA_SKOS = { x: 148, y: 9 }
const PRZYCISK_SKOS = { x: 307, y: 334, h: 84 }
const BATERIA_TYL = { x: 22, y: 238, w: 278, h: 504 }

type Pudlo = { x: number; y: number; s: number } // lewy górny róg i skala zdjęcia

const pudlo = (z: Zdj, cx: number, cy: number, h: number): Pudlo => {
  const s = h / z.h
  return { x: cx - (z.w * s) / 2, y: cy - h / 2, s }
}

const Zdjecie: React.FC<{ z: Zdj; p: Pudlo; op?: number; rot?: number; style?: React.CSSProperties }> = ({
  z,
  p,
  op = 1,
  rot = 0,
  style,
}) => (
  <Img
    src={staticFile(KAT + 'obrazy/' + z.plik)}
    style={{
      position: 'absolute',
      left: p.x,
      top: p.y,
      width: z.w * p.s,
      height: z.h * p.s,
      opacity: op,
      transform: rot ? `rotate(${rot}deg)` : undefined,
      transformOrigin: '50% 100%',
      ...style,
    }}
  />
)

const Tekst: React.FC<{
  t: number
  od: number
  doo?: number
  x: number
  y: number
  w?: number
  size: number
  waga?: number
  kolor?: string
  wyr?: 'left' | 'center' | 'right'
  mono?: boolean
  children: React.ReactNode
}> = ({ t, od, doo = Infinity, x, y, w = 800, size, waga = 600, kolor = BIALY, wyr = 'left', mono, children }) => {
  const o = widac(t, od, doo)
  if (o <= 0) return null
  const lewy = wyr === 'left' ? x : wyr === 'center' ? x - w / 2 : x - w
  return (
    <div
      style={{
        position: 'absolute',
        left: lewy,
        top: y,
        width: w,
        textAlign: wyr,
        fontFamily: mono ? 'Menlo, monospace' : FONT,
        fontSize: size,
        fontWeight: waga,
        color: kolor,
        lineHeight: 1.15,
        letterSpacing: mono ? 0 : size > 50 ? -1.2 : -0.3,
        opacity: o,
        transform: `translateY(${(1 - wej(t, od)) * 18}px)`,
      }}
    >
      {children}
    </div>
  )
}

const Znacznik: React.FC<{ t: number; od: number; doo?: number; x: number; y: number; children: React.ReactNode }> = ({
  t,
  od,
  doo,
  x,
  y,
  children,
}) => {
  const o = widac(t, od, doo)
  if (o <= 0) return null
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        padding: '6px 16px',
        borderRadius: 999,
        background: ZOLTY,
        color: '#111',
        fontFamily: FONT,
        fontWeight: 700,
        fontSize: 24,
        letterSpacing: 0.4,
        opacity: o,
        transform: `translateY(${(1 - wej(t, od)) * 12}px)`,
      }}
    >
      {children}
    </div>
  )
}

// Kod kreskowy (ilustracja): stały, powtarzalny wzór kresek
const KRESKI = (() => {
  const w: number[] = []
  let x = 7
  for (let i = 0; i < 58; i++) {
    x = (x * 37 + 11) % 97
    w.push(1 + (x % 4))
  }
  return w
})()

const KodKreskowy: React.FC<{ szer: number; wys: number; kolor?: string }> = ({ szer, wys, kolor = '#111' }) => {
  const suma = KRESKI.reduce((a, b) => a + b, 0)
  const j = szer / suma
  let x = 0
  return (
    <svg width={szer} height={wys} style={{ display: 'block' }}>
      {KRESKI.map((w, i) => {
        const r = i % 2 === 0 ? <rect key={i} x={x} y={0} width={w * j} height={wys} fill={kolor} /> : null
        x += w * j
        return r
      })}
    </svg>
  )
}

// Etykieta wysyłkowa z kodem (to, co skanuje magazyn)
const Etykieta: React.FC<{ szer: number; ok?: number; blur?: number; rot?: number }> = ({ szer, ok = 0, blur = 0, rot = 0 }) => {
  const s = szer / 540
  return (
    <div
      style={{
        width: 540 * s,
        height: 200 * s,
        background: '#FAFAF7',
        borderRadius: 12 * s,
        padding: `${18 * s}px ${26 * s}px`,
        boxSizing: 'border-box',
        filter: blur ? `blur(${blur}px)` : undefined,
        transform: rot ? `rotate(${rot}deg)` : undefined,
        position: 'relative',
        fontFamily: FONT,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 17 * s, fontWeight: 700, color: '#111' }}>
        <span>ZAMÓWIENIE 1042</span>
        <span style={{ color: '#666', fontWeight: 600 }}>POZ. 1/3</span>
      </div>
      <div style={{ marginTop: 12 * s }}>
        <KodKreskowy szer={488 * s} wys={92 * s} />
      </div>
      <div style={{ marginTop: 6 * s, fontSize: 16 * s, letterSpacing: 3 * s, color: '#222', textAlign: 'center' }}>
        5 901234 123457
      </div>
      {ok > 0 && (
        <div
          style={{
            position: 'absolute',
            right: -22 * s,
            top: -22 * s,
            width: 54 * s,
            height: 54 * s,
            borderRadius: 999,
            background: OK,
            color: '#fff',
            fontSize: 34 * s,
            fontWeight: 800,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transform: `scale(${Easing.out(Easing.back(2))(ok)})`,
          }}
        >
          ✓
        </div>
      )}
    </div>
  )
}

// ───────────────────────── sceny ─────────────────────────

type ScenaProps = { t: number; od: number; doo: number; T: (scena: number, slowo: string, n?: number) => number }

const przenikanie = (t: number, od: number, doo: number, pierwsza = false, ostatnia = false) =>
  Math.min(pierwsza ? 1 : k(t, od - 0.18, od + 0.22), ostatnia ? 1 : 1 - k(t, doo - 0.18, doo + 0.22))

// 1–2: skanowanie telefonem — ostrość, upadek, bateria
const ScenaTelefon: React.FC<ScenaProps> = ({ t, od, doo, T }) => {
  const tAparat = T(2, 'aparat')
  const tTelefon = T(2, 'telefon')
  const tUpadek = T(2, 'upadek')
  const tBateria = T(2, 'bateria')
  const UDERZENIE = tUpadek + 0.29
  const sc = lerp(1, 0.74, k(t, tTelefon - 0.2, tTelefon + 0.4))
  const spad = clamp01((t - (tUpadek - 0.26)) / 0.55)
  let dy = 150 * spad * spad
  let rot = -7 * spad
  if (t > UDERZENIE) {
    const b = clamp01((t - UDERZENIE) / 0.22)
    dy = 150 - 14 * Math.sin(Math.PI * b)
    rot = lerp(-7, -3, k(t, UDERZENIE, UDERZENIE + 0.4))
  }
  const blur = t < tBateria ? 2.5 + 3.2 * Math.abs(Math.sin(t * 4.3)) : 0
  const ekranBlokady = k(t, tBateria - 0.1, tBateria + 0.25)
  const peknieto = k(t, UDERZENIE, UDERZENIE + 0.14, Easing.out(Easing.quad))
  const podloga = widac(t, tTelefon + 0.2, Infinity, 0.6)
  const naglowki: [string, number, number][] = [
    ['Skanujecie telefonem?', 0.3, tAparat - 0.2],
    ['Długo łapie ostrość', tAparat, tTelefon - 0.15],
    ['Nie zawsze przeżyje upadek', tTelefon, tBateria - 0.2],
    ['Bateria siada przed końcem zmiany', tBateria, Infinity],
  ]
  const W = 360
  const H = 740
  return (
    <AbsoluteFill style={{ opacity: przenikanie(t, od, doo, true) }}>
      {naglowki.map(([tx, a, b]) => (
        <Tekst key={tx} t={t} od={a} doo={b} x={960} y={66} w={1600} size={64} waga={700} wyr="center">
          {tx}
        </Tekst>
      ))}
      <div
        style={{
          position: 'absolute',
          left: 660,
          top: 986,
          width: 600,
          height: 2,
          background: LINIA,
          opacity: podloga,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 960 - W / 2,
          top: 560 - H / 2,
          width: W,
          height: H,
          transform: `translateY(${dy}px) scale(${sc}) rotate(${rot}deg)`,
          transformOrigin: '50% 50%',
          borderRadius: 54,
          border: '3px solid #3A3D44',
          background: '#050506',
          boxSizing: 'border-box',
          padding: 12,
          opacity: wej(t, 0.05, 0.5),
        }}
      >
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            borderRadius: 42,
            overflow: 'hidden',
            background: 'radial-gradient(circle at 50% 45%, #25282d 0%, #121316 75%)',
          }}
        >
          {/* podgląd aparatu: etykieta, której aparat nie umie wyostrzyć */}
          <div style={{ position: 'absolute', left: 0, right: 0, top: 255, display: 'flex', justifyContent: 'center' }}>
            <Etykieta szer={270} blur={blur} rot={-4} />
          </div>
          {[0, 1, 2, 3].map((i) => {
            const p = 1 + 0.04 * Math.sin(t * 5.1)
            const L = i % 2 === 0
            const G = i < 2
            return (
              <div
                key={i}
                style={{
                  position: 'absolute',
                  left: L ? 22 : undefined,
                  right: L ? undefined : 22,
                  top: G ? 218 : undefined,
                  bottom: G ? undefined : 712 - 218 - 210 - 10,
                  width: 40,
                  height: 40,
                  borderLeft: L ? '4px solid #fff' : undefined,
                  borderRight: L ? undefined : '4px solid #fff',
                  borderTop: G ? '4px solid #fff' : undefined,
                  borderBottom: G ? undefined : '4px solid #fff',
                  borderRadius: 6,
                  transform: `scale(${p})`,
                  opacity: 0.85,
                }}
              />
            )
          })}
          <div
            style={{
              position: 'absolute',
              left: '50%',
              bottom: 70,
              transform: 'translateX(-50%)',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '10px 18px',
              borderRadius: 999,
              background: 'rgba(0,0,0,0.6)',
              color: '#ddd',
              fontFamily: FONT,
              fontSize: 19,
              fontWeight: 500,
              whiteSpace: 'nowrap',
              opacity: widac(t, 0.7, tBateria - 0.3),
            }}
          >
            <div
              style={{
                width: 16,
                height: 16,
                borderRadius: 999,
                border: '3px solid #555',
                borderTopColor: '#fff',
                transform: `rotate(${t * 520}deg)`,
              }}
            />
            Ustawianie ostrości…
          </div>
          {/* ekran blokady: bateria na wyczerpaniu przed końcem zmiany */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: '#000',
              opacity: ekranBlokady,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              fontFamily: FONT,
              color: '#fff',
            }}
          >
            <div style={{ marginTop: 130, fontSize: 92, fontWeight: 300, letterSpacing: -2 }}>13:52</div>
            <div
              style={{
                marginTop: 210,
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                padding: '14px 22px',
                borderRadius: 18,
                background: '#1c1c1e',
                fontSize: 21,
                fontWeight: 600,
              }}
            >
              <div style={{ position: 'relative', width: 44, height: 22, border: '2px solid #888', borderRadius: 5 }}>
                <div style={{ position: 'absolute', left: 2, top: 2, bottom: 2, width: 4, background: CZERWONY, borderRadius: 2 }} />
                <div style={{ position: 'absolute', right: -6, top: 6, width: 3, height: 8, background: '#888', borderRadius: 1 }} />
              </div>
              <span>
                Słaba bateria <span style={{ color: CZERWONY }}>3%</span>
              </span>
            </div>
          </div>
          {/* pęknięcia po upadku */}
          <svg width={336} height={716} style={{ position: 'absolute', left: 0, top: 0, opacity: t > UDERZENIE ? 0.9 : 0 }}>
            {[
              'M70 640 L120 560 L110 470 L160 380',
              'M70 640 L170 610 L240 640 L310 590',
              'M70 640 L40 560 L60 480',
              'M120 560 L200 520 L230 450',
              'M70 640 L90 700',
            ].map((d, i) => (
              <path
                key={i}
                d={d}
                stroke="#fff"
                strokeWidth={i < 2 ? 2.2 : 1.4}
                fill="none"
                strokeDasharray={600}
                strokeDashoffset={600 * (1 - peknieto)}
                opacity={0.75}
              />
            ))}
          </svg>
        </div>
      </div>
    </AbsoluteFill>
  )
}

// 3: pokazanie TC22
const ScenaPokaz: React.FC<ScenaProps> = ({ t, od, doo, T }) => {
  const w = wej(t, od + 0.15, 1.0)
  const p = pudlo(PRZOD, 960, 545, 800)
  return (
    <AbsoluteFill style={{ opacity: przenikanie(t, od, doo) }}>
      <div style={{ position: 'absolute', inset: 0, transform: `translateY(${(1 - w) * 50}px) scale(${lerp(0.96, 1, w)})`, opacity: w }}>
        <Zdjecie z={PRZOD} p={p} />
      </div>
      <Tekst t={t} od={T(3, 'zebra')} x={420} y={430} w={640} size={88} waga={700} wyr="center">
        Zebra TC22
      </Tekst>
      <Tekst t={t} od={T(3, 'tc22') + 0.3} x={420} y={545} w={640} size={30} waga={500} kolor={SZARY} wyr="center">
        Terminal mobilny z Androidem
      </Tekst>
      <Tekst t={t} od={T(3, 'smartfon')} x={1500} y={450} w={640} size={40} waga={600} kolor={SZARY} wyr="center">
        Wygląda jak smartfon.
      </Tekst>
      <Tekst t={t} od={T(3, 'powstał')} x={1500} y={515} w={640} size={52} waga={700} kolor={ZOLTY} wyr="center">
        Powstał do pracy.
      </Tekst>
    </AbsoluteFill>
  )
}

// Terminal od dołu kadru, okno skanera u góry (sceny 4 i 5)
const GORA_SKANER = 470
const pudloSkaner = (dy: number) => pudlo(SKOS, 960, GORA_SKANER + 500 + dy, 1000)

const Wiazka: React.FC<{ p: Pudlo; cel: { x: number; y: number; szer: number }; kolor: string; o: number }> = ({ p, cel, kolor, o }) => {
  if (o <= 0) return null
  const wx = p.x + OKNO_SKANERA_SKOS.x * p.s
  const wy = p.y + OKNO_SKANERA_SKOS.y * p.s
  const id = `w${kolor.replace('#', '')}`
  return (
    <svg width={1920} height={1080} style={{ position: 'absolute', left: 0, top: 0, opacity: o }}>
      <defs>
        <linearGradient id={id} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor={kolor} stopOpacity={0.55} />
          <stop offset="1" stopColor={kolor} stopOpacity={0.06} />
        </linearGradient>
      </defs>
      <polygon
        points={`${wx - 5},${wy} ${wx + 5},${wy} ${cel.x + cel.szer / 2},${cel.y} ${cel.x - cel.szer / 2},${cel.y}`}
        fill={`url(#${id})`}
      />
    </svg>
  )
}

const LiniaCelownika: React.FC<{ x: number; y: number; szer: number; kolor: string; o: number }> = ({ x, y, szer, kolor, o }) =>
  o > 0 ? (
    <div
      style={{
        position: 'absolute',
        left: x - szer / 2,
        top: y - 2,
        width: szer,
        height: 4,
        borderRadius: 2,
        background: kolor,
        boxShadow: `0 0 14px 3px ${kolor}`,
        opacity: o,
      }}
    />
  ) : null

const PulsPrzycisku: React.FC<{ p: Pudlo; t: number; od: number }> = ({ p, t, od }) => {
  const x = clamp01((t - od) / 0.6)
  if (x <= 0 || x >= 1) return null
  const cx = p.x + PRZYCISK_SKOS.x * p.s
  const cy = p.y + PRZYCISK_SKOS.y * p.s
  const h = PRZYCISK_SKOS.h * p.s
  return (
    <div
      style={{
        position: 'absolute',
        left: cx - 14,
        top: cy - h / 2 - 8,
        width: 28,
        height: h + 16,
        borderRadius: 14,
        border: `3px solid ${ZOLTY}`,
        opacity: 1 - x,
        transform: `scale(${1 + x * 0.6})`,
      }}
    />
  )
}

// 4: skaner wbudowany — skan etykiety, porównanie z aparatem, żółty przycisk
const ScenaSkaner: React.FC<ScenaProps> = ({ t, od, doo, T }) => {
  const dy = (1 - wej(t, od, 0.7)) * 300
  const p = pudloSkaner(dy)
  const s1 = T(4, 'skaner')
  const tPolowa = T(4, 'połowie')
  const s2 = T(4, 'żółty')
  const etykietaO = Math.min(1 - k(t, tPolowa - 0.25, tPolowa + 0.05), 1) + k(t, s2 - 0.9, s2 - 0.6)
  const ok1 = t < tPolowa ? k(t, s1 + 0.22, s1 + 0.5) : 0
  const ok2 = k(t, s2 + 0.28, s2 + 0.56)
  const strzal = (a: number) => Math.min(k(t, a, a + 0.08), 1 - k(t, a + 0.42, a + 0.55))
  const promien = Math.max(strzal(s1), strzal(s2 + 0.06))
  const pasekA = k(t, tPolowa + 0.15, tPolowa + 1.55, Easing.linear)
  const pasekB = k(t, tPolowa + 0.15, tPolowa + 0.85, Easing.linear)
  const paski = widac(t, tPolowa, s2 - 1.0, 0.35)
  const ET = { x: 960, y: 230, szer: 520 }
  return (
    <AbsoluteFill style={{ opacity: przenikanie(t, od, doo) }}>
      <Wiazka p={p} cel={{ x: ET.x, y: ET.y + 95, szer: 430 }} kolor={CZERWONY} o={promien * clamp01(etykietaO)} />
      <div
        style={{
          position: 'absolute',
          left: ET.x - ET.szer / 2,
          top: ET.y - 96,
          opacity: clamp01(etykietaO) * wej(t, od + 0.2),
        }}
      >
        <Etykieta szer={ET.szer} ok={Math.max(ok1, ok2)} />
      </div>
      <LiniaCelownika x={ET.x} y={ET.y + 10} szer={470} kolor={CZERWONY} o={promien * clamp01(etykietaO)} />
      <Zdjecie z={SKOS} p={p} />
      <PulsPrzycisku p={p} t={t} od={s1 - 0.15} />
      <PulsPrzycisku p={p} t={t} od={s2 - 0.05} />
      <PulsPrzycisku p={p} t={t} od={s2 + 0.25} />
      {/* podpis przycisku */}
      <div
        style={{
          position: 'absolute',
          left: p.x + PRZYCISK_SKOS.x * p.s + 24,
          top: p.y + PRZYCISK_SKOS.y * p.s - 2,
          width: 36,
          height: 2,
          background: SZARY,
          opacity: widac(t, T(4, 'wcisnąć')),
        }}
      />
      <Tekst t={t} od={T(4, 'wcisnąć')} x={p.x + PRZYCISK_SKOS.x * p.s + 70} y={p.y + PRZYCISK_SKOS.y * p.s - 20} w={420} size={30} waga={600}>
        Przycisk skanowania
      </Tekst>
      {/* porównanie czasu odczytu */}
      {paski > 0 && (
        <div style={{ position: 'absolute', left: 430, top: 120, width: 1060, opacity: paski, fontFamily: FONT }}>
          {[
            { n: 'Aparat telefonu', kol: '#5A5E66', x: pasekA, d: 1 },
            { n: 'Skaner TC22', kol: ZOLTY, x: pasekB, d: 0.5 },
          ].map((r, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', height: 70, marginBottom: 18 }}>
              <div style={{ width: 300, fontSize: 32, fontWeight: 600, color: i ? ZOLTY : BIALY }}>{r.n}</div>
              <div style={{ position: 'relative', width: 680, height: 22, borderRadius: 11, background: '#1A1C20' }}>
                <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 680 * r.d * r.x, borderRadius: 11, background: r.kol }} />
                {i === 1 && (
                  <div
                    style={{
                      position: 'absolute',
                      left: 680 * 0.5 + 18,
                      top: -12,
                      fontSize: 32,
                      fontWeight: 700,
                      color: ZOLTY,
                      opacity: k(t, tPolowa + 0.85, tPolowa + 1.1),
                      whiteSpace: 'nowrap',
                    }}
                  >
                    ≈ ½ czasu
                  </div>
                )}
              </div>
            </div>
          ))}
          <div style={{ marginTop: 6, fontSize: 21, color: SZARY, fontWeight: 500 }}>
            Czas odczytu kodu: skaner a aparat telefonu, według badania Zebry (2022)
          </div>
        </div>
      )}
    </AbsoluteFill>
  )
}

// 5: skaner dalekiego zasięgu SE55 — kod z ręki i z najwyższej półki
const ScenaSE55: React.FC<ScenaProps> = ({ t, od, doo, T }) => {
  const p = pudloSkaner(0)
  const tReki = T(5, 'ręki')
  const tNaj = T(5, 'najwyższej')
  const tReg = T(5, 'regału')
  const blisko = Math.min(wej(t, od + 0.2), 1 - k(t, tNaj - 0.35, tNaj - 0.05))
  const regal = wej(t, tNaj - 0.2, 0.6)
  const strzal = (a: number) => Math.min(k(t, a, a + 0.08), 1 - k(t, a + 0.45, a + 0.6))
  const okB = k(t, tReki + 0.25, tReki + 0.5)
  const okD = k(t, tReg + 0.3, tReg + 0.55)
  const ET = { x: 960, y: 250, szer: 420 }
  const DAL = { x: 960, y: 64 }
  return (
    <AbsoluteFill style={{ opacity: przenikanie(t, od, doo) }}>
      {/* regał (najwyższa półka) */}
      <div style={{ position: 'absolute', inset: 0, opacity: regal }}>
        {[640, 1280].map((x) => (
          <div key={x} style={{ position: 'absolute', left: x - 3, top: 0, width: 6, height: 420, background: LINIA }} />
        ))}
        {[110, 300].map((y) => (
          <div key={y} style={{ position: 'absolute', left: 640, top: y, width: 640, height: 5, background: LINIA }} />
        ))}
        {[700, 880, 1060, 760, 1000].map((x, i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: x,
              top: i < 3 ? 30 : 218,
              width: i < 3 ? 150 : 200,
              height: i < 3 ? 80 : 82,
              background: '#191B1F',
              border: '1px solid #2A2D33',
              borderRadius: 4,
            }}
          />
        ))}
        <div
          style={{
            position: 'absolute',
            left: DAL.x - 38,
            top: DAL.y - 16,
            width: 76,
            height: 32,
            background: '#FAFAF7',
            borderRadius: 3,
            padding: '4px 6px',
            boxSizing: 'border-box',
          }}
        >
          <KodKreskowy szer={64} wys={24} />
          {okD > 0 && (
            <div
              style={{
                position: 'absolute',
                right: -16,
                top: -16,
                width: 30,
                height: 30,
                borderRadius: 999,
                background: OK,
                color: '#fff',
                fontSize: 19,
                fontWeight: 800,
                fontFamily: FONT,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transform: `scale(${Easing.out(Easing.back(2))(okD)})`,
              }}
            >
              ✓
            </div>
          )}
        </div>
      </div>
      <Wiazka p={p} cel={{ x: ET.x, y: ET.y + 78, szer: 330 }} kolor={LASER_ZIELONY} o={strzal(tReki - 0.05) * blisko} />
      <Wiazka p={p} cel={{ x: DAL.x, y: DAL.y + 16, szer: 60 }} kolor={LASER_ZIELONY} o={strzal(tReg)} />
      <div style={{ position: 'absolute', left: ET.x - ET.szer / 2, top: ET.y - 78, opacity: blisko }}>
        <Etykieta szer={ET.szer} ok={okB} />
      </div>
      <LiniaCelownika x={ET.x} y={ET.y + 8} szer={380} kolor={LASER_ZIELONY} o={strzal(tReki - 0.05) * blisko} />
      <LiniaCelownika x={DAL.x} y={DAL.y} szer={70} kolor={LASER_ZIELONY} o={strzal(tReg)} />
      <Zdjecie z={SKOS} p={p} />
      <PulsPrzycisku p={p} t={t} od={tReki - 0.2} />
      <PulsPrzycisku p={p} t={t} od={tReg - 0.15} />
      <Znacznik t={t} od={T(5, 'skanerem')} x={110} y={150}>
        SE55
      </Znacznik>
      <Tekst t={t} od={T(5, 'dalekiego')} x={110} y={210} w={470} size={48} waga={700}>
        Skaner dalekiego zasięgu
      </Tekst>
      <Tekst t={t} od={tReki} x={110} y={340} w={470} size={30} waga={500} kolor={SZARY}>
        Kod z ręki
      </Tekst>
      <Tekst t={t} od={tNaj} x={110} y={384} w={470} size={30} waga={500} kolor={SZARY}>
        i z najwyższej półki regału
      </Tekst>
    </AbsoluteFill>
  )
}

// 6: kod prosto do programu magazynowego (DataWedge)
const POZYCJE = [
  { n: 'Kubek ceramiczny 350 ml', kod: '5901234123457', il: 2 },
  { n: 'Ręcznik bawełniany 50×90', kod: '5901234123464', il: 1 },
  { n: 'Świeca sojowa 200 g', kod: '5901234123471', il: 3 },
]

const ScenaDataWedge: React.FC<ScenaProps> = ({ t, od, doo, T }) => {
  const w = wej(t, od + 0.05, 0.6)
  const p = pudlo(PRZOD, 960, 540, 940)
  const ek = { x: p.x + EKRAN.x * p.s, y: p.y + EKRAN.y * p.s, w: EKRAN.w * p.s, h: EKRAN.h * p.s }
  const skany = [T(6, 'kod') - 0.2, T(6, 'twojego') - 0.07, T(6, 'magazynowego') + 0.14]
  const stan = skany.map((a) => ({ wpis: clamp01((t - a) / 0.25), ok: k(t, a + 0.35, a + 0.5) }))
  const aktywna = skany.findIndex((a) => t >= a && t < a + 0.55)
  const wpisywany = aktywna >= 0 ? POZYCJE[aktywna].kod.slice(0, Math.ceil(stan[aktywna].wpis * 13)) : ''
  const gotowe = k(t, skany[2] + 0.75, skany[2] + 1.0)
  return (
    <AbsoluteFill style={{ opacity: przenikanie(t, od, doo) }}>
      <div style={{ position: 'absolute', inset: 0, opacity: w, transform: `scale(${lerp(0.95, 1, w)})` }}>
        <Zdjecie z={PRZOD} p={p} />
        <div
          style={{
            position: 'absolute',
            left: ek.x,
            top: ek.y,
            width: ek.w,
            height: ek.h,
            borderRadius: 8,
            overflow: 'hidden',
            background: '#F2F3F5',
            fontFamily: FONT,
          }}
        >
          <div style={{ height: 30, background: '#111318', color: '#ddd', fontSize: 14, display: 'flex', alignItems: 'center', padding: '0 14px', justifyContent: 'space-between' }}>
            <span>14:05</span>
            <span>Wi-Fi ▴ 78%</span>
          </div>
          <div style={{ height: 62, background: '#111318', color: '#fff', fontSize: 23, fontWeight: 700, display: 'flex', alignItems: 'center', padding: '0 18px' }}>
            Kompletacja
          </div>
          <div style={{ padding: '16px 16px 6px', display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <span style={{ fontSize: 20, fontWeight: 700, color: '#111' }}>Zamówienie 1042</span>
            <span style={{ fontSize: 15, color: '#777' }}>3 pozycje</span>
          </div>
          <div
            style={{
              margin: '8px 16px 12px',
              height: 50,
              borderRadius: 10,
              border: `2px solid ${aktywna >= 0 ? ZOLTY : '#C9CDD3'}`,
              background: '#fff',
              display: 'flex',
              alignItems: 'center',
              padding: '0 14px',
              fontSize: 19,
              color: wpisywany ? '#111' : '#999',
              fontWeight: wpisywany ? 600 : 400,
              letterSpacing: wpisywany ? 1 : 0,
            }}
          >
            {wpisywany || 'Zeskanuj kod produktu'}
          </div>
          {POZYCJE.map((poz, i) => (
            <div
              key={i}
              style={{
                margin: '0 16px 10px',
                padding: '12px 14px',
                borderRadius: 12,
                background: stan[i].ok > 0.5 ? '#E6F7EC' : '#fff',
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                border: '1px solid #E1E4E8',
              }}
            >
              <div
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 999,
                  flexShrink: 0,
                  border: stan[i].ok > 0 ? 'none' : '2px solid #C9CDD3',
                  background: stan[i].ok > 0 ? OK : 'transparent',
                  color: '#fff',
                  fontSize: 18,
                  fontWeight: 800,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transform: stan[i].ok > 0 ? `scale(${Easing.out(Easing.back(2))(stan[i].ok)})` : undefined,
                }}
              >
                {stan[i].ok > 0 ? '✓' : ''}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 16, fontWeight: 700, color: '#111', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{poz.n}</div>
                <div style={{ fontSize: 13, color: '#777', marginTop: 3, letterSpacing: 0.5 }}>{poz.kod}</div>
              </div>
              <div style={{ fontSize: 17, fontWeight: 700, color: '#333' }}>×{poz.il}</div>
            </div>
          ))}
          <div
            style={{
              position: 'absolute',
              left: 16,
              right: 16,
              bottom: 22,
              height: 56,
              borderRadius: 12,
              background: OK,
              color: '#fff',
              fontSize: 18,
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              opacity: gotowe,
              transform: `translateY(${(1 - gotowe) * 20}px)`,
            }}
          >
            ✓ Zamówienie skompletowane
          </div>
        </div>
        {/* błysk okna skanera na górnej krawędzi przy każdym skanie */}
        {skany.map((a, i) => {
          const o = Math.min(k(t, a - 0.05, a), 1 - k(t, a + 0.18, a + 0.35))
          return o > 0 ? (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: 960 - 34,
                top: p.y + 2,
                width: 68,
                height: 6,
                borderRadius: 3,
                background: CZERWONY,
                boxShadow: `0 0 16px 4px ${CZERWONY}`,
                opacity: o,
              }}
            />
          ) : null
        })}
      </div>
      <Znacznik t={t} od={T(6, 'kod') + 0.1} x={110} y={360}>
        DataWedge
      </Znacznik>
      <Tekst t={t} od={T(6, 'trafia')} x={110} y={420} w={520} size={46} waga={700}>
        Kod trafia prosto do Twojego programu
      </Tekst>
      <Tekst t={t} od={T(6, 'programowania') - 0.1} x={110} y={545} w={520} size={30} waga={500} kolor={SZARY}>
        Bez programowania, w standardzie
      </Tekst>
    </AbsoluteFill>
  )
}

// 7: upadek, osłona, szczelność IP68
const KROPLE = Array.from({ length: 18 }, (_, i) => {
  const a = (i * 7919) % 101
  const b = (i * 104729) % 97
  return { t0: (a / 101) * 2.7, x: 830 + ((b / 97) * 260), yk: 240 + ((a * 13) % 560), r: 8 + (b % 7) }
})

const ScenaWytrzymalosc: React.FC<ScenaProps> = ({ t, od, doo, T }) => {
  const tUpadki = T(7, 'upadki')
  const UDERZENIE = T(7, 'posadzkę')
  const tOslona = T(7, 'osłonie')
  const tPoltora = T(7, 'półtora')
  const tWoda = T(7, 'jest') - 0.2
  const PODLOGA = 940
  const H = 540
  const reszta = PODLOGA - H
  const start = 30
  let gora = start
  let rot = -10
  if (t >= tUpadki) {
    const x = clamp01((t - tUpadki) / (UDERZENIE - tUpadki))
    gora = lerp(start, reszta, x * x)
    rot = lerp(-10, -5, x)
  }
  if (t > UDERZENIE) {
    const b = clamp01((t - UDERZENIE) / 0.24)
    gora = reszta - 20 * Math.sin(Math.PI * b)
    rot = lerp(-5, 0, k(t, UDERZENIE, UDERZENIE + 0.5))
  }
  const fazaA = Math.min(wej(t, od + 0.1, 0.5), 1 - k(t, tOslona - 0.1, tOslona + 0.25))
  const fazaB = Math.min(k(t, tOslona - 0.1, tOslona + 0.3), 1 - k(t, tWoda - 0.25, tWoda + 0.1))
  const fazaC = k(t, tWoda - 0.05, tWoda + 0.4)
  const p = pudlo(SKOS, 960, gora + H / 2, H)
  const po = pudlo(OSLONA, 960, PODLOGA - 300, 600)
  const pc = pudlo(PRZOD, 960, 560, 760)
  const kurz = clamp01((t - UDERZENIE) / 0.6)
  const miara = Math.min(1, fazaA + fazaB)
  return (
    <AbsoluteFill style={{ opacity: przenikanie(t, od, doo) }}>
      <div style={{ position: 'absolute', left: 560, top: PODLOGA, width: 800, height: 2, background: LINIA, opacity: miara }} />
      {/* miara wysokości */}
      <div style={{ position: 'absolute', inset: 0, opacity: miara * widac(t, T(7, 'wielokrotne')) }}>
        <div style={{ position: 'absolute', left: 660, top: 40, width: 2, height: PODLOGA - 40, background: '#4A4E56' }} />
        <div style={{ position: 'absolute', left: 646, top: 40, width: 30, height: 2, background: '#4A4E56' }} />
        <div style={{ position: 'absolute', left: 646, top: PODLOGA - 1, width: 30, height: 2, background: '#4A4E56' }} />
      </div>
      <Tekst t={t} od={T(7, 'wielokrotne')} doo={tOslona - 0.1} x={620} y={400} w={520} size={96} waga={700} wyr="right">
        1,3 m
      </Tekst>
      <Tekst t={t} od={tUpadki} doo={tOslona - 0.1} x={620} y={515} w={520} size={28} waga={500} kolor={SZARY} wyr="right">
        wielokrotne upadki na płytki na betonie
      </Tekst>
      <Tekst t={t} od={tPoltora} doo={tWoda - 0.25} x={620} y={400} w={520} size={96} waga={700} kolor={ZOLTY} wyr="right">
        1,5 m
      </Tekst>
      <Tekst t={t} od={tPoltora + 0.2} doo={tWoda - 0.25} x={620} y={515} w={520} size={28} waga={500} kolor={SZARY} wyr="right">
        na beton, w osłonie ochronnej
      </Tekst>
      {/* faza A: upadek */}
      {fazaA > 0 && <Zdjecie z={SKOS} p={p} rot={rot} op={fazaA} />}
      {fazaA > 0 &&
        kurz > 0 &&
        kurz < 1 &&
        Array.from({ length: 12 }, (_, i) => {
          const kier = i % 2 === 0 ? -1 : 1
          const v = 60 + ((i * 37) % 90)
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: 960 + kier * (40 + v * kurz),
                top: PODLOGA - 4 - (((i * 53) % 40) + 10) * Math.sin(Math.PI * kurz),
                width: 4,
                height: 4,
                borderRadius: 2,
                background: '#8D9199',
                opacity: (1 - kurz) * fazaA,
              }}
            />
          )
        })}
      {/* faza B: osłona */}
      {fazaB > 0 && (
        <>
          <Zdjecie z={OSLONA} p={po} op={fazaB} style={{ transform: `scale(${lerp(0.94, 1, fazaB)})` }} />
          <Tekst t={t} od={tOslona + 0.1} doo={tWoda - 0.25} x={1290} y={430} w={520} size={40} waga={700}>
            Osłona ochronna
          </Tekst>
          <Tekst t={t} od={tOslona + 0.3} doo={tWoda - 0.25} x={1290} y={485} w={520} size={24} waga={500} kolor={SZARY} mono>
            SG-TC2L-BOOT-01
          </Tekst>
        </>
      )}
      {/* faza C: woda */}
      {fazaC > 0 && (
        <div style={{ position: 'absolute', inset: 0, opacity: fazaC }}>
          <Zdjecie z={PRZOD} p={pc} />
          {KROPLE.map((kr, i) => {
            const a = tWoda + 0.2 + kr.t0
            const dt = t - a
            if (dt < 0) return null
            const SPADEK = 0.35
            if (dt < SPADEK) {
              const y = lerp(-30, kr.yk, (dt / SPADEK) ** 2)
              return (
                <div
                  key={i}
                  style={{
                    position: 'absolute',
                    left: kr.x - kr.r * 0.6,
                    top: y - kr.r * 2,
                    width: kr.r * 1.2,
                    height: kr.r * 3,
                    borderRadius: 99,
                    background: 'linear-gradient(#ffffff00, #cfe8ffcc)',
                  }}
                />
              )
            }
            const zjazd = Math.min(60, (dt - SPADEK) * 14)
            return (
              <div
                key={i}
                style={{
                  position: 'absolute',
                  left: kr.x - kr.r,
                  top: kr.yk - kr.r + zjazd,
                  width: kr.r * 2,
                  height: kr.r * 2.2,
                  borderRadius: '50%',
                  background:
                    'radial-gradient(circle at 34% 28%, rgba(255,255,255,0.98) 0%, rgba(255,255,255,0.9) 11%, rgba(255,255,255,0) 17%), radial-gradient(circle at 55% 70%, rgba(255,255,255,0.28) 0%, rgba(190,215,255,0.06) 45%, rgba(190,215,255,0.04) 70%, rgba(255,255,255,0.45) 100%)',
                  border: '1px solid rgba(255,255,255,0.35)',
                  boxSizing: 'border-box',
                  boxShadow: '0 2px 3px rgba(0,0,0,0.55)',
                  transform: `scale(${Easing.out(Easing.back(3))(clamp01((dt - SPADEK) / 0.15))})`,
                }}
              />
            )
          })}
        </div>
      )}
      <Tekst t={t} od={T(7, 'wodoszczelny')} x={110} y={360} w={560} size={46} waga={700}>
        Wodoszczelny
      </Tekst>
      <Tekst t={t} od={T(7, 'pyłoszczelny')} x={110} y={420} w={560} size={46} waga={700}>
        Pyłoszczelny
      </Tekst>
      <Tekst t={t} od={T(7, 'ip68') - 0.1} x={110} y={500} w={560} size={132} waga={800} kolor={ZOLTY}>
        IP68
      </Tekst>
    </AbsoluteFill>
  )
}

// 8: bateria na zmianę i wymiana baterii
const Zmiany: React.FC<{ t: number; od: number; ile: number; y: number }> = ({ t, od, ile, y }) => (
  <div style={{ position: 'absolute', left: 110, top: y, display: 'flex', gap: 8 }}>
    {[0, 1, 2].map((i) => {
      const wyp = clamp01(ile - i) * k(t, od + i * 0.25, od + i * 0.25 + 0.45)
      return (
        <div key={i} style={{ position: 'relative', width: 150, height: 18, borderRadius: 9, background: '#1A1C20', overflow: 'hidden' }}>
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              bottom: 0,
              width: 150 * wyp,
              background: i === 2 ? `linear-gradient(90deg, ${ZOLTY}, ${ZOLTY}00)` : ZOLTY,
            }}
          />
        </div>
      )
    })}
  </div>
)

const ScenaBateria: React.FC<ScenaProps> = ({ t, od, doo, T }) => {
  const w = wej(t, od + 0.05, 0.6)
  const p = pudlo(TYL, 960, 545, 820)
  const b = { x: p.x + BATERIA_TYL.x * p.s, y: p.y + BATERIA_TYL.y * p.s, w: BATERIA_TYL.w * p.s, h: BATERIA_TYL.h * p.s }
  const tWym = T(8, 'wymienna')
  const wyjecie = k(t, tWym - 0.05, tWym + 0.35, Easing.in(Easing.cubic))
  const wlozenie = k(t, tWym + 0.45, tWym + 0.85, Easing.out(Easing.cubic))
  const nowa = t > tWym + 0.4
  // bateria unosi się od obudowy w stronę widza i znika; nowa wraca na miejsce
  const uniesienie = nowa ? 1 - wlozenie : wyjecie
  const op = 1 - uniesienie
  const transformBaterii = `translateY(${-36 * uniesienie}px) scale(${1 + 0.14 * uniesienie})`
  return (
    <AbsoluteFill style={{ opacity: przenikanie(t, od, doo) }}>
      <div style={{ position: 'absolute', inset: 0, opacity: w, transform: `translateY(${(1 - w) * 30}px)` }}>
        <Zdjecie z={TYL} p={p} />
        {/* gniazdo baterii (widać je, gdy bateria jest wyjęta) */}
        <div
          style={{
            position: 'absolute',
            left: b.x,
            top: b.y,
            width: b.w,
            height: b.h,
            borderRadius: 24,
            background: '#141518',
            boxShadow: 'inset 0 0 0 2px #24272C',
            opacity: t > tWym - 0.1 ? 1 : 0,
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: b.x,
            top: b.y,
            width: b.w,
            height: b.h,
            borderRadius: 24,
            overflow: 'hidden',
            opacity: t > tWym - 0.1 ? op : 1,
            transform: t > tWym - 0.1 ? transformBaterii : undefined,
            boxShadow: uniesienie > 0 ? `0 ${30 * uniesienie}px ${60 * uniesienie}px rgba(0,0,0,${0.7 * uniesienie})` : undefined,
          }}
        >
          <Img
            src={staticFile(KAT + 'obrazy/' + TYL.plik)}
            style={{ position: 'absolute', left: -BATERIA_TYL.x * p.s, top: -BATERIA_TYL.y * p.s, width: TYL.w * p.s, height: TYL.h * p.s }}
          />
        </div>
      </div>
      <Tekst t={t} od={T(8, 'standardowa')} x={110} y={300} w={560} size={56} waga={700}>
        3800 mAh
      </Tekst>
      <Tekst t={t} od={T(8, 'standardowa') + 0.2} x={110} y={368} w={560} size={28} waga={500} kolor={SZARY}>
        standardowa: cała zmiana
      </Tekst>
      {t > T(8, 'standardowa') && <Zmiany t={t} od={T(8, 'całą')} ile={1} y={418} />}
      <Tekst t={t} od={T(8, 'powiększona')} x={110} y={500} w={560} size={56} waga={700}>
        5200 mAh
      </Tekst>
      <Tekst t={t} od={T(8, 'powiększona') + 0.2} x={110} y={568} w={560} size={28} waga={500} kolor={SZARY}>
        powiększona: kilka zmian
      </Tekst>
      {t > T(8, 'powiększona') && <Zmiany t={t} od={T(8, 'kilka') - 0.2} ile={2.6} y={618} />}
      <Tekst t={t} od={tWym} x={1330} y={440} w={520} size={46} waga={700}>
        Wymienna bateria
      </Tekst>
      <Tekst t={t} od={T(8, 'czekać') - 0.2} x={1330} y={505} w={480} size={28} waga={500} kolor={SZARY}>
        Terminal nie czeka na ładowanie
      </Tekst>
    </AbsoluteFill>
  )
}

// 9: akcesoria — uchwyt pistoletowy i stacja na 5 terminali
const ScenaAkcesoria: React.FC<ScenaProps> = ({ t, od, doo, T }) => {
  const tLad = T(9, 'ładowania') - 0.1
  const uchwyt = Math.min(wej(t, od + 0.1, 0.5), 1 - k(t, tLad - 0.2, tLad + 0.1))
  const stacja = wej(t, tLad, 0.5)
  return (
    <AbsoluteFill style={{ opacity: przenikanie(t, od, doo) }}>
      {uchwyt > 0 && (
        <>
          <Zdjecie z={UCHWYT} p={pudlo(UCHWYT, 960, 545, 820)} op={uchwyt} style={{ transform: `scale(${lerp(0.95, 1, uchwyt)})` }} />
          <Tekst t={t} od={T(9, 'kompletacji')} doo={tLad - 0.2} x={110} y={400} w={560} size={28} waga={600} kolor={ZOLTY}>
            Do kompletacji
          </Tekst>
          <Tekst t={t} od={T(9, 'uchwyt')} doo={tLad - 0.2} x={110} y={445} w={560} size={52} waga={700}>
            Uchwyt pistoletowy
          </Tekst>
          <Tekst t={t} od={T(9, 'pistoletowy')} doo={tLad - 0.2} x={110} y={515} w={560} size={24} waga={500} kolor={SZARY} mono>
            TRG-TC2L-SNP1-01
          </Tekst>
        </>
      )}
      {stacja > 0 && (
        <>
          <Zdjecie z={STACJA} p={pudlo(STACJA, 960, 640, 335)} op={stacja} style={{ transform: `translateY(${(1 - stacja) * 30}px)` }} />
          <Tekst t={t} od={tLad + 0.05} x={960} y={250} w={1200} size={28} waga={600} kolor={ZOLTY} wyr="center">
            Do ładowania
          </Tekst>
          <Tekst t={t} od={T(9, 'stację')} x={960} y={295} w={1200} size={52} waga={700} wyr="center">
            Stacja na 5 terminali
          </Tekst>
          <Tekst t={t} od={T(9, 'pięć')} x={960} y={365} w={1200} size={24} waga={500} kolor={SZARY} wyr="center" mono>
            CRD-TC2L-BS5CO-01
          </Tekst>
        </>
      )}
    </AbsoluteFill>
  )
}

// 10: sklep i serwis; lewa połowa pusta na elementy końcowe YouTube
const ScenaKoniec: React.FC<ScenaProps> = ({ t, od, doo, T }) => {
  const w = wej(t, od + 0.1, 0.7)
  const X = 1315
  return (
    <AbsoluteFill style={{ opacity: przenikanie(t, od, doo, false, true) }}>
      <div style={{ position: 'absolute', inset: 0, opacity: w, transform: `translateX(${(1 - w) * 40}px)` }}>
        <Zdjecie z={SKOS_LEWY} p={pudlo(SKOS_LEWY, 1120, 540, 700)} />
      </div>
      <Tekst t={t} od={T(10, 'zebrę')} x={X} y={250} w={540} size={64} waga={700}>
        Zebra TC22
      </Tekst>
      <Tekst t={t} od={T(10, 'kupisz')} x={X} y={345} w={540} size={28} waga={500} kolor={SZARY}>
        Terminal i akcesoria w naszym sklepie
      </Tekst>
      <Tekst t={t} od={T(10, 'serwiszebrypl') - 0.1} x={X} y={390} w={540} size={50} waga={700} kolor={ZOLTY}>
        serwis-zebry.pl
      </Tekst>
      <div style={{ position: 'absolute', left: X, top: 480, width: 460, height: 2, background: LINIA, opacity: widac(t, T(10, 'naprawa')) }} />
      <Tekst t={t} od={T(10, 'naprawa')} x={X} y={505} w={540} size={28} waga={500} kolor={SZARY}>
        Naprawa
      </Tekst>
      <Tekst t={t} od={T(10, 'autoryzowany')} x={X} y={545} w={540} size={36} waga={700}>
        Autoryzowany serwis Zebra
      </Tekst>
      <div
        style={{
          position: 'absolute',
          left: X,
          top: 615,
          display: 'flex',
          alignItems: 'center',
          gap: 18,
          opacity: widac(t, T(10, 'serwis')),
          fontFamily: FONT,
        }}
      >
        <Img src={staticFile(KAT + 'obrazy/logo-takma.png')} style={{ width: 52, height: 52 }} />
        <span style={{ color: BIALY, fontSize: 26, fontWeight: 700, letterSpacing: 0.5 }}>TAKMA</span>
        <div style={{ width: 1, height: 36, background: LINIA }} />
        <Img src={staticFile(KAT + 'obrazy/logo-zebra.png')} style={{ height: 54, filter: 'brightness(0) invert(1)' }} />
      </div>
      <Tekst t={t} od={T(10, 'link')} x={X} y={735} w={540} size={30} waga={600}>
        Link masz w opisie ↓
      </Tekst>
    </AbsoluteFill>
  )
}

// ───────────────────────── dźwięk ─────────────────────────

const glosnoscMuzyki = (t: number, dane: Tc22Dane) => {
  const POD_GLOSEM = 0.3
  const PRZERWA = 0.62
  let g = PRZERWA
  for (const s of dane.sceny) {
    const od = s.tekstOd ?? s.od
    const doo = s.tekstDo ?? s.do
    const x = Math.min(k(t, od - 0.3, od), 1 - k(t, doo, doo + 0.4))
    g = Math.min(g, lerp(PRZERWA, POD_GLOSEM, x))
  }
  return g * k(t, 0, 0.8) * (1 - k(t, dane.koniec - 2.5, dane.koniec))
}

const Efekt: React.FC<{ plik: string; t: number; fps: number; glosnosc: number; dlugosc?: number }> = ({ plik, t, fps, glosnosc, dlugosc }) => (
  <Sequence from={Math.round(t * fps)} durationInFrames={dlugosc ? Math.round(dlugosc * fps) : undefined} layout="none">
    <Audio src={staticFile(KAT + 'dzwieki/' + plik)} volume={glosnosc} />
  </Sequence>
)

// ───────────────────────── całość ─────────────────────────

const useFont = () => {
  const [uchwyt] = useState(() => delayRender('Inter'))
  useEffect(() => {
    const fonty = [
      new FontFace('InterTC22', `url(${staticFile(KAT + 'fonty/inter-latin.woff2')}) format('woff2')`, {
        weight: '100 900',
        unicodeRange:
          'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD',
      }),
      new FontFace('InterTC22', `url(${staticFile(KAT + 'fonty/inter-latin-ext.woff2')}) format('woff2')`, {
        weight: '100 900',
        unicodeRange:
          'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF',
      }),
    ]
    Promise.all(fonty.map((f) => f.load()))
      .then((wczytane) => {
        wczytane.forEach((f) => document.fonts.add(f))
        continueRender(uchwyt)
      })
      .catch(() => continueRender(uchwyt))
  }, [uchwyt])
}

export const Tc22Produkt: React.FC<Tc22Props> = ({ dane, slowa, lektor, muzyka }) => {
  useFont()
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const t = frame / fps
  const T = (scena: number, slowo: string, n = 1) => {
    const lista = slowa.sceny[scena - 1].filter((w) => w.s === slowo)
    if (lista.length < n) throw new Error(`Brak słowa „${slowo}” (${n}) w scenie ${scena}`)
    return lista[n - 1].t
  }
  const sc = dane.sceny
  const SCENY: React.FC<ScenaProps>[] = [
    ScenaTelefon,
    ScenaPokaz,
    ScenaSkaner,
    ScenaSE55,
    ScenaDataWedge,
    ScenaWytrzymalosc,
    ScenaBateria,
    ScenaAkcesoria,
    ScenaKoniec,
  ]
  // scena 1 i 2 lektora to jedna scena obrazu (telefon)
  const zakresy: [number, number][] = [
    [0, sc[1].do],
    ...sc.slice(2).map((s): [number, number] => [s.od, s.do]),
  ]
  const czern = Math.max(1 - k(t, 0, 0.45), k(t, dane.koniec - 0.6, dane.koniec))
  const piki = [T(4, 'skaner') + 0.2, T(4, 'żółty') + 0.26, T(5, 'ręki') + 0.05, T(5, 'regału') + 0.1, T(6, 'kod') - 0.2, T(6, 'twojego') - 0.07, T(6, 'magazynowego') + 0.14]
  return (
    <AbsoluteFill style={{ backgroundColor: BG, fontFamily: FONT }}>
      {SCENY.map((S, i) => {
        const [od, doo] = zakresy[i]
        if (t < od - 0.4 || t > doo + 0.4) return null
        return <S key={i} t={t} od={od} doo={doo} T={T} />
      })}
      <AbsoluteFill style={{ backgroundColor: '#000', opacity: czern }} />
      {lektor && <Audio src={staticFile(lektor)} />}
      {muzyka && <Audio src={staticFile(muzyka)} volume={(f) => glosnoscMuzyki(f / fps, dane)} />}
      {piki.map((a, i) => (
        <Efekt key={`p${i}`} plik="pik.mp3" t={a} fps={fps} glosnosc={0.55} />
      ))}
      <Efekt plik="upadek.mp3" t={T(2, 'upadek') + 0.29 - 0.3} fps={fps} glosnosc={0.7} />
      <Efekt plik="upadek.mp3" t={T(7, 'posadzkę') - 0.3} fps={fps} glosnosc={0.85} />
      <Efekt plik="bateria.mp3" t={T(8, 'wymienna') + 0.85 - 0.3} fps={fps} glosnosc={0.8} />
      <Efekt plik="whoosh.mp3" t={sc[2].od - 0.35} fps={fps} glosnosc={0.32} dlugosc={1.2} />
      <Efekt plik="whoosh.mp3" t={sc[9].od - 0.4} fps={fps} glosnosc={0.25} dlugosc={1.2} />
    </AbsoluteFill>
  )
}
