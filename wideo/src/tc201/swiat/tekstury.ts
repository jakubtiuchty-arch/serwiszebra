import * as THREE from 'three'

// Tekstury rysowane w kodzie (bez plików i sieci), deterministyczne — każda klatka renderu wygląda tak samo.

export const losowe = (ziarno: number) => {
  let s = ziarno % 2147483647
  if (s <= 0) s += 2147483646
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

const plotno = (w: number, h: number) => {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return { c, g: c.getContext('2d')! }
}

const tekstura = (c: HTMLCanvasElement, powtorz?: [number, number]) => {
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  if (powtorz) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.repeat.set(...powtorz)
  }
  return t
}

const kodKreskowy = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, los: () => number) => {
  g.fillStyle = '#fff'
  g.fillRect(x, y, w, h)
  let px = x + 6
  g.fillStyle = '#111'
  while (px < x + w - 8) {
    const sz = 1 + Math.floor(los() * 3.2)
    if (los() > 0.42) g.fillRect(px, y + 4, sz, h - 14)
    px += sz + 1 + Math.floor(los() * 2)
  }
  g.fillRect(x + 6, y + h - 8, w * 0.5, 3)
}

// Karton: tektura, taśma, etykieta wysyłkowa z kodem kreskowym
export const teksturaKartonu = (ziarno = 3) => {
  const los = losowe(ziarno)
  const { c, g } = plotno(512, 512)
  g.fillStyle = '#b48857'
  g.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = los() > 0.5 ? `rgba(90,60,30,${0.05 + los() * 0.07})` : `rgba(230,200,160,${0.04 + los() * 0.06})`
    g.fillRect(los() * 512, los() * 512, 1 + los() * 18, 1)
  }
  const kr = g.createRadialGradient(256, 256, 120, 256, 256, 380)
  kr.addColorStop(0, 'rgba(0,0,0,0)')
  kr.addColorStop(1, 'rgba(40,20,0,0.35)')
  g.fillStyle = kr
  g.fillRect(0, 0, 512, 512)
  // taśma
  g.fillStyle = 'rgba(205,165,105,0.75)'
  g.fillRect(222, 0, 68, 512)
  g.fillStyle = 'rgba(255,240,210,0.18)'
  g.fillRect(232, 0, 6, 512)
  // etykieta
  g.fillStyle = '#f3f1ea'
  g.fillRect(300, 300, 176, 150)
  g.fillStyle = '#222'
  for (let i = 0; i < 4; i++) g.fillRect(314, 314 + i * 13, 70 + los() * 80, 6)
  kodKreskowy(g, 310, 372, 156, 66, los)
  return tekstura(c)
}

