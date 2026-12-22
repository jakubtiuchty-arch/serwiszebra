import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { continueRender, delayRender, staticFile } from 'remotion'
import { nowySwiat, rysuj, type Kadr, type Swiat, type Ustawienia } from '../hc100/silnik'
import { KAT } from '../hc100/wspolne'
import { dociski } from './dociski'
import { Drukarka, type Wersja } from './model'

export type Plan = { sw: Swiat; d: Drukarka; w: HTMLCanvasElement; wykonane?: boolean }
export type Poza = (d: Drukarka, t: number) => { kadr: Kadr; ust: Ustawienia }
const wspolne = new Map<string, Plan>()

/**
 * Wczytuje font i logo Zebry, potem buduje wspólny świat 3D z modelem. Bez argumentów: ZT411 dokładnie taki jak w filmie Media Out.
 * wersja = ZT411 albo ZT421, seria = model z częściami filmów serii (wałek, pokrętła, taśma barwiąca, tył ze złączami…).
 */
export const useZasoby = (wersja: Wersja = 'ZT510', seria = false): Plan | null => {
  const kl = `${wersja}|${seria ? 's' : ''}`
  const [gotowe, ustaw] = useState<Plan | null>(wspolne.get(kl) ?? null)
  const [uchwyt] = useState(() => delayRender(`${wersja}: zasoby`, { timeoutInMilliseconds: 120000 }))
  useEffect(() => {
    const font = (plik: string, zakres: string) => new FontFace('InterHC', `url(${staticFile(KAT + 'fonty/' + plik)}) format('woff2')`, { weight: '100 900', unicodeRange: zakres })
    const fonty = [
      font('inter-latin.woff2', 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD'),
      font('inter-latin-ext.woff2', 'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB'),
    ]
    const zebra = new Promise<HTMLImageElement>((ok, zle) => {
      const i = new Image()
      i.onload = () => ok(i)
      i.onerror = () => zle(new Error('brak logo Zebry'))
      i.src = staticFile(KAT + 'obrazy/logo-zebra.png')
    })
    Promise.all([zebra, ...fonty.map((f) => f.load())]).then(([z]) => {
      fonty.forEach((f) => document.fonts.add(f))
      let p = wspolne.get(kl)
      if (!p) {
        const sw = nowySwiat()
        const d = new Drukarka({ zebra: z as HTMLImageElement }, wersja, seria)
        sw.scena.add(d.g)
        p = { sw, d, w: document.createElement('canvas') }
        wspolne.set(kl, p)
      }
      ustaw(p)
      continueRender(uchwyt)
    })
  }, [uchwyt, kl, wersja, seria])
  return gotowe
}

/** w × h = rozmiar kadru w pikselach (domyślnie 1920 × 1080) */
export const Plotno: React.FC<{ plan: Plan; t: number; poza: Poza; przed?: (p: Plan) => void; probki?: number; migawka?: number; skala?: number; po?: (c: HTMLCanvasElement) => void; style?: React.CSSProperties; w?: number; h?: number }> = ({ plan: p, t, poza, przed, probki = 16, migawka = 0.55 / 60, skala = 1, po, style, w = 1920, h = 1080 }) => {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    if (!ref.current) return
    przed?.(p)
    rysuj(
      ref.current,
      p.sw,
      t,
      (tt) => {
        p.d.zeruj()
        dociski(p.d) // przełączniki docisku według zdjęcia producenta zamiast uproszczonych z model.ts
        return poza(p.d, tt)
      },
      { w: Math.round(w * skala), h: Math.round(h * skala), probki, migawka }
    )
    po?.(ref.current)
  })
  return <canvas ref={ref} style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, ...style }} />
}
