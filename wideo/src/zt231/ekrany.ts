// Ekran dotykowy ZT231 narysowany od nowa w kodzie (480 × 800) według zrzutów z instrukcji Zebry: kolory, układ i nazwy pozycji
// są takie jak w drukarce (menu po angielsku), bez kopiowania grafik producenta.

export const EK_W = 480
export const EK_H = 800
const CIEMNY = '#2D2D2D'
const CIEMNY2 = '#262626'
export const NIEB = '#007CB0'
export const ZOLTY_UI = '#FFD500'
export const CZERW_UI = '#D7141A'
const F = (w: number, s: number) => `${w} ${s}px InterHC, Inter, Arial, sans-serif`

export type StanEkranu =
  | { e: 'home'; stan: 'idle' | 'out' }
  | { e: 'typ'; wybor: 0 | 1 | 2 }
  | { e: 'menu'; sensory?: boolean; traf?: number }
  | { e: 'kal'; traf?: boolean }
  | { e: 'krok'; n: number }
  | { e: 'koniec' }
  | { e: 'temp'; v: number; traf?: -1 | 1 }
  // alert nad ekranem głównym: tło w kolorze stanu, od góry ciemny panel z tytułem i dwoma przyciskami
  | { e: 'alert'; tyt: string; l: string[]; kol: 'r' | 'y' }
  | { e: 'info'; ip: string; kol?: 'n' | 'r' }
  | { e: 'logo'; p: number }
  // zwykłe menu: karta = która zakładka jest żółta (0 system, 1 sieć, 2 druk, 3 RFID, 4 pliki); pozycja: [nazwa, 0 nagłówek | 1 ustawienie, wartość]
  | { e: 'lista'; karta: number; nag: string; poz: [string, 0 | 1, string?][]; traf?: number }
  | { e: 'wybor'; karta: number; nag: string; nazwa: string; op: string[]; wyb: number; traf?: number }
  | { e: 'liczba'; karta: number; nag: string; nazwa: string; v: number; min: number; max: number; d?: number; traf?: -1 | 1 }
  | { e: 'adres'; nazwa: string; v: string; traf?: string }
  | { e: 'reset'; traf?: 0 | 1 }
  | { e: 'rfidkal'; stan: 'start' | 'trwa' | 'ok'; traf?: boolean }
  | { e: 'rfidtest'; odczyt?: boolean; zapis?: boolean; traf?: boolean }
export const klucz = (s: StanEkranu) => JSON.stringify(s)

type C = CanvasRenderingContext2D
const prost = (c: C, x: number, y: number, w: number, h: number, kol: string, r = 0) => {
  c.fillStyle = kol
  c.beginPath()
  if (r) c.roundRect(x, y, w, h, r)
  else c.rect(x, y, w, h)
  c.fill()
}
const tekst = (c: C, t: string, x: number, y: number, s: number, w = 600, kol = '#FFFFFF', al: CanvasTextAlign = 'center') => {
  c.font = F(w, s)
  c.fillStyle = kol
  c.textAlign = al
  c.textBaseline = 'alphabetic'
  c.fillText(t, x, y)
}

