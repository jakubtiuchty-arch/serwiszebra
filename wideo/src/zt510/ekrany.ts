// Wyświetlacz ZT510: monochromatyczny, podświetlony LCD narysowany wektorowo według instrukcji Zebry (ZT510 User Guide:
// rys. 3 „Idle Display” i rys. 4 „Home Menu” na s. 16, kalibracja s. 138–140, tabela komunikatów s. 183–187) i zdjęć producenta.
// Układ: wiersze tekstu wielkimi literami na środku, pod kreską dolny pasek z ikoną domku (albo wyjścia) i nazwą wybranej pozycji
// w negatywie. Rysunek ma 480 × 240 jednostek; model rysuje go w 4-krotnym powiększeniu z wygładzaniem (ostre litery i ikony).

export const EK_W = 480
export const EK_H = 240
export const LCD_TLO = '#C9D1C4'
export const LCD_TUSZ = '#1B221F'

export type StanEkranu =
  /** ekran spoczynkowy: PRINTER READY, wersja oprogramowania, adres IP */
  | { e: 'gotowa'; ip?: string }
  /** dwa (albo więcej) wierszy komunikatu, np. ALERT / RIBBON OUT, CALIBRATING / PLEASE WAIT; akcja = słowo w prawym dolnym rogu */
  | { e: 'kom'; l: string[]; akcja?: string }
  /** menu główne: 8 ikon w dwóch rzędach, wyb = zaznaczona (0 SETTINGS … 7 BLUETOOTH); traf = chwila naciśnięcia */
  | { e: 'menu'; wyb: number; traf?: boolean }
  /** pozycja menu użytkownika: nazwa, wartość między ▼ i ▲; traf = właśnie zmieniona */
  | { e: 'pozycja'; naz: string; war: string; traf?: boolean }
  /** podświetlony, pusty ekran (zaraz po włączeniu); p = postęp 0..1 (bez znaczenia na tym wyświetlaczu) */
  | { e: 'logo'; p?: number; model?: string }
export const klucz = (s: StanEkranu) => JSON.stringify(s)
export const MENU = ['SETTINGS', 'TOOLS', 'NETWORK', 'RFID', 'LANGUAGE', 'SENSORS', 'PORTS', 'BLUETOOTH'] as const
/** środki ikon menu głównego (rys. 4: cztery kolumny, dwa rzędy) */
export const MENU_X = [78, 186, 294, 402]
export const MENU_Y = [80, 152]
/** wiersz wartości na ekranie pozycji menu */
export const POZ_Y = 130

type C = CanvasRenderingContext2D
// krój jak na zdjęciach producenta: cienkie znaki o stałej szerokości (LCD), nie gładki bezszeryfowy
const FONT = (s: number, w = 640) => `${w >= 760 ? 700 : 400} ${s}px Menlo, Monaco, 'DejaVu Sans Mono', monospace`
/** kreska dolnego paska (rys. 3: ok. 0,82 wysokości ekranu) */
const PASEK = 197

