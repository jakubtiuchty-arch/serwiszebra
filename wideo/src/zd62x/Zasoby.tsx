import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { continueRender, delayRender, staticFile } from 'remotion'
import { nowySwiat, rysuj, type Kadr, type Swiat, type Ustawienia } from '../hc100/silnik'
import { KAT } from '../hc100/wspolne'
import { DrukarkaFilm } from './film'
import type { Uklad, Wersja } from './model'
import { wczytajOkna } from './okna'

export type Plan = { sw: Swiat; d: DrukarkaFilm; w: HTMLCanvasElement }
export type Poza = (d: DrukarkaFilm, t: number) => { kadr: Kadr; ust: Ustawienia }
const wspolne = new Map<string, Plan>()

/** Wczytuje font i logo Zebry, potem buduje wspólny świat 3D z modelem ZD620d, ZD620t, ZD621d albo ZD621t. okna = pliki okien programów (okna.ts), po przecinku. */
export const useZasoby = (wersja: Wersja = 'ZD621d', uklad?: Uklad, seria = false, okna = ''): Plan | null => {
  const kl = `${wersja}|${uklad ?? ''}|${seria ? 's' : ''}|${okna}`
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
    Promise.all([zebra, wczytajOkna(okna ? okna.split(',') : []), ...fonty.map((f) => f.load())]).then(([z]) => {
      fonty.forEach((f) => document.fonts.add(f))
      let p = wspolne.get(kl)
      if (!p) {
        const sw = nowySwiat()
        const d = new DrukarkaFilm({ zebra: z as HTMLImageElement }, wersja, uklad, seria)
        sw.scena.add(d.g)
        p = { sw, d, w: document.createElement('canvas') }
        wspolne.set(kl, p)
      }
      ustaw(p)
      continueRender(uchwyt)
    })
  }, [uchwyt, kl, wersja, uklad, seria, okna])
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
        return poza(p.d, tt)
      },
      { w: Math.round(w * skala), h: Math.round(h * skala), probki, migawka }
    )
    po?.(ref.current)
  })
  return <canvas ref={ref} style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, ...style }} />
}