// ── ikony
const zebatka = (c: C, x: number, y: number, r: number, kol: string, otw: string) => {
  c.fillStyle = kol
  c.beginPath()
  for (let i = 0; i < 16; i++) {
    const a0 = ((i - 0.5) / 16) * Math.PI * 2
    const a1 = ((i + 0.5) / 16) * Math.PI * 2
    const rr = i % 2 ? r * 0.76 : r
    c.lineTo(x + rr * Math.cos(a0), y + rr * Math.sin(a0))
    c.lineTo(x + rr * Math.cos(a1), y + rr * Math.sin(a1))
  }
  c.closePath()
  c.fill()
  c.fillStyle = otw
  c.beginPath()
  c.arc(x, y, r * 0.36, 0, 7)
  c.fill()
}
const siec = (c: C, x: number, y: number, s: number, kol: string) => {
  prost(c, x - 0.2 * s, y - 0.62 * s, 0.4 * s, 0.4 * s, kol, 0.06 * s)
  prost(c, x - 0.68 * s, y + 0.22 * s, 0.4 * s, 0.4 * s, kol, 0.06 * s)
  prost(c, x + 0.28 * s, y + 0.22 * s, 0.4 * s, 0.4 * s, kol, 0.06 * s)
  prost(c, x - 0.2 * s, y + 0.22 * s, 0.4 * s, 0.4 * s, kol, 0.06 * s)
  prost(c, x - 0.04 * s, y - 0.3 * s, 0.08 * s, 0.6 * s, kol)
  prost(c, x - 0.52 * s, y - 0.02 * s, 1.04 * s, 0.08 * s, kol)
  prost(c, x - 0.52 * s, y - 0.02 * s, 0.08 * s, 0.3 * s, kol)
  prost(c, x + 0.44 * s, y - 0.02 * s, 0.08 * s, 0.3 * s, kol)
}
const drukarka = (c: C, x: number, y: number, s: number, kol: string, tlo: string) => {
  prost(c, x - 0.42 * s, y - 0.66 * s, 0.84 * s, 0.4 * s, kol, 0.08 * s)
  prost(c, x - 0.32 * s, y - 0.56 * s, 0.64 * s, 0.36 * s, tlo)
  prost(c, x - 0.64 * s, y - 0.24 * s, 1.28 * s, 0.62 * s, kol, 0.12 * s)
  prost(c, x - 0.46 * s, y - 0.1 * s, 0.92 * s, 0.1 * s, tlo)
  prost(c, x - 0.46 * s, y + 0.12 * s, 0.92 * s, 0.5 * s, tlo)
  prost(c, x - 0.36 * s, y + 0.18 * s, 0.72 * s, 0.48 * s, kol, 0.04 * s)
  prost(c, x - 0.24 * s, y + 0.28 * s, 0.48 * s, 0.07 * s, tlo)
  prost(c, x - 0.24 * s, y + 0.44 * s, 0.34 * s, 0.07 * s, tlo)
}
const fala = (c: C, x: number, y: number, s: number, kol: string) => {
  c.strokeStyle = kol
  c.lineWidth = 0.1 * s
  for (const r of [0.28, 0.46, 0.64]) {
    c.beginPath()
    c.arc(x, y, r * s, -Math.PI * 0.82, -Math.PI * 0.18)
    c.stroke()
    c.beginPath()
    c.arc(x, y, r * s, Math.PI * 0.18, Math.PI * 0.82)
    c.stroke()
  }
  prost(c, x - 0.72 * s, y - 0.05 * s, 1.44 * s, 0.1 * s, kol)
  prost(c, x - 0.12 * s, y - 0.12 * s, 0.24 * s, 0.24 * s, kol)
}
const folder = (c: C, x: number, y: number, s: number, kol: string) => {
  prost(c, x - 0.62 * s, y - 0.5 * s, 0.5 * s, 0.3 * s, kol, 0.08 * s)
  prost(c, x - 0.62 * s, y - 0.34 * s, 1.24 * s, 0.86 * s, kol, 0.08 * s)
}
const strzalka = (c: C, x: number, y: number, s: number, kol: string) => {
  c.strokeStyle = kol
  c.lineWidth = 4.5
  c.lineCap = 'round'
  c.lineJoin = 'round'
  c.beginPath()
  c.moveTo(x + s, y)
  c.lineTo(x - s, y)
  c.moveTo(x - 0.2 * s, y - 0.8 * s)
  c.lineTo(x - s, y)
  c.lineTo(x - 0.2 * s, y + 0.8 * s)
  c.stroke()
}
const dom = (c: C, x: number, y: number, s: number, kol: string) => {
  c.fillStyle = kol
  c.beginPath()
  c.moveTo(x, y - s)
  c.lineTo(x + 1.15 * s, y + 0.1 * s)
  c.lineTo(x + 0.8 * s, y + 0.1 * s)
  c.lineTo(x + 0.8 * s, y + 0.95 * s)
  c.lineTo(x + 0.22 * s, y + 0.95 * s)
  c.lineTo(x + 0.22 * s, y + 0.35 * s)
  c.lineTo(x - 0.22 * s, y + 0.35 * s)
  c.lineTo(x - 0.22 * s, y + 0.95 * s)
  c.lineTo(x - 0.8 * s, y + 0.95 * s)
  c.lineTo(x - 0.8 * s, y + 0.1 * s)
  c.lineTo(x - 1.15 * s, y + 0.1 * s)
  c.closePath()
  c.fill()
}
const serce = (c: C, x: number, y: number, s: number) => {
  c.fillStyle = '#1B1B1B'
  c.beginPath()
  c.moveTo(x, y + s)
  c.bezierCurveTo(x - 1.9 * s, y - 0.2 * s, x - 0.9 * s, y - 1.5 * s, x, y - 0.5 * s)
  c.bezierCurveTo(x + 0.9 * s, y - 1.5 * s, x + 1.9 * s, y - 0.2 * s, x, y + s)
  c.fill()
  prost(c, x - 0.1 * s, y - 0.5 * s, 0.2 * s, 0.9 * s, '#FFFFFF')
  prost(c, x - 0.45 * s, y - 0.15 * s, 0.9 * s, 0.2 * s, '#FFFFFF')
}
const kalIkona = (c: C, x: number, y: number, s: number) => {
  c.strokeStyle = '#1B1B1B'
  c.lineWidth = 2.4
  for (const z of [-1, 1]) {
    c.beginPath()
    c.roundRect(x - s, y + (z < 0 ? -1.05 * s : 0.3 * s), 2 * s, 0.75 * s, 4)
    c.stroke()
  }
  c.setLineDash([4, 4])
  c.beginPath()
  c.moveTo(x - 1.25 * s, y)
  c.lineTo(x + 1.25 * s, y)
  c.stroke()
  c.setLineDash([])
}

