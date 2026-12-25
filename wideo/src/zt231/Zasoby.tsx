import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { continueRender, delayRender, staticFile } from 'remotion'
import { nowySwiat, rysuj, type Kadr, type Swiat, type Ustawienia } from '../hc100/silnik'
import { KAT } from '../hc100/wspolne'
import { Dodatki } from './dodatki'
import { Opcje } from './opcje'
import { OBRAZY_LCD } from './lcd200'
import { Drukarka, type Wersja } from './model'
import { wczytajOkna } from '../zd220/okna'

export type Plan = { sw: Swiat; d: Drukarka }
export type Poza = (d: Drukarka, t: number) => { kadr: Kadr; ust: Ustawienia }
const wspolne: Partial<Record<Wersja, Plan>> = {}

/** Wczytuje font i logo Zebry, potem buduje jeden wspólny świat 3D z modelem danej drukarki. okna = pliki okien programów (zd220/okna.ts), po przecinku. */
export const useZasoby = (wersja: Wersja = 'ZT231', okna = ''): Plan | null => {
  const [gotowe, ustaw] = useState<Plan | null>(wspolne[wersja] ?? null)
  const [uchwyt] = useState(() => delayRender('ZT231: zasoby', { timeoutInMilliseconds: 120000 }))
  useEffect(() => {
    const font = (plik: string, zakres: string) => new FontFace('InterHC', `url(${staticFile(KAT + 'fonty/' + plik)}) format('woff2')`, { weight: '100 900', unicodeRange: zakres })
    const fonty = [
      font('inter-latin.woff2', 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD'),
      font('inter-latin-ext.woff2', 'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB'),
    ]
    const obraz = (p: string) =>
      new Promise<HTMLImageElement>((ok, zle) => {
        const i = new Image()
        i.onload = () => ok(i)
        i.onerror = () => zle(new Error(`brak obrazu ${p}`))
        i.src = staticFile(KAT + 'obrazy/' + p)
      })
    const z200 = wersja === 'ZT220' || wersja === 'ZT230' // na pokrywie mają dawną głowę zebry w ramce
    Promise.all([...fonty.map((f) => f.load()), obraz('logo-zebra.png'), ...(z200 ? [obraz('zebra-dawna.png')] : [])]).then(async (w) => {
      if (okna) await wczytajOkna(okna.split(','))
      fonty.forEach((f) => document.fonts.add(f))
      OBRAZY_LCD.logo = w[2] as HTMLImageElement
      let p = wspolne[wersja]
      if (!p) {
        const sw = nowySwiat()
        const d = new Drukarka({ zebra: w[2] as HTMLImageElement, zebraDawna: w[3] as HTMLImageElement | undefined }, wersja)
        d.dod = new Dodatki(d)
        d.op = new Opcje(d)
        sw.scena.add(d.g)
        p = wspolne[wersja] = { sw, d }
      }
      ustaw(p)
      continueRender(uchwyt)
    })
  }, [uchwyt, wersja, okna])
  return gotowe
}

export const Plotno: React.FC<{ plan: Plan; t: number; poza: Poza; probki?: number; migawka?: number; skala?: number; w?: number; h?: number; style?: React.CSSProperties; po?: (c: HTMLCanvasElement) => void }> = ({
  plan: p,
  t,
  poza,
  probki = 16,
  migawka = 0.55 / 60,
  skala = 1,
  w = 1920,
  h = 1080,
  style,
  po,
}) => {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    if (!ref.current) return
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
