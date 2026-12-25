import { IKONY_LCD } from './ikonyLcd'
import { plotno } from './model'

// Jednobarwny wyświetlacz ZT230: dwa wiersze pisma o stałej szerokości, linia i pasek z ikoną na dole
// (układ z rysunków „PRINTER READY”, „LCD CONTRAST” w instrukcji serii ZT200).

export type StanLcd = {
  a?: string // górny wiersz
  b?: string // dolny wiersz
  strzalki?: boolean // ▼ ▲ po bokach dolnego wiersza (zmiana wartości)
  lewy?: string // napis nad lewym przyciskiem wyboru; domyślnie ikona domku
  prawy?: string // napis nad prawym przyciskiem wyboru
  menu?: number // ekran HOME MENU z sześcioma ikonami; liczba = zaznaczona pozycja (MENU_LCD)
  logo?: boolean // ekran startowy z logo Zebry
  gubi?: [number, number, number, number][] // uszkodzony ekran: prostokąty (x0, y0, x1, y1 w jednostkach rysunku), w których punkty zniknęły
  blady?: number // 0..1: jak bardzo zbladły ciemne punkty (zły kontrast)
  ramka?: [string, string] // dwa wiersze w zaokrąglonej ramce: komunikat błędu albo krok kalibracji (wtedy a = nagłówek nad ramką)
}
export const LCD_W = 508
export const LCD_H = 314
/** kolejność ikon w HOME MENU: górny rząd, dolny rząd */
export const MENU_LCD = ['SETTINGS', 'TOOLS', 'NETWORK', 'LANGUAGE', 'SENSORS', 'PORTS'] as const
/** środek ikony w jednostkach rysunku ekranu */
export const ikonaLcd = (i: number): [number, number] => [[126, 254, 381][i % 3], i < 3 ? 95 : 180]
/** logo na ekran startowy; ustawia Zasoby.tsx po wczytaniu obrazów */
export const OBRAZY_LCD: { logo?: HTMLImageElement } = {}

const INK_LCD = '#1B2119'
const mieszLcd = (x: number) => `rgb(${[[27, 187], [33, 196], [25, 179]].map(([a, b]) => Math.round(a + (b - a) * x)).join(',')})`