/** rysunek drukarki na ekranie głównym: własny, uproszczony */
const obrazDrukarki = (c: C, x: number, y: number, s: number) => {
  const p = (pts: number[][], kol: string) => {
    c.fillStyle = kol
    c.beginPath()
    pts.forEach(([a, b], i) => (i ? c.lineTo(x + a * s, y + b * s) : c.moveTo(x + a * s, y + b * s)))
    c.closePath()
    c.fill()
  }
  p([[-1.02, -0.72], [0.18, -0.72], [0.18, 0.7], [-1.02, 0.7]], '#3B3D40')
  p([[0.2, -0.7], [1.04, -0.74], [1.04, 0.58], [0.2, 0.7]], '#55585B')
  p([[-0.98, -0.6], [-0.66, -0.6], [-0.66, 0.1], [-0.98, 0.1]], '#9CC9D8')
  p([[-0.5, 0.02], [0.16, 0.02], [0.16, 0.1], [-0.5, 0.1]], '#E9EDEE')
  p([[-0.5, 0.14], [0.16, 0.14], [0.16, 0.2], [-0.5, 0.2]], '#C5CBCD')
  p([[0.3, -0.5], [0.9, -0.52], [0.9, -0.02], [0.3, 0.02]], '#2A2C2E')
  for (let i = 0; i < 3; i++) p([[-0.98 + i * 0.11, 0.22], [-0.9 + i * 0.11, 0.22], [-0.9 + i * 0.11, 0.3], [-0.98 + i * 0.11, 0.3]], '#17181A')
  p([[-0.9, 0.7], [-0.72, 0.7], [-0.72, 0.78], [-0.9, 0.78]], '#1E2022')
  p([[0.72, 0.62], [0.9, 0.6], [0.9, 0.7], [0.72, 0.72]], '#1E2022')
}

const naglowek = (c: C, tytul: string, godz: string, ikony = true) => {
  prost(c, 0, 0, EK_W, 78, CIEMNY)
  tekst(c, godz, EK_W / 2, 28, 22, 500)
  tekst(c, tytul, EK_W / 2, 60, 30, 650)
  if (ikony) {
    strzalka(c, 46, 39, 17, '#FFFFFF')
    dom(c, EK_W - 46, 39, 18, '#FFFFFF')
  }
}
const karty = (c: C, zol = 2) => {
  prost(c, 0, 78, EK_W, 80, '#E8EDEF')
  const w = EK_W / 5
  for (let i = 0; i < 5; i++) {
    const akt = i === zol
    prost(c, i * w + 1, 80, w - 2, 75, akt ? ZOLTY_UI : CIEMNY)
    const x = (i + 0.5) * w
    const y = 117
    const k = akt ? CIEMNY : '#FFFFFF'
    if (i === 0) zebatka(c, x, y, 29, k, akt ? ZOLTY_UI : CIEMNY)
    if (i === 1) siec(c, x, y, 42, k)
    if (i === 2) drukarka(c, x, y, 42, k, akt ? ZOLTY_UI : CIEMNY)
    if (i === 3) fala(c, x, y, 42, k)
    if (i === 4) folder(c, x, y, 44, k)
  }
}
const pytajnik = (c: C, x: number, y: number) => {
  c.fillStyle = '#FFFFFF'
  c.beginPath()
  c.arc(x, y, 23, 0, 7)
  c.fill()
  tekst(c, '?', x, y + 12, 34, 700, CIEMNY)
}

export const KROKI: Record<number, string[]> = {
  1: ['Raise the Media Door'],
  2: ['Open the Printhead', 'Assembly'],
  3: ['Remove the Ribbon'],
  4: ['Locate the Media Sensor'],
  5: ['Remove Label from', 'Backing'],
  6: ['Move Backing Until', 'Under Sensor'],
  7: ['Close the Printhead', 'Assembly'],
  8: ['Remove Excess Backing'],
  9: ['Start Media Calibration'],
  10: ['Open the Printhead', 'Assembly'],
  11: ['Start Ribbon Calibration'],
  12: ['Reload the Media'],
  13: ['Reload the Ribbon'],
  14: ['Close the Printhead', 'Assembly'],
}