// Beton posadzki: plamy, ziarno, dylatacje
export const teksturaBetonu = (ziarno = 11, powtorz: [number, number] = [6, 30]) => {
  const los = losowe(ziarno)
  const { c, g } = plotno(1024, 1024)
  g.fillStyle = '#76787a'
  g.fillRect(0, 0, 1024, 1024)
  for (let i = 0; i < 260; i++) {
    const x = los() * 1024
    const y = los() * 1024
    const r = 30 + los() * 160
    const gr = g.createRadialGradient(x, y, 0, x, y, r)
    const ciemna = los() > 0.45
    gr.addColorStop(0, ciemna ? `rgba(40,40,42,${0.08 + los() * 0.12})` : `rgba(160,160,158,${0.05 + los() * 0.08})`)
    gr.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = gr
    g.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  for (let i = 0; i < 14000; i++) {
    const v = Math.floor(70 + los() * 90)
    g.fillStyle = `rgba(${v},${v},${v},0.16)`
    g.fillRect(los() * 1024, los() * 1024, 1.5, 1.5)
  }
  // ślady opon wózków
  for (let i = 0; i < 8; i++) {
    g.strokeStyle = `rgba(30,30,30,${0.05 + los() * 0.06})`
    g.lineWidth = 10 + los() * 14
    g.beginPath()
    const x0 = los() * 1024
    g.moveTo(x0, 0)
    g.bezierCurveTo(x0 + (los() - 0.5) * 300, 340, x0 + (los() - 0.5) * 300, 680, x0 + (los() - 0.5) * 200, 1024)
    g.stroke()
  }
  g.fillStyle = 'rgba(25,25,25,0.55)'
  g.fillRect(0, 0, 1024, 3)
  g.fillRect(0, 0, 3, 1024)
  return tekstura(c, powtorz)
}

// Asfalt na zewnątrz rampy
export const teksturaAsfaltu = (ziarno = 21) => {
  const los = losowe(ziarno)
  const { c, g } = plotno(1024, 1024)
  g.fillStyle = '#2a2c2f'
  g.fillRect(0, 0, 1024, 1024)
  for (let i = 0; i < 30000; i++) {
    const v = Math.floor(20 + los() * 70)
    g.fillStyle = `rgba(${v},${v},${v + 3},0.35)`
    g.fillRect(los() * 1024, los() * 1024, 2, 2)
  }
  for (let i = 0; i < 60; i++) {
    const x = los() * 1024
    const y = los() * 1024
    const r = 60 + los() * 180
    const gr = g.createRadialGradient(x, y, 0, x, y, r)
    gr.addColorStop(0, `rgba(8,8,10,${0.2 + los() * 0.25})`)
    gr.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = gr
    g.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  return tekstura(c, [4, 4])
}

// Opakowanie towaru w sklepie: kolor z instancji mnoży jasne pola, etykieta i napisy zostają ciemniejsze
export const teksturaTowaru = (ziarno = 31) => {
  const los = losowe(ziarno)
  const { c, g } = plotno(256, 256)
  g.fillStyle = '#ffffff'
  g.fillRect(0, 0, 256, 256)
  g.fillStyle = '#d9d9d9'
  g.fillRect(0, 150, 256, 60)
  g.fillStyle = '#9a9a9a'
  g.fillRect(20, 30, 140, 22)
  g.fillRect(20, 62, 90, 12)
  g.fillStyle = '#5a5a5a'
  for (let i = 0; i < 3; i++) g.fillRect(24, 160 + i * 14, 60 + los() * 120, 7)
  g.beginPath()
  g.fillStyle = '#efefef'
  g.arc(196, 84, 34, 0, Math.PI * 2)
  g.fill()
  return tekstura(c)
}

// Etykieta lokalizacji regału / cenówka: żółte pole z kodem
export const teksturaEtykiety = (napis: string, ziarno = 41) => {
  const los = losowe(ziarno)
  const { c, g } = plotno(512, 160)
  g.fillStyle = '#f5d33c'
  g.fillRect(0, 0, 512, 160)
  g.fillStyle = '#111'
  g.font = 'bold 54px Helvetica, Arial, sans-serif'
  g.fillText(napis, 20, 70)
  kodKreskowy(g, 260, 18, 236, 124, los)
  return tekstura(c)
}

// Duża etykieta kartonu, w którą trafia skaner (kod EAN-13)
export const teksturaEtykietyCelu = (ziarno = 51) => {
  const los = losowe(ziarno)
  const { c, g } = plotno(512, 384)
  g.fillStyle = '#f4f2ec'
  g.fillRect(0, 0, 512, 384)
  g.fillStyle = '#111'
  g.font = 'bold 40px Helvetica, Arial, sans-serif'
  g.fillText('PALETA 07-14-C', 26, 58)
  g.font = '28px Helvetica, Arial, sans-serif'
  g.fillText('Regał 14 · poziom 6', 26, 100)
  kodKreskowy(g, 26, 130, 460, 190, los)
  g.font = 'bold 30px Helvetica, Arial, sans-serif'
  g.fillText('5 901234 123457', 120, 360)
  return tekstura(c)
}