/** tekst wyśrodkowany w punkcie (x, y = środek wersalików); maks = największa szerokość */
const napis = (c: C, tx: string, x: number, y: number, s: number, o: { maks?: number; w?: number; lewo?: boolean } = {}) => {
  const { maks = EK_W - 40, w = 640, lewo = false } = o
  c.font = FONT(s, w)
  c.letterSpacing = `${(s * 0.02).toFixed(2)}px`
  c.textAlign = lewo ? 'left' : 'center'
  c.textBaseline = 'alphabetic'
  const sz = c.measureText(tx).width
  const sk = sz > maks ? maks / sz : 1
  c.save()
  c.translate(x, y + s * 0.36)
  c.scale(sk, 1)
  c.fillText(tx, 0, 0)
  c.restore()
  return sz * sk
}
/** domek z rys. 3: dach, ściany, drzwi */
const domek = (c: C, x: number, y: number, h = 22) => {
  const u = h / 22
  c.save()
  c.translate(x, y)
  c.scale(u, u)
  c.beginPath()
  c.moveTo(0, -11)
  c.lineTo(12.5, 0.5)
  c.lineTo(8.6, 0.5)
  c.lineTo(8.6, 11)
  c.lineTo(2.6, 11)
  c.lineTo(2.6, 4)
  c.lineTo(-2.6, 4)
  c.lineTo(-2.6, 11)
  c.lineTo(-8.6, 11)
  c.lineTo(-8.6, 0.5)
  c.lineTo(-12.5, 0.5)
  c.closePath()
  c.fill()
  c.fillRect(5.2, -9.5, 3, 6)
  c.restore()
}
/** wyjście z rys. 4: ramka otwarta w lewo i strzałka w lewo */
const wyjscie = (c: C, x: number, y: number, h = 22) => {
  const u = h / 22
  c.save()
  c.translate(x, y)
  c.scale(u, u)
  c.lineWidth = 2.6
  c.lineJoin = 'miter'
  c.beginPath()
  c.moveTo(-3, -9)
  c.lineTo(9, -9)
  c.lineTo(9, 9)
  c.lineTo(-3, 9)
  c.stroke()
  c.fillRect(-6, -1.6, 12, 3.2)
  c.beginPath()
  c.moveTo(-12, 0)
  c.lineTo(-4.5, -6.5)
  c.lineTo(-4.5, 6.5)
  c.closePath()
  c.fill()
  c.restore()
}
/** dolny pasek: kreska, ikona po lewej; nazwa w negatywie (menu) albo słowo akcji po prawej */
const pasek = (c: C, ikona: 'domek' | 'wyjscie', o: { neg?: string; akcja?: string } = {}) => {
  c.fillRect(6, PASEK, EK_W - 12, 3)
  ;(ikona === 'domek' ? domek : wyjscie)(c, 30, PASEK + 21, 23)
  const neg = (tx: string, x: number, wyr: 'c' | 'p') => {
    c.font = FONT(25, 650)
    c.letterSpacing = '1.6px'
    const w = c.measureText(tx).width + 22
    const x0 = wyr === 'c' ? x - w / 2 : EK_W - 10 - w
    c.beginPath()
    c.roundRect(x0, PASEK + 7, w, 30, 2)
    c.fill()
    c.save()
    c.globalCompositeOperation = 'destination-out'
    napis(c, tx, x0 + w / 2, PASEK + 22, 25, { w: 650 })
    c.restore()
  }
  if (o.neg) neg(o.neg, EK_W / 2, 'c')
  if (o.akcja) neg(o.akcja, 0, 'p')
}
const trojkat = (c: C, x: number, y: number, wDol: boolean, r = 11) => {
  c.beginPath()
  if (wDol) {
    c.moveTo(x - r, y - r * 0.62)
    c.lineTo(x + r, y - r * 0.62)
    c.lineTo(x, y + r * 0.75)
  } else {
    c.moveTo(x - r, y + r * 0.62)
    c.lineTo(x + r, y + r * 0.62)
    c.lineTo(x, y - r * 0.75)
  }
  c.closePath()
  c.fill()
}
/** zaokrąglony prostokąt wypełniony */
const pr = (c: C, x: number, y: number, w: number, h: number, r: number) => {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fill()
}