/** SK = piksele płótna na jednostkę rysunku */
export const rysujLcd = (s: StanLcd, SK = 2) => {
  const k = plotno(LCD_W * SK, LCD_H * SK)
  const c = k.getContext('2d')!
  c.scale(SK, SK)
  const tlo = c.createLinearGradient(0, 0, LCD_W, LCD_H)
  tlo.addColorStop(0, '#C3CBBB')
  tlo.addColorStop(1, '#B2BBAA')
  c.fillStyle = tlo
  c.fillRect(0, 0, LCD_W, LCD_H)
  c.fillStyle = c.strokeStyle = s.blady ? mieszLcd(s.blady) : INK_LCD
  c.textAlign = 'center'
  c.textBaseline = 'alphabetic'
  const wiersz = (t: string, y: number, maks = 24.6) => {
    // pismo o stałej szerokości znaku, jak na wyświetlaczu
    const n = [...t].length
    const w = Math.min(maks, (LCD_W - 40) / n)
    c.font = `600 ${w * 1.6}px Menlo, monospace`
    ;[...t].forEach((z, i) => c.fillText(z, LCD_W / 2 + (i - (n - 1) / 2) * w, y))
  }
  const punkty = (n: string, x: number, y: number, r: number, odwr = false) => {
    const { w, r: W } = IKONY_LCD[n]
    W.forEach((h, j) => {
      const b = parseInt(h, 16)
      for (let i = 0; i < w; i++) if (((b >> (w - 1 - i)) & 1) !== (odwr ? 1 : 0)) c.fillRect(x + i * r, y + j * r, r + 0.25, r + 0.25)
    })
  }
  if (s.logo) {
    const im = OBRAZY_LCD.logo
    if (im) {
      // ciemne punkty logo w kolorze punktów ekranu
      const [w, h] = [300, (300 * im.height) / im.width]
      const q = plotno(Math.round(w * SK), Math.round(h * SK))
      const e = q.getContext('2d')!
      e.drawImage(im, 0, 0, q.width, q.height)
      e.globalCompositeOperation = 'source-in'
      e.fillStyle = INK_LCD
      e.fillRect(0, 0, q.width, q.height)
      c.drawImage(q, (LCD_W - w) / 2, (LCD_H - h) / 2, w, h)
    }
    return k
  }
  if (s.menu !== undefined) {
    const R = 2.153
    wiersz('HOME MENU', 38, 18)
    MENU_LCD.forEach((n, i) => {
      const [x, y] = ikonaLcd(i)
      const a = 17 * R
      const zazn = i === s.menu
      c.lineWidth = 2 * R
      c.strokeRect(x - a + R, y - a + R, 2 * a - 2 * R, 2 * a - 2 * R)
      punkty(n, x - 15.5 * R, y - 15 * R, R, zazn)
    })
    c.fillRect(12, 236, LCD_W - 24, 5)
    punkty('WYJSCIE', 17, 252, R)
    const nz = MENU_LCD[s.menu]
    const w = nz.length * 18 + 18
    c.fillRect(254 - w / 2, 250, w, 42)
    c.save()
    c.fillStyle = '#BBC4B3'
    c.font = '700 28px Menlo, monospace'
    ;[...nz].forEach((z, i) => c.fillText(z, 254 + (i - (nz.length - 1) / 2) * 18, 281))
    c.restore()
    return k
  }
  if (s.ramka) {
    // z nagłówkiem (kalibracja) ramka stoi niżej i jest mniejsza, bez nagłówka (błąd) na środku
    const [y0, h, r, w] = s.a ? [114, 98, 24, 21.5] : [66, 122, 28, 26.5]
    if (s.a) wiersz(s.a, 82)
    c.lineWidth = 3.2
    c.beginPath()
    c.roundRect(26, y0, LCD_W - 52, h, r)
    c.stroke()
    // oba wiersze tym samym pismem, najdłuższy mieści się w ramce z zapasem
    const zn = Math.min(w, (LCD_W - 84) / Math.max(...s.ramka.map((x) => [...x].length)))
    wiersz(s.ramka[0], y0 + h * 0.44, zn)
    wiersz(s.ramka[1], y0 + h * 0.83, zn)
  } else {
    wiersz(s.a ?? 'PRINTER READY', 92)
    wiersz(s.b ?? 'V72.20.25Z', 178)
  }
  if (s.strzalki)
    for (const [x, zn] of [[24, 1], [LCD_W - 24, -1]]) {
      c.beginPath()
      c.moveTo(x - 12, 166 - 12 * zn)
      c.lineTo(x + 12, 166 - 12 * zn)
      c.lineTo(x, 166 + 13 * zn)
      c.fill()
    }
  c.lineWidth = 3.2
  c.beginPath()
  c.moveTo(12, 238)
  c.lineTo(LCD_W - 12, 238)
  c.stroke()
  if (s.lewy) {
    c.textAlign = 'left'
    c.font = '600 32px Menlo, monospace'
    c.fillText(s.lewy, 20, 286)
  } else {
    // domek
    c.beginPath()
    c.moveTo(34, 268)
    c.lineTo(62, 246)
    c.lineTo(90, 268)
    c.lineTo(81, 268)
    c.lineTo(81, 294)
    c.lineTo(67, 294)
    c.lineTo(67, 277)
    c.lineTo(57, 277)
    c.lineTo(57, 294)
    c.lineTo(43, 294)
    c.lineTo(43, 268)
    c.fill()
  }
  if (s.prawy) {
    c.textAlign = 'right'
    c.font = '600 32px Menlo, monospace'
    c.fillText(s.prawy, LCD_W - 20, 286)
  }
  if (s.gubi) {
    c.fillStyle = tlo
    for (const [x0, y0, x1, y1] of s.gubi) c.fillRect(x0, y0, x1 - x0, y1 - y0)
  }
  return k
}
