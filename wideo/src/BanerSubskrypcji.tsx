import React from 'react'
import { AbsoluteFill, Audio, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'

// Banerek „Subskrybuj + dzwonek” w lewym dolnym rogu, bez lektora:
// wjeżdża od dołu, kursor klika „Subskrybuj” (→ „Subskrybujesz”), potem dzwonek (→ pełny, kołysze się), znika.
// Długość = długość Sequence, w której jest osadzony (zwykle 4–5 s).

const KANAL = 'TAKMA'
const KANAL2 = 'Autoryzowany Serwis Zebra'

const Dzwonek: React.FC<{ pelny: boolean; obrot: number }> = ({ pelny, obrot }) => (
  <svg viewBox="0 0 24 24" width="46" height="46" style={{ transform: `rotate(${obrot}deg)`, transformOrigin: '50% 10%' }}>
    <path
      d="M12 22a2.2 2.2 0 0 0 2.2-2.2h-4.4A2.2 2.2 0 0 0 12 22Zm7-6V11a7 7 0 0 0-5.5-6.8V3.5a1.5 1.5 0 0 0-3 0v.7A7 7 0 0 0 5 11v5l-2 2v1h18v-1l-2-2Z"
      fill={pelny ? '#0f0f0f' : 'none'}
      stroke="#0f0f0f"
      strokeWidth={pelny ? 0 : 1.8}
      strokeLinejoin="round"
    />
  </svg>
)

const Kursor: React.FC = () => (
  <svg viewBox="0 0 24 24" width="54" height="54">
    <path d="M4 2.5 19.5 13l-7 1.3 4 7.2-3 1.6-4-7.3L4.2 20.5Z" fill="#fff" stroke="#0f0f0f" strokeWidth="1.6" strokeLinejoin="round" />
  </svg>
)

// Głośność efektów pod lektorem (−14 LUFS): kliknięcie słychać, dzwonek nie zagłusza mowy
const GLOSNOSC_KLIKU = 0.6
const GLOSNOSC_DZWONKA = 0.35

export const BanerSubskrypcji: React.FC<{ logo: string; dzwieki?: { klik: string; dzwonek: string } }> = ({ logo, dzwieki }) => {
  const f = useCurrentFrame()
  const { fps, durationInFrames: d } = useVideoConfig() as { fps: number; durationInFrames: number }
  const wjazd = spring({ frame: f, fps, config: { damping: 16 } })
  const wyjazd = interpolate(f, [d - 14, d - 2], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  const y = (1 - wjazd) * 220 + wyjazd * 220

  // pozycje w banerze (px od lewego górnego rogu banera)
  const SUB = { x: 545, y: 62 }
  const DZW = { x: 740, y: 62 }
  const START = { x: 880, y: 175 }
  const t1 = Math.round(fps * 0.4), t2 = Math.round(fps * 1.3) // ruch do „Subskrybuj”
  const k1 = Math.round(fps * 1.45) // klik
  const t3 = Math.round(fps * 1.9), t4 = Math.round(fps * 2.6) // ruch do dzwonka
  const k2 = Math.round(fps * 2.75) // klik
  const kx = interpolate(f, [t1, t2, t3, t4], [START.x, SUB.x, SUB.x, DZW.x], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  const ky = interpolate(f, [t1, t2, t3, t4], [START.y, SUB.y, SUB.y, DZW.y], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  const subskrybujesz = f >= k1
  const dzwonekPelny = f >= k2
  const wcisk = (k: number) => interpolate(f, [k - 3, k, k + 4], [1, 0.9, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  const obrot = dzwonekPelny ? Math.sin((f - k2) / 2.2) * 18 * Math.max(0, 1 - (f - k2) / (fps * 0.9)) : 0

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {dzwieki && (
        <>
          {/* wciśnięcie myszy w nagraniu zaczyna się od razu — 2 klatki przed najniższym „wciskiem” przycisku */}
          <Sequence from={k1 - 2} durationInFrames={Math.round(fps * 0.4)} name="klik: Subskrybuj">
            <Audio src={dzwieki.klik} volume={GLOSNOSC_KLIKU} />
          </Sequence>
          <Sequence from={k2 - 2} durationInFrames={Math.round(fps * 0.4)} name="klik: dzwonek">
            <Audio src={dzwieki.klik} volume={GLOSNOSC_KLIKU} />
          </Sequence>
          <Sequence from={k2} durationInFrames={Math.round(fps * 1.5)} name="dzwonek">
            <Audio src={dzwieki.dzwonek} volume={GLOSNOSC_DZWONKA} />
          </Sequence>
        </>
      )}
      <div
        style={{
          position: 'absolute', left: 96, top: 850, width: 820, height: 124, transform: `translateY(${y}px)`,
          background: '#ffffff', borderRadius: 62, boxShadow: '0 18px 50px rgba(0,0,0,0.45)',
          display: 'flex', alignItems: 'center', padding: '0 28px 0 18px', gap: 18,
          fontFamily: 'Inter, Helvetica, Arial, sans-serif',
        }}
      >
        <div style={{ width: 88, height: 88, borderRadius: '50%', background: '#fff', border: '3px solid #e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <Img src={logo} style={{ width: 70, height: 70, objectFit: 'contain' }} />
        </div>
        <div style={{ width: 300, color: '#0f0f0f', lineHeight: 1.15 }}>
          <div style={{ fontSize: 30, fontWeight: 800 }}>{KANAL}</div>
          <div style={{ fontSize: 21, fontWeight: 600, color: '#606060' }}>{KANAL2}</div>
        </div>
        <div
          style={{
            position: 'absolute', left: SUB.x - 112, top: SUB.y - 32, width: 224, height: 64, borderRadius: 32,
            background: subskrybujesz ? '#e5e5e5' : '#cc0000', color: subskrybujesz ? '#0f0f0f' : '#fff',
            fontSize: subskrybujesz ? 21 : 24, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center',
            transform: `scale(${wcisk(k1)})`, letterSpacing: 0.3,
          }}
        >
          {subskrybujesz ? 'SUBSKRYBUJESZ' : 'SUBSKRYBUJ'}
        </div>
        <div
          style={{
            position: 'absolute', left: DZW.x - 34, top: DZW.y - 34, width: 68, height: 68, borderRadius: '50%',
            background: '#f2f2f2', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${wcisk(k2)})`,
          }}
        >
          <Dzwonek pelny={dzwonekPelny} obrot={obrot} />
        </div>
        <div style={{ position: 'absolute', left: kx - 10, top: ky - 6, opacity: interpolate(f, [t1 - 4, t1], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) }}>
          <Kursor />
        </div>
      </div>
    </AbsoluteFill>
  )
}

export const banerLogo = (katalog: string) => staticFile(`${katalog}/plansze/logo-takma.png`)