/** ikony menu głównego według rys. 4 (s. 16), w polu ok. 56 × 50 wokół środka (x, y); neg = ikona wycięta z wypełnionego pola */
const ikonaMenu = (c: C, i: number, x: number, y: number, neg = false) => {
  c.save()
  c.translate(x, y)
  const A: GlobalCompositeOperation = neg ? 'destination-out' : 'source-over'
  const B: GlobalCompositeOperation = neg ? 'source-over' : 'destination-out'
  c.globalCompositeOperation = A
  const wytnij = (f: () => void) => {
    c.save()
    c.globalCompositeOperation = B
    f()
    c.restore()
  }
  if (i === 0) {
    // SETTINGS: koło zębate z 8 zębami, w środku pierścień i tarcza
    c.beginPath()
    const n = 8
    for (let j = 0; j < n * 4; j++) {
      const a = ((j - 0.5) / (n * 4)) * Math.PI * 2
      const r = j % 4 < 2 ? 20 : 14.5
      const p = [r * Math.cos(a), r * Math.sin(a)]
      j ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])
    }
    c.closePath()
    c.fill()
    wytnij(() => {
      c.beginPath()
      c.arc(0, 0, 9.6, 0, Math.PI * 2)
      c.fill()
    })
    c.beginPath()
    c.arc(0, 0, 6.4, 0, Math.PI * 2)
    c.fill()
  }
  if (i === 1) {
    // TOOLS: klucz płaski (z lewej) i młotek (z prawej)
    c.save()
    c.translate(-9, 0)
    c.beginPath()
    c.arc(0, -12, 8.5, 0, Math.PI * 2)
    c.fill()
    wytnij(() => {
      c.beginPath()
      c.moveTo(-3.2, -22)
      c.lineTo(3.2, -22)
      c.lineTo(3.2, -12)
      c.lineTo(-3.2, -12)
      c.closePath()
      c.fill()
    })
    pr(c, -3.4, -6, 6.8, 26, 3)
    wytnij(() => {
      c.beginPath()
      c.arc(0, 15.5, 1.8, 0, Math.PI * 2)
      c.fill()
    })
    c.restore()
    c.save()
    c.translate(10, 0)
    pr(c, -11, -21, 22, 7.5, 1.5)
    pr(c, -3.2, -14, 6.4, 34, 2.5)
    c.restore()
  }
  if (i === 2) {
    // NETWORK: drzewo, u góry jedno pole, na dole dwa
    pr(c, -7, -21, 14, 11, 3)
    c.fillRect(-1.6, -11, 3.2, 10)
    c.fillRect(-15, -2.2, 30, 3.2)
    c.fillRect(-15, -2.2, 3.2, 10)
    c.fillRect(11.8, -2.2, 3.2, 10)
    pr(c, -21, 7, 15, 12, 3.5)
    pr(c, 6, 7, 15, 12, 3.5)
  }
  if (i === 3) {
    // RFID: poziomy pręt z kółkami na końcach, nad i pod nim po dwa łuki fal
    c.fillRect(-20, -1.6, 40, 3.2)
    for (const zx of [-21, 21]) pr(c, zx - 2.5, -6.5, 5, 13, 1.5)
    c.beginPath()
    c.arc(0, 0, 3.4, 0, Math.PI * 2)
    c.fill()
    wytnij(() => {
      c.beginPath()
      c.arc(0, 0, 1.6, 0, Math.PI * 2)
      c.fill()
    })
    c.lineWidth = 3
    c.lineCap = 'round'
    for (const r of [9, 15.5])
      for (const s of [-1, 1]) {
        c.beginPath()
        c.arc(0, 0, r, s < 0 ? -Math.PI * 0.78 : Math.PI * 0.22, s < 0 ? -Math.PI * 0.22 : Math.PI * 0.78)
        c.stroke()
      }
  }
  if (i === 4) {
    // LANGUAGE: dymek z „ABC”
    c.lineWidth = 3.2
    c.lineJoin = 'round'
    c.beginPath()
    c.roundRect(-20, -18, 40, 26, 7)
    c.stroke()
    c.beginPath()
    c.moveTo(-13, 6.5)
    c.lineTo(-15, 19)
    c.lineTo(-4, 7.5)
    c.closePath()
    c.fill()
    c.font = FONT(16, 800)
    c.letterSpacing = '0px'
    c.textAlign = 'center'
    c.textBaseline = 'alphabetic'
    c.fillText('ABC', 0, 1.2)
  }
  if (i === 5) {
    // SENSORS: dwa pola ze strzałkami w dół, między nimi kreska przerywana
    c.lineWidth = 3
    for (const dy of [-21, 5]) {
      c.strokeRect(-13, dy, 26, 15)
      trojkat(c, 0, dy + 7, true, 6.5)
    }
    for (let xx = -20; xx < 20; xx += 8) c.fillRect(xx, -1.6, 5, 3.2)
  }
  if (i === 6) {
    // PORTS: wtyk — szeroka belka u góry, pod nią rozwidlenie i trzy nóżki
    pr(c, -18, -20, 36, 10, 3)
    c.beginPath()
    c.moveTo(-13, -10)
    c.lineTo(13, -10)
    c.lineTo(4, 2)
    c.lineTo(-4, 2)
    c.closePath()
    c.fill()
    pr(c, -2.2, 0, 4.4, 20, 1.5)
    pr(c, -16, -6, 6, 25, 3)
    pr(c, 10, -6, 6, 25, 3)
  }
  if (i === 7) {
    // BLUETOOTH: pełne koło z jasnym znakiem
    c.beginPath()
    c.ellipse(0, 0, 17, 21, 0, 0, Math.PI * 2)
    c.fill()
    wytnij(() => {
      c.lineWidth = 3.2
      c.lineJoin = 'miter'
      c.lineCap = 'butt'
      c.beginPath()
      c.moveTo(-8, -7.5)
      c.lineTo(8, 7)
      c.lineTo(0, 14)
      c.lineTo(0, -14)
      c.lineTo(8, -7)
      c.lineTo(-8, 7.5)
      c.stroke()
    })
  }
  c.restore()
}

