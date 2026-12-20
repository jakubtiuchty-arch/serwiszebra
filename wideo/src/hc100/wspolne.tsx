import React from 'react'
import { Audio, Easing, Sequence, staticFile } from 'remotion'
import { POMARANCZ, S_PANEL, naProfilu, type Drukarka } from './model'
import type { Kadr, Ustawienia, V3 } from './silnik'

// Wspólne narzędzia filmów o drukarkach opasek (serwis-hc100 i seria opaski-*): krzywe, kamera, napis, dźwięk.

export const KAT = 'serwis-hc100/'
export const TLO = '#E4E9EC'
export const STOL = '#55616D' // ciemny blat: biała opaska musi się odcinać
export const TUSZ = '#13202B'
export const SZARY = '#5B6873'
export const FONT = 'InterHC, Inter, Helvetica, Arial, sans-serif'

// ───────────────────────── czas i krzywe ─────────────────────────

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x))
export const lerp = (a: number, b: number, x: number) => a + (b - a) * x
export type E = (x: number) => number
export const IO = Easing.inOut(Easing.cubic)
export const OUT = Easing.out(Easing.poly(4))
export const IN = Easing.in(Easing.poly(3))
export const k = (t: number, a: number, b: number, e: E = IO) => e(clamp01((t - a) / (b - a)))
export const impuls = (t: number, a: number, d = 0.3) => (t < a || t > a + d ? 0 : Math.sin((Math.PI * (t - a)) / d))
export const drga = (t: number, a: number, f = 9, tl = 7) => (t < a ? 0 : Math.sin((t - a) * 2 * Math.PI * f) * Math.exp(-(t - a) * tl))
/** miganie ok. 1,4 razy na sekundę, od chwili t0, z miękkimi zboczami */
export const miga = (t: number, t0: number, okres = 0.72) => {
  const f = (((t - t0) % okres) + okres) % okres
  return Math.min(k(f, 0, 0.05), 1 - k(f, okres * 0.55, okres * 0.55 + 0.08))
}

// kamera na orbicie: az = kąt od przodu w stronę +x, el = wysokość, d = odległość od celu
export type Klucz = { t: number; az: number; el: number; d: number; cel: V3; fov?: number; so?: number; dy?: number; e?: E }
export const PAN = naProfilu(S_PANEL)
export const P_EL = (Math.atan2(PAN.ny, PAN.nz) * 180) / Math.PI
export const P_CEL: V3 = [0, PAN.y, PAN.z]
export const kamera = (t: number, kl: Klucz[], dryf = 1): Kadr => {
  let i = 0
  while (i < kl.length - 1 && t >= kl[i + 1].t) i++
  const a = kl[i]
  const b = kl[Math.min(i + 1, kl.length - 1)]
  const x = a === b ? 0 : k(t, a.t, b.t, b.e ?? IO)
  const az = ((lerp(a.az, b.az, x) + 0.55 * dryf * Math.sin(t * 0.55)) * Math.PI) / 180
  const el = ((lerp(a.el, b.el, x) + 0.35 * dryf * Math.sin(t * 0.43 + 1)) * Math.PI) / 180
  const d = Math.exp(lerp(Math.log(a.d), Math.log(b.d), x)) * (1 - 0.006 * dryf * Math.sin(t * 0.37))
  const cel = [0, 1, 2].map((j) => lerp(a.cel[j], b.cel[j], x)) as V3
  return {
    poz: [cel[0] + d * Math.sin(az) * Math.cos(el), cel[1] + d * Math.sin(el), cel[2] + d * Math.cos(az) * Math.cos(el)],
    cel,
    fov: lerp(a.fov ?? 26, b.fov ?? 26, x),
    soczewka: lerp(a.so ?? 0, b.so ?? 0, x),
    dy: lerp(a.dy ?? 0.11, b.dy ?? 0.11, x),
  }
}

export type Tf = (scena: number, slowo: string, n?: number) => number
export type Ujecie = { od: number; poza: (d: Drukarka, t: number) => { kadr: Kadr; ust: Ustawienia }; wejscie?: { kolor: string; z?: [number, number, number] } }

export const LEWE: V3 = [-20, 46, 36]
export const PRAWE: V3 = [18, 46, 38]
export const ust = (p: Partial<Ustawienia> = {}): Ustawienia => ({ tlo: TLO, klucz: PRAWE, ...p })
export const zgas = { kolor: POMARANCZ, moc: 0 }

// ───────────────────────── napisy ─────────────────────────

export type Grupa = { tx: string | ((t: number) => string); od: number }
export type Linia = { czl?: boolean; od: number; doo: number; y?: number; x?: number; rozm?: number; grupy: Grupa[]; b?: 1; halo?: string }

/** Jedna linia: wszystkie słowa mają od razu ostateczne miejsce, kolejne grupy wyostrzają się na swoim słowie. */
export const Napis: React.FC<{ l: Linia; t: number }> = ({ l, t }) => {
  if (t < l.od - 0.02 || t > l.doo + 0.2) return null
  const wy = k(t, l.doo - 0.02, l.doo + 0.14, IN)
  return (
    <div
      style={{
        position: 'absolute',
        left: (l.x ?? 960) - 900,
        width: 1800,
        top: l.y ?? 78,
        textAlign: 'center',
        fontFamily: FONT,
        fontSize: l.rozm ?? 72,
        fontWeight: 600,
        letterSpacing: '-0.022em',
        lineHeight: 1.2,
        color: l.b ? '#FFFFFF' : TUSZ,
        textShadow: l.halo ? `0 0 10px ${l.halo}, 0 0 22px ${l.halo}, 0 0 22px ${l.halo}, 0 0 44px ${l.halo}` : undefined,
        whiteSpace: 'pre',
        opacity: 1 - wy,
        transform: `translateY(${-14 * wy}px)`,
      }}
    >
      {l.grupy.map((g, i) => {
        const x = k(t, g.od - 0.04, g.od + 0.2, OUT)
        return (
          <span
            key={i}
            style={{
              display: 'inline-block',
              opacity: t < g.od - 0.04 ? 0 : lerp(0.35, 1, x),
              transform: `translateY(${(1 - x) * 16}px)`,
              filter: x < 1 ? `blur(${(1 - x) * 5}px)` : undefined,
              color: undefined,
            }}
          >
            {typeof g.tx === 'function' ? g.tx(t) : g.tx}
          </span>
        )
      })}
    </div>
  )
}

// ───────────────────────── dźwięk ─────────────────────────

/** atak = gdzie w pliku jest uderzenie; ma trafić dokładnie w chwilę t */
export const Dz: React.FC<{ plik: string; t: number; atak: number; g: number; fps: number; dl?: number; od?: number; tempo?: number; kat?: string; gl?: (t: number) => number }> = ({ plik, t, atak, g, fps, dl, od = 0, tempo = 1, kat = KAT + 'dzwieki/', gl }) => {
  const start = t - (atak - od) / tempo
  const przyciecie = Math.max(0, -start) + 0
  return (
    <Sequence from={Math.round(Math.max(0, start) * fps)} durationInFrames={dl ? Math.round(dl * fps) : undefined} layout="none">
      <Audio src={staticFile(kat + plik)} startFrom={Math.round((od + przyciecie) * fps)} volume={gl ? (f) => g * gl(Math.max(0, start) + f / fps) : g} playbackRate={tempo} />
    </Sequence>
  )
}