/** obrazek kroku: boczny przekrój drukarki z podświetloną częścią, o której mówi krok */
const obrazKroku = (c: C, n: number) => {
  const g = c.createLinearGradient(0, 350, 0, 700)
  g.addColorStop(0, '#2B2B2B')
  g.addColorStop(1, '#4A4A4A')
  c.fillStyle = g
  c.fillRect(0, 350, EK_W, 350)
  const ZL = '#E8AE22'
  const J = '#D9DBDB'
  const S = '#A9ACAE'
  const otw = [2, 3, 4, 5, 6, 10, 12, 13].includes(n)
  // korpus i drzwi
  c.fillStyle = '#8C8F91'
  c.beginPath()
  c.roundRect(60, 430, 360, 220, 10)
  c.fill()
  c.fillStyle = '#C9CBCB'
  c.beginPath()
  c.roundRect(72, 442, 336, 196, 6)
  c.fill()
  c.fillStyle = n === 1 ? ZL : '#77797B'
  c.beginPath()
  c.roundRect(60, n === 1 ? 372 : 366, 360, 58, 10)
  c.fill()
  // rolka
  c.fillStyle = n === 12 ? ZL : '#F4F4F2'
  c.beginPath()
  c.arc(322, 548, 78, 0, 7)
  c.fill()
  c.fillStyle = '#7A6552'
  c.beginPath()
  c.arc(322, 548, 32, 0, 7)
  c.fill()
  c.fillStyle = '#C9CBCB'
  c.beginPath()
  c.arc(322, 548, 27, 0, 7)
  c.fill()
  // taśma etykiet
  c.strokeStyle = [5, 6, 8].includes(n) ? ZL : '#FFFFFF'
  c.lineWidth = 7
  c.lineJoin = 'round'
  c.beginPath()
  c.moveTo(246, 540)
  c.lineTo(238, 590)
  c.lineTo(214, 594)
  c.lineTo(104, 566)
  c.lineTo(n === 8 || n === 5 || n === 6 ? 20 : 74, 566)
  c.stroke()
  // czujnik
  c.fillStyle = n === 4 || n === 9 || n === 6 ? ZL : S
  c.save()
  c.translate(178, 584)
  c.rotate(0.22)
  c.fillRect(-13, -30, 26, 24)
  c.fillRect(-13, 6, 26, 26)
  c.restore()
  // głowica i dźwignia
  c.save()
  c.translate(182, 556)
  c.rotate(otw ? 0.3 : 0)
  c.fillStyle = [2, 7, 10, 14].includes(n) ? ZL : S
  c.fillRect(-92, -22, 94, 18)
  c.fillRect(-84, -62, 18, 42)
  c.beginPath()
  c.arc(-75, -68, 15, 0, 7)
  c.fill()
  c.restore()
  // kalka
  for (const [x, r] of [
    [148, 20],
    [196, 26],
  ]) {
    c.fillStyle = [3, 11, 13].includes(n) ? ZL : J
    c.beginPath()
    c.arc(x, 474, r - 6, 0, 7)
    c.fill()
    c.fillStyle = '#55585A'
    c.beginPath()
    c.arc(x, 474, 7, 0, 7)
    c.fill()
  }
}

/** tekst zmniejszony tak, żeby zmieścił się w szerokości w */
const miesc = (c: C, t: string, x: number, y: number, s: number, w: number, waga = 650, kol = '#FFFFFF', al: CanvasTextAlign = 'center') => {
  c.font = F(waga, s)
  const m = c.measureText(t).width
  tekst(c, t, x, y, m > w ? (s * w) / m : s, waga, kol, al)
}
const dolneMenu = (c: C) => {
  prost(c, 0, 680, EK_W, 120, CIEMNY)
  prost(c, EK_W / 3 - 1, 680, 2, 120, '#B9C6CC')
  prost(c, (EK_W * 2) / 3 - 1, 680, 2, 120, '#B9C6CC')
  ;['Menu', 'Wizards', 'Shortcuts'].forEach((n, i) => tekst(c, n, ((i + 0.5) * EK_W) / 3, 770, 27, 650))
  c.fillStyle = '#FFFFFF'
  c.beginPath()
  c.arc(EK_W / 6, 722, 17, 0, 7)
  c.fill()
  for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) prost(c, EK_W / 6 - 9 + a * 7.5, 717 + b * 8, 4, 4, CIEMNY, 2)
  prost(c, EK_W / 2 - 18, 708, 17, 26, '#FFFFFF', 2)
  prost(c, EK_W / 2 + 1, 708, 17, 26, '#FFFFFF', 2)
  prost(c, (EK_W * 5) / 6 - 13, 704, 26, 34, '#FFFFFF', 3)
  prost(c, (EK_W * 5) / 6 - 8, 709, 16, 20, CIEMNY)
}
/** pasek stanu nad ekranem głównym; ile = liczba w kółku powiadomień */
const pasekGl = (c: C, kol: string, ile: number) => {
  prost(c, 0, 0, EK_W, 70, CIEMNY)
  if (ile) {
    c.fillStyle = '#FFFFFF'
    c.beginPath()
    c.arc(EK_W / 2, 30, 13, 0, 7)
    c.fill()
    tekst(c, String(ile), EK_W / 2, 38, 21, 800, CIEMNY)
  } else tekst(c, '15:10', EK_W / 2, 39, 25, 550)
  prost(c, 0, 70, EK_W, 8, kol)
}
const zakladki = (c: C, akt: 0 | 1) => {
  for (const i of [0, 1]) {
    prost(c, (i * EK_W) / 2, 78, EK_W / 2, 78, akt === i ? '#FBD23C' : CIEMNY)
    tekst(c, ['Print Status', 'Printer Info'][i], EK_W * (0.25 + i / 2), 127, 30, 680, akt === i ? '#111111' : '#FFFFFF')
  }
}
const krzyzyk = (c: C, x: number, y: number, r: number, kol: string, gr = 8) => {
  c.strokeStyle = kol
  c.lineWidth = gr
  c.lineCap = 'butt'
  c.beginPath()
  c.moveTo(x - r, y - r)
  c.lineTo(x + r, y + r)
  c.moveTo(x + r, y - r)
  c.lineTo(x - r, y + r)
  c.stroke()
}
const ptaszek = (c: C, x: number, y: number, r: number, kol: string, gr = 10) => {
  c.strokeStyle = kol
  c.lineWidth = gr
  c.lineCap = c.lineJoin = 'round'
  c.beginPath()
  c.moveTo(x - r, y)
  c.lineTo(x - 0.25 * r, y + 0.75 * r)
  c.lineTo(x + r, y - 0.75 * r)
  c.stroke()
}
export const ZOLTY_STAN = '#FDF63F' // tło ekranu głównego, gdy drukarka tylko ostrzega