/** treść ekranu: tusz w kolorze c.fillStyle */
const tresc = (c: C, s: StanEkranu) => {
  if (s.e === 'logo') return
  if (s.e === 'gotowa') {
    // rys. 3: PRINTER READY, niżej wersja i adres
    napis(c, 'PRINTER READY', EK_W / 2, 56, 34)
    napis(c, 'V80.20.03Z', EK_W / 2, 128, 30, { w: 560 })
    napis(c, s.ip ?? '192.168.0.2', EK_W / 2, 167, 30, { w: 560 })
    pasek(c, 'domek')
    return
  }
  if (s.e === 'kom') {
    // s. 138–140: dwa wiersze w górnej połowie ekranu
    const n = s.l.length
    const h = n > 2 ? 34 : 40
    s.l.forEach((tx, i) => napis(c, tx, EK_W / 2, (n === 1 ? 100 : 84) + (i - (n - 1) / 2) * (h + 12), h, { maks: EK_W - 36 }))
    pasek(c, 'domek', { akcja: s.akcja })
    return
  }
  if (s.e === 'menu') {
    // rys. 4: HOME MENU, 8 ikon w ramkach, zaznaczona w negatywie, w pasku nazwa zaznaczonej
    napis(c, 'HOME MENU', EK_W / 2, 30, 25, { w: 620 })
    for (let i = 0; i < 8; i++) {
      const x = MENU_X[i % 4]
      const y = MENU_Y[Math.floor(i / 4)]
      const W = 76
      const H = 64
      const wyb = i === s.wyb
      const sk = wyb && s.traf ? 1.06 : 1
      c.save()
      c.translate(x, y)
      c.scale(sk, sk)
      if (wyb) {
        pr(c, -W / 2, -H / 2, W, H, 3)
        ikonaMenu(c, i, 0, 0, true)
      } else {
        c.lineWidth = 3.2
        c.beginPath()
        c.roundRect(-W / 2 + 1.6, -H / 2 + 1.6, W - 3.2, H - 3.2, 2)
        c.stroke()
        ikonaMenu(c, i, 0, 0)
      }
      c.restore()
    }
    pasek(c, 'wyjscie', { neg: MENU[s.wyb] })
    return
  }
  if (s.e === 'pozycja') {
    // menu użytkownika (s. 14–15, 95): nazwa ustawienia, niżej wartość między ▼ i ▲
    napis(c, s.naz, EK_W / 2, 66, 32)
    if (s.traf) {
      c.font = FONT(32, 640)
      c.letterSpacing = '1.4px'
      const w = Math.min(EK_W - 110, c.measureText(s.war).width + 26)
      pr(c, EK_W / 2 - w / 2, POZ_Y - 24, w, 48, 3)
      c.save()
      c.globalCompositeOperation = 'destination-out'
      napis(c, s.war, EK_W / 2, POZ_Y, 32, { maks: EK_W - 136 })
      c.restore()
    } else napis(c, s.war, EK_W / 2, POZ_Y, 32, { maks: EK_W - 110 })
    trojkat(c, 30, POZ_Y, true, 13)
    trojkat(c, EK_W - 30, POZ_Y, false, 13)
    pasek(c, 'domek')
  }
}

/** ekran w rozmiarze EK_W × EK_H (kontekst może być powiększony): podświetlone tło LCD, wnęka, tusz z lekkim cieniem */
export const rysujEkran = (c: C, s: StanEkranu) => {
  c.save()
  // tło: podświetlenie jaśniejsze na środku, lekki gradient z góry
  const g = c.createLinearGradient(0, 0, 0, EK_H)
  g.addColorStop(0, '#D3DACE')
  g.addColorStop(0.55, LCD_TLO)
  g.addColorStop(1, '#BCC5B7')
  c.fillStyle = g
  c.fillRect(0, 0, EK_W, EK_H)
  const r = c.createRadialGradient(EK_W * 0.5, EK_H * 0.45, EK_H * 0.15, EK_W * 0.5, EK_H * 0.5, EK_W * 0.6)
  r.addColorStop(0, 'rgba(255,255,250,0.16)')
  r.addColorStop(1, 'rgba(60,72,58,0.12)')
  c.fillStyle = r
  c.fillRect(0, 0, EK_W, EK_H)
  // treść na osobnym płótnie (wycięcia w negatywie są przezroczyste); najpierw cień tuszu na tylnej płytce LCD
  // (przesunięty w dół i w prawo), potem tusz
  const k = document.createElement('canvas')
  k.width = c.canvas.width
  k.height = c.canvas.height
  const q = k.getContext('2d')!
  q.setTransform(c.getTransform())
  q.fillStyle = q.strokeStyle = LCD_TUSZ
  tresc(q, s)
  c.imageSmoothingEnabled = true
  c.save()
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.globalAlpha = 0.17
  c.drawImage(k, 1.5 * (k.width / EK_W), 1.9 * (k.width / EK_W))
  c.globalAlpha = 1
  c.drawImage(k, 0, 0)
  c.restore()
  // wnęka: cień wzdłuż górnej i lewej krawędzi, jasny refleks u dołu
  const kr = (x0: number, y0: number, x1: number, y1: number, a: number) => {
    const q = c.createLinearGradient(x0, y0, x1, y1)
    q.addColorStop(0, `rgba(20,28,22,${a})`)
    q.addColorStop(1, 'rgba(20,28,22,0)')
    return q
  }
  c.fillStyle = kr(0, 0, 0, 16, 0.3)
  c.fillRect(0, 0, EK_W, 16)
  c.fillStyle = kr(0, 0, 12, 0, 0.22)
  c.fillRect(0, 0, 12, EK_H)
  c.fillStyle = kr(EK_W, 0, EK_W - 8, 0, 0.12)
  c.fillRect(EK_W - 8, 0, 8, EK_H)
  c.fillStyle = 'rgba(255,255,255,0.18)'
  c.fillRect(0, EK_H - 2, EK_W, 2)
  c.restore()
}
/** wysokość wiersza v (jednostka rysunku od góry ekranu EK_W × EK_H) względem środka planszy lotu przez menu (cm, plansza 12 × 6 cm) */
export const Y_EK = (v: number) => 6 * (0.5 - v / EK_H)