/** ekrany dołożone do serii „jedna usterka = jeden film”; zwraca false, gdy stan rysuje stara część rysujEkran */
const nowe = (c: C, s: StanEkranu): boolean => {
  const X = EK_W / 2
  if (s.e === 'alert') {
    const kol = s.kol === 'r' ? CZERW_UI : ZOLTY_STAN
    prost(c, 0, 0, EK_W, EK_H, kol)
    obrazDrukarki(c, X, 440, 142)
    prost(c, X - 80, 600, 160, 40, '#1E1E1E', 20)
    tekst(c, 'Reprint', X, 629, 26, 650)
    dolneMenu(c)
    prost(c, 0, 78, EK_W, EK_H - 78, s.kol === 'r' ? 'rgba(60,0,0,.42)' : 'rgba(96,96,20,.56)')
    pasekGl(c, kol, 1)
    const dl = s.l.length
    const dol = dl > 2 ? 330 : 296
    prost(c, 0, 78, EK_W, dol - 78, CIEMNY)
    miesc(c, s.tyt, X, 136, 36, EK_W - 44, 700)
    s.l.forEach((l, i) => miesc(c, l, X, 192 + i * 40, 27, EK_W - 36, 520))
    prost(c, 0, dol, EK_W, 82, '#FFFFFF')
    prost(c, X - 1, dol, 2, 82, '#9AA0A3')
    krzyzyk(c, EK_W / 4, dol + 41, 17, CIEMNY)
    tekst(c, 'Help', EK_W * 0.75, dol + 52, 32, 700, '#111111')
    return true
  }
  if (s.e === 'info') {
    prost(c, 0, 0, EK_W, EK_H, s.kol === 'r' ? CZERW_UI : NIEB)
    pasekGl(c, '#CFE3EC', 0)
    zakladki(c, 1)
    const W: [string, string][] = [['Printer', 'ZT231-203dpi ZPL'], ['Active IP (Wired)', s.ip], ['Bluetooth MAC', '00:07:4D:00:00:00'], ['Link-OS Version', '6.0'], ['Firmware', 'V92.21.00Z']]
    W.forEach(([a, b], i) => {
      const y = 178 + i * 96
      const ak = i === 1
      prost(c, 24, y, EK_W - 48, 88, ak ? '#FFFFFF' : CIEMNY2)
      tekst(c, a, 46, y + 34, 24, 550, ak ? '#161616' : '#C9D3D8', 'left')
      miesc(c, b, 46, y + 72, ak ? 38 : 29, EK_W - 92, 720, ak ? '#161616' : '#FFFFFF', 'left')
    })
    dolneMenu(c)
    return true
  }
  if (s.e === 'logo') {
    prost(c, 0, 0, EK_W, EK_H, '#0C0D0E')
    tekst(c, 'ZT231', X, 390, 92, 750)
    prost(c, 90, 452, EK_W - 180, 10, '#3A3D40', 5)
    prost(c, 90, 452, Math.max(10, (EK_W - 180) * s.p), 10, '#FFFFFF', 5)
    return true
  }
  if (s.e === 'rfidkal' || s.e === 'rfidtest') {
    prost(c, 0, 0, EK_W, EK_H, NIEB)
    naglowek(c, 'RFID', '11:38')
    karty(c, 3)
    prost(c, 36, 178, 408, 500, CIEMNY2)
    if (s.e === 'rfidkal') {
      tekst(c, 'RFID Calibrate', 60, 232, 33, 700, '#FFFFFF', 'left')
      if (s.stan === 'start') ['Before Calibrating, load the', 'RFID labels and feed one', 'label to the tear-off bar.'].forEach((l, i) => tekst(c, l, 60, 290 + i * 40, 26, 500, '#FFFFFF', 'left'))
      if (s.stan === 'trwa') {
        tekst(c, 'Calibrating …', X, 430, 34, 600)
        for (let i = 0; i < 5; i++) prost(c, X - 92 + i * 40, 470, 24, 24, i < 3 ? ZOLTY_UI : '#55595C', 12)
      }
      if (s.stan === 'ok') {
        c.fillStyle = '#00A812'
        c.beginPath()
        c.arc(X, 400, 66, 0, 7)
        c.fill()
        ptaszek(c, X, 400, 30, '#FFFFFF', 13)
        tekst(c, 'Complete', X, 532, 36, 650)
      }
      prost(c, 36, 696, 408, 80, s.traf ? ZOLTY_UI : '#FFFFFF')
      tekst(c, s.stan === 'ok' ? 'Done' : 'Start Calibration', X, 747, 32, 700, '#161616')
    } else {
      tekst(c, 'RFID Test', 60, 232, 33, 700, '#FFFFFF', 'left')
      tekst(c, 'Position RFID Label', 60, 276, 24, 500, '#C9D3D8', 'left')
      ;([['Read', s.odczyt], ['Write', s.zapis]] as const).forEach(([n, ok], i) => {
        const y = 316 + i * 170
        prost(c, 56, y, 368, 150, '#3A3D40')
        tekst(c, n, 80, y + 50, 30, 650, '#FFFFFF', 'left')
        tekst(c, ok ? `${n.toLowerCase()} ok` : '–', 80, y + 112, 44, 750, ok ? '#7BE58A' : '#8E9498', 'left')
        if (ok) {
          c.fillStyle = '#00A812'
          c.beginPath()
          c.arc(368, y + 75, 36, 0, 7)
          c.fill()
          ptaszek(c, 368, y + 75, 17, '#FFFFFF', 8)
        }
      })
      prost(c, 36, 696, 408, 80, s.traf ? ZOLTY_UI : '#FFFFFF')
      tekst(c, 'Start', X, 747, 32, 700, '#161616')
    }
    return true
  }
  if (s.e === 'lista' || s.e === 'wybor' || s.e === 'liczba') {
    prost(c, 0, 0, EK_W, EK_H, NIEB)
    naglowek(c, s.nag, '11:38')
    karty(c, s.karta)
    if (s.e === 'lista')
      s.poz.slice(0, 8).forEach(([n, b, d], i) => {
        const y = 158 + i * 78
        const traf = s.traf === i
        prost(c, 36, y, 408, 76, traf ? ZOLTY_UI : b ? '#FFFFFF' : CIEMNY)
        const kol = b || traf ? '#161616' : '#FFFFFF'
        if (b) serce(c, 62, y + 37, 12)
        miesc(c, n, 92, d ? y + 35 : y + 48, 29, 336, 650, kol, 'left')
        if (d) miesc(c, d, 92, y + 64, 24, 336, 500, kol, 'left')
      })
    if (s.e === 'wybor') {
      tekst(c, s.nazwa, X - 14, 206, 31, 650)
      pytajnik(c, 434, 195)
      s.op.slice(0, 7).forEach((n, i) => {
        const y = 232 + i * 78
        prost(c, 38, y, 404, 76, s.traf === i ? '#55595C' : i === s.wyb ? '#3A3A3A' : CIEMNY2)
        c.fillStyle = i === s.wyb ? ZOLTY_UI : '#FFFFFF'
        c.beginPath()
        c.arc(74, y + 38, 14, 0, 7)
        c.fill()
        miesc(c, n, 106, y + 48, 29, 320, 600, '#FFFFFF', 'left')
      })
    }
    if (s.e === 'liczba') {
      tekst(c, s.nazwa, X, 214, 34, 650)
      pytajnik(c, 434, 203)
      for (const [x, zn] of [[84, -1], [EK_W - 84, 1]] as const) {
        c.fillStyle = s.traf === zn ? ZOLTY_UI : '#FFFFFF'
        c.beginPath()
        c.arc(x, 400, 46, 0, 7)
        c.fill()
        prost(c, x - 22, 395, 44, 10, CIEMNY, 3)
        if (zn > 0) prost(c, x - 5, 378, 10, 44, CIEMNY, 3)
      }
      const f = (v: number) => v.toFixed(s.d ?? 0)
      tekst(c, f(s.v), X, 432, 92, 650)
      tekst(c, f(s.min), 52, 548, 25, 550, '#FFFFFF', 'left')
      tekst(c, f(s.max), EK_W - 52, 548, 25, 550, '#FFFFFF', 'right')
      prost(c, 48, 566, EK_W - 96, 30, '#FFFFFF', 6)
      prost(c, 48 + (EK_W - 96 - 30) * ((s.v - s.min) / (s.max - s.min)), 552, 30, 58, CIEMNY, 7)
      for (let i = 0; i < 3; i++) prost(c, X - 24, 728 + i * 14, 48, 7, '#FFFFFF', 3)
    }
    return true
  }
  if (s.e === 'adres') {
    prost(c, 0, 0, EK_W, EK_H, NIEB)
    naglowek(c, 'Connection', '11:38')
    tekst(c, s.nazwa, X, 138, 32, 650)
    prost(c, 36, 164, 408, 92, '#FFFFFF')
    miesc(c, s.v || ' ', X, 227, 46, 380, 720, '#161616')
    const K = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '✓']
    K.forEach((k, i) => {
      const x = 36 + (i % 3) * 138
      const y = 284 + Math.floor(i / 3) * 122
      const t = s.traf === k
      prost(c, x, y, 132, 116, t ? ZOLTY_UI : k === '✓' ? '#FFFFFF' : CIEMNY)
      const kol = t || k === '✓' ? '#161616' : '#FFFFFF'
      if (k === '✓') ptaszek(c, x + 66, y + 58, 24, kol, 11)
      else tekst(c, k, x + 66, y + 76, 52, 600, kol)
    })
    return true
  }
  if (s.e === 'reset') {
    rysujEkran(c, { e: 'lista', karta: 1, nag: 'Connection', poz: LISTA_SIEC })
    prost(c, 0, 0, EK_W, EK_H, 'rgba(0,0,0,.55)')
    prost(c, 24, 250, EK_W - 48, 190, CIEMNY)
    tekst(c, 'Reset Network', X, 304, 36, 700)
    tekst(c, 'You are about to reset your', X, 352, 26, 500)
    tekst(c, 'network. Are you sure?', X, 388, 26, 500)
    for (const i of [0, 1]) prost(c, 24 + i * 216, 440, 216, 92, s.traf === i ? ZOLTY_UI : '#FFFFFF')
    prost(c, X - 1, 440, 2, 92, '#9AA0A3')
    krzyzyk(c, 132, 486, 20, CIEMNY, 9)
    ptaszek(c, 348, 486, 23, CIEMNY, 10)
    return true
  }
  return false
}
export const LISTA_SIEC: [string, 0 | 1, string?][] = [
  ['Networks', 0],
  ['Reset Network', 1],
  ['Primary Network', 1, 'Wired'],
  ['IP Port', 1, '6101'],
  ['IP Alternate Port', 1, '9001'],
  ['Print: Network Info', 1],
  ['Visibility Agent', 1, 'On'],
  ['Wired', 0],
]

export const rysujEkran = (c: C, s: StanEkranu) => {
  c.save()
  c.lineCap = 'butt'
  if (nowe(c, s)) return void c.restore()
  if (s.e === 'home') {
    const tlo = s.stan === 'out' ? CZERW_UI : NIEB
    prost(c, 0, 0, EK_W, EK_H, tlo)
    naglowek(c, 'Home', '15:10', false)
    prost(c, 0, 78, EK_W / 2, 78, ZOLTY_UI)
    prost(c, EK_W / 2, 78, EK_W / 2, 78, CIEMNY)
    tekst(c, 'Print Status', EK_W / 4, 127, 30, 700, '#1B1B1B')
    tekst(c, 'Printer Info', (EK_W * 3) / 4, 127, 30, 650)
    prost(c, 0, 156, EK_W, 3, '#CFE3EC')
    if (s.stan === 'out') {
      tekst(c, 'Media Out', EK_W / 2, 262, 58, 750)
      tekst(c, 'Media is out.', EK_W / 2, 320, 29, 500)
      tekst(c, 'Load additional media.', EK_W / 2, 360, 29, 500)
    } else tekst(c, 'Idle', EK_W / 2, 206, 32, 650)
    if (s.stan === 'idle') {
      c.fillStyle = 'rgba(255,255,255,.08)'
      c.beginPath()
      c.arc(EK_W / 2, 420, 178, 0, 7)
      c.fill()
    }
    obrazDrukarki(c, EK_W / 2, s.stan === 'out' ? 510 : 420, s.stan === 'out' ? 104 : 142)
    prost(c, EK_W / 2 - 80, 614, 160, 40, '#1E1E1E', 20)
    tekst(c, 'Reprint', EK_W / 2, 643, 26, 650)
    prost(c, 0, 680, EK_W, 120, CIEMNY)
    prost(c, EK_W / 3 - 1, 680, 2, 120, '#B9C6CC')
    prost(c, (EK_W * 2) / 3 - 1, 680, 2, 120, '#B9C6CC')
    ;['Menu', 'Wizards', 'Shortcuts'].forEach((n, i) => tekst(c, n, ((i + 0.5) * EK_W) / 3, 770, 27, 650))
    c.fillStyle = '#FFFFFF'
    c.beginPath()
    c.arc(EK_W / 6, 722, 17, 0, 7)
    c.fill()
    for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) prost(c, EK_W / 6 - 9 + a * 7.5, 717 + b * 8, 4, 4, CIEMNY, 2)
    prost(c, EK_W / 2 - 18, 708, 17, 26, '#FFFFFF', 2)
    prost(c, EK_W / 2 + 1, 708, 17, 26, '#FFFFFF', 2)
    prost(c, (EK_W * 5) / 6 - 13, 704, 26, 34, '#FFFFFF', 3)
    prost(c, (EK_W * 5) / 6 - 8, 709, 16, 20, CIEMNY)
    c.restore()
    return
  }
  if (s.e === 'koniec') {
    prost(c, 0, 0, EK_W, EK_H, CIEMNY)
    tekst(c, 'Manual Calibration', EK_W / 2, 262, 36, 650)
    tekst(c, 'Complete', EK_W / 2, 326, 27, 500)
    c.fillStyle = '#00A812'
    c.beginPath()
    c.arc(EK_W / 2, 428, 62, 0, 7)
    c.fill()
    c.strokeStyle = '#FFFFFF'
    c.lineWidth = 13
    c.lineCap = 'round'
    c.lineJoin = 'round'
    c.beginPath()
    c.moveTo(EK_W / 2 - 28, 430)
    c.lineTo(EK_W / 2 - 8, 451)
    c.lineTo(EK_W / 2 + 30, 406)
    c.stroke()
    c.restore()
    return
  }
  prost(c, 0, 0, EK_W, EK_H, NIEB)
  naglowek(c, 'Print', '11:38')
  karty(c)
  if (s.e === 'temp') {
    // Print > Print Quality > Darkness: temperatura druku 0,0–30,0
    tekst(c, 'Darkness', EK_W / 2, 214, 34, 650)
    pytajnik(c, 434, 203)
    for (const [x, zn] of [[84, -1], [EK_W - 84, 1]] as const) {
      c.fillStyle = s.traf === zn ? ZOLTY_UI : '#FFFFFF'
      c.beginPath()
      c.arc(x, 400, 46, 0, 7)
      c.fill()
      prost(c, x - 22, 395, 44, 10, CIEMNY, 3)
      if (zn > 0) prost(c, x - 5, 378, 10, 44, CIEMNY, 3)
    }
    tekst(c, s.v.toFixed(1), EK_W / 2, 432, 92, 650)
    tekst(c, '0.0', 52, 548, 25, 550, '#FFFFFF', 'left')
    tekst(c, '30.0', EK_W - 52, 548, 25, 550, '#FFFFFF', 'right')
    prost(c, 48, 566, EK_W - 96, 30, '#FFFFFF', 6)
    prost(c, 48 + (EK_W - 96 - 30) * (s.v / 30), 552, 30, 58, CIEMNY, 7)
    for (let i = 0; i < 3; i++) prost(c, EK_W / 2 - 24, 728 + i * 14, 48, 7, '#FFFFFF', 3)
  }
  if (s.e === 'typ') {
    tekst(c, 'Label Type', EK_W / 2, 206, 31, 650)
    pytajnik(c, 434, 195)
    const L = ['Continuous', 'Gap/Notch', 'Mark']
    L.forEach((n, i) => {
      const y = 232 + i * 78
      prost(c, 38, y, 404, 76, i === s.wybor ? '#3A3A3A' : CIEMNY2)
      c.fillStyle = i === s.wybor ? ZOLTY_UI : '#FFFFFF'
      c.beginPath()
      c.arc(74, y + 38, 14, 0, 7)
      c.fill()
      tekst(c, n, 106, y + 48, 29, 600, '#FFFFFF', 'left')
    })
  }
  if (s.e === 'menu') {
    const poz = s.sensory
      ? [
          ['Print Quality', 0],
          ['Label Position', 0],
          ['Sensors', 0],
          ['Manual Calibration', 1],
          ['Label Sensor', 1, '204'],
          ['Sensor Type', 1, 'Transmissive'],
          ['Print: Sensor Profile', 1],
          ['Print Station', 0],
        ]
      : [
          ['Print Quality', 0],
          ['Label Position', 0],
          ['Sensors', 0],
          ['Print Station', 0],
        ]
    poz.forEach(([n, b, d], i) => {
      const y = 158 + i * 78
      const traf = s.traf === i
      prost(c, 36, y, 408, 76, traf ? ZOLTY_UI : b ? '#FFFFFF' : CIEMNY)
      const kol = b || traf ? '#161616' : '#FFFFFF'
      if (b) serce(c, 62, y + 37, 12)
      tekst(c, n as string, 92, d ? y + 35 : y + 48, 29, 650, kol, 'left')
      if (d) tekst(c, d as string, 92, y + 64, 24, 500, kol, 'left')
    })
  }
  if (s.e === 'kal') {
    prost(c, 36, 232, 408, 544, CIEMNY2)
    tekst(c, 'Manual Calibration', 60, 284, 32, 700, '#FFFFFF', 'left')
    const A = ['This procedure adjusts the', 'sensitivity of the media and', 'ribbon sensors.', '', 'All steps must be performed even', 'if only one sensor requires', 'adjustment.']
    A.forEach((l, i) => tekst(c, l, 58, 330 + i * 35, 22.5, 500, '#FFFFFF', 'left'))
    prost(c, 36, 696, 408, 80, s.traf ? ZOLTY_UI : '#FFFFFF')
    kalIkona(c, 78, 736, 14)
    tekst(c, 'Start Calibration', EK_W / 2 + 18, 747, 31, 700, '#161616')
  }
  if (s.e === 'krok') {
    tekst(c, 'Manual Calibration', EK_W / 2, 204, 32, 650)
    tekst(c, `${s.n}/15`, EK_W / 2, 236, 22, 600, ZOLTY_UI)
    prost(c, 0, 250, EK_W, 470, CIEMNY)
    const L = KROKI[s.n] ?? ['']
    L.forEach((l, i) => tekst(c, l, EK_W / 2, (L.length > 1 ? 290 : 304) + i * 34, 30, 650))
    obrazKroku(c, s.n)
    prost(c, 0, 720, EK_W, 80, '#FFFFFF')
    kalIkona(c, 78, 760, 14)
    if (s.n !== 9 && s.n !== 14) tekst(c, 'Next', EK_W / 2, 771, 31, 700, '#161616')
  }
  c.restore()
}

// klocki ekranu używane też przez ZT411
export { prost, tekst, zebatka, siec, drukarka, fala, folder, strzalka, dom, serce, kalIkona, dolneMenu, naglowek, karty, zakladki }
