import { CZERW_UI, NIEB, ZOLTY_UI, ZOLTY_STAN, dolneMenu, karty, kalIkona, naglowek, prost, serce, tekst, rysujEkran as rysuj231, EK_H as H231, type StanEkranu as Ek231 } from '../zt231/ekrany'

// Ekran dotykowy ZT610/ZT620 (480 × 847) narysowany w kodzie według zdjęć producenta i instrukcji Zebry.
// Na ekranie głównym drukarka pokazuje własny obrazek 3D; w filmie jest nim prawdziwy kadr świata, więc kamera może w niego wlecieć.

export const EK_W = 480
export const EK_H = 847
export const NIEB_UI = '#2F7FC1' // „Idle”
export const ZOLTY_TLO = '#FFD21F' // pauza
export const CZERW_TLO = CZERW_UI
/** miejsce na obrazek drukarki: pełna szerokość ekranu, proporcje 16:9 */
export const OBR_H = (EK_W * 9) / 16
export const OBR_Y: Record<StanHome, number> = { out: 545, idle: 452, pauza: 452, zwykly: 452 }
export type StanHome = 'out' | 'idle' | 'pauza' | 'zwykly'
export type StanEkranu =
  | { e: 'home'; stan: StanHome; obraz?: string; traf?: boolean }
  /** sensory: rozwinięcie listy czujników 0–1 */
  | { e: 'druk'; sensory?: number; traf?: number }
  /** nowy ekran zsuwa się z góry na stary */
  | { e: 'zaslona'; z: StanEkranu; na: StanEkranu; p: number }
  | { e: 'kal'; traf?: boolean }
  | { e: 'biel' }
  | { e: 'przejscie'; z: StanEkranu; na: StanEkranu; r: [number, number, number, number]; p: number }
  // ── ekrany serii (ZT411 i ZT421); model = napis na ekranie startowym i w informacjach o drukarce
  /** komunikat: tło w kolorze stanu (r czerwone, y żółte), tytuł, wiersze, obrazek drukarki, dolne menu */
  | { e: 'alert'; tyt: string; l: string[]; kol: 'r' | 'y'; traf?: boolean }
  /** informacje o drukarce z adresem IP; wifi = stan sieci bezprzewodowej (wiersz zamiast Bluetooth) */
  | { e: 'info'; ip: string; kol?: 'n' | 'r'; model?: string; wifi?: string; traf?: boolean }
  | { e: 'logo'; p: number; model?: string }
  /** menu: karta = żółta zakładka (0 system, 1 sieć, 2 druk, 3 RFID, 4 pliki); pozycja: [nazwa, 0 nagłówek | 1 ustawienie, wartość] */
  | { e: 'lista'; karta: number; nag: string; poz: [string, 0 | 1, string?][]; traf?: number }
  | { e: 'wybor'; karta: number; nag: string; nazwa: string; op: string[]; wyb: number; traf?: number }
  | { e: 'liczba'; karta: number; nag: string; nazwa: string; v: number; min: number; max: number; d?: number; traf?: -1 | 1 }
  /** klawiatura liczb: adres IP albo szerokość etykiety (nag = nagłówek menu, domyślnie Connection) */
  | { e: 'adres'; nazwa: string; v: string; traf?: string; nag?: string }
  | { e: 'reset'; traf?: 0 | 1 }
  /** pozostałe ekrany ZT231 (kroki kalibracji, koniec, temperatura…) w proporcjach ekranu ZT411 */
  | Extract<Ek231, { e: 'krok' | 'koniec' | 'temp' | 'typ' | 'menu' | 'rfidkal' | 'rfidtest' }>
export const klucz = (s: StanEkranu) => JSON.stringify(s)
/** kadry świata wstawiane w ekran główny (nazwa → płótno) */
export const OBRAZY = new Map<string, HTMLCanvasElement>()

/** komunikaty drukarki: tytuł i opis dokładnie jak na ekranie Zebry (kolor tła: czerwony = błąd, żółty = ostrzeżenie) */
export const ALERTY = {
  headOpen: { e: 'alert', tyt: 'Head Open', l: ['Printhead is open.', 'Close the printhead.'], kol: 'r' },
  mediaOut: { e: 'alert', tyt: 'Media Out', l: ['Media is out.', 'Load additional media.'], kol: 'r' },
  ribbonOut: { e: 'alert', tyt: 'Ribbon Out', l: ['Ribbon is out.', 'Replace the ribbon.'], kol: 'r' },
  overTemp: { e: 'alert', tyt: 'Head Over Temp', l: ['Printhead is too hot.', 'All printing is halted.'], kol: 'y' },
  underTemp: { e: 'alert', tyt: 'Head Under Temp', l: ['Printhead is too cold.', 'All printing is halted.'], kol: 'y' },
  cutter: { e: 'alert', tyt: 'Cutter Error', l: ['A cutter error occurred.', 'Restart the printer.'], kol: 'r' },
} satisfies Record<string, StanEkranu>

type C = CanvasRenderingContext2D
/** niebieski ekranu głównego ZT610 (zdjęcia producenta) */
export const NIEB_HOME = '#12B8F2'
export const KOLOR: Record<StanHome, string> = { out: CZERW_TLO, idle: NIEB_HOME, pauza: ZOLTY_TLO, zwykly: NIEB_HOME }
const IO = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2)

/** obrazek ZT610 z ekranu głównego (zdjęcie producenta): jasna obudowa, granatowy przód, okno z prawej, strzałki do obracania */
const bryla = (c: C, x: number, y: number, s: number, strzalki = true) => {
  const u = (a: number) => x + ((a - 460) / 140) * s
  const v = (b: number) => y + ((b - 1052) / 140) * s
  const p = (pts: number[][], kol: string) => {
    c.fillStyle = kol
    c.beginPath()
    pts.forEach(([a, b], i) => (i ? c.lineTo(u(a), v(b)) : c.moveTo(u(a), v(b))))
    c.closePath()
    c.fill()
  }
  p([[330, 922], [388, 919], [470, 915], [598, 915], [598, 1040], [594, 1104], [490, 1190], [470, 1186], [388, 1168], [335, 1160], [328, 1010], [322, 948]], '#F4F5F5')
  p([[480, 916], [598, 915], [598, 1040], [594, 1104], [490, 1190], [480, 1160], [484, 1010]], '#E3E5E6')
  p([[338, 976], [377, 977], [377, 1096], [340, 1094]], '#2E6F8E')
  p([[343, 990], [373, 990], [373, 1056], [343, 1056]], '#15171C')
  for (const a of [342, 353.5, 365]) p([[a, 1068], [a + 9, 1068], [a + 9, 1078], [a, 1078]], '#DDE6EA')
  p([[348, 1108], [362, 1109], [362, 1134], [348, 1132]], '#2E6F8E')
  p([[388, 928], [474, 926], [483, 942], [472, 978], [388, 976], [383, 948]], '#2D3E8C')
  p([[388, 976], [472, 978], [480, 990], [480, 1022], [390, 1016]], '#14161C')
  p([[391, 988], [477, 992], [477, 1000], [391, 995]], '#E9EBEC')
  p([[391, 1003], [478, 1008], [478, 1018], [391, 1012]], '#C3C7CB')
  p([[390, 1018], [480, 1023], [477, 1156], [386, 1142]], '#33458F')
  p([[386, 1144], [477, 1158], [470, 1186], [390, 1168]], '#5F7D93')
  p([[511, 946], [586, 938], [584, 1040], [512, 1070]], '#1B1E26')
  p([[519, 955], [579, 948], [577, 1020], [519, 1045]], '#28407E')
  p([[519, 1046], [577, 1021], [577, 1030], [519, 1057]], '#8B9299')
  p([[526, 1146], [570, 1110], [570, 1118], [530, 1150]], '#6E7478')
  if (!strzalki) return
  c.strokeStyle = '#FFFFFF'
  c.lineWidth = 0.1 * s
  c.lineCap = 'round'
  c.lineJoin = 'round'
  for (const zn of [-1, 1]) {
    c.beginPath()
    c.moveTo(x + zn * 1.62 * s, y - 0.36 * s)
    c.lineTo(x + zn * 1.8 * s, y - 0.18 * s)
    c.lineTo(x + zn * 1.62 * s, y)
    c.stroke()
  }
  c.lineCap = 'butt'
}

const LISTA = ['Print Quality', 'Label Position', 'Sensors', 'Print Station']
const LISTA_S: [string, 0 | 1, string?][] = [['Print Quality', 0], ['Label Position', 0], ['Sensors', 0], ['Manual Calibration', 1], ['Label Sensor', 1, '204'], ['Sensor Type', 1, 'Transmissive'], ['Print: Sensor Profile', 1], ['Print Station', 0]]
export const WIERSZ = (i: number): [number, number, number, number] => [36, 158 + i * 78, 408, 76]
export const KAFEL: [number, number, number, number] = [0, 727, 160, 120]
export const GUZIK: [number, number, number, number] = [36, 730, 408, 84]

// ───────────── ekrany serii ─────────────

const CIEMNY = '#2D2D2D'
const CIEMNY2 = '#262626'
const F = (w: number, s: number) => `${w} ${s}px InterHC, Inter, Arial, sans-serif`
/** tekst zmniejszony tak, żeby zmieścił się w szerokości w */
const miesc = (c: C, t: string, x: number, y: number, s: number, w: number, waga = 650, kol = '#FFFFFF', al: CanvasTextAlign = 'center') => {
  c.font = F(waga, s)
  const m = c.measureText(t).width
  tekst(c, t, x, y, m > w ? (s * w) / m : s, waga, kol, al)
}
const pytajnik = (c: C, x: number, y: number) => {
  c.fillStyle = '#FFFFFF'
  c.beginPath()
  c.arc(x, y, 23, 0, 7)
  c.fill()
  tekst(c, '?', x, y + 12, 34, 700, CIEMNY)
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
/** dotknięty kafel Menu w dolnym pasku ekranu głównego */
const kafelMenu = (c: C) => {
  prost(c, ...KAFEL, ZOLTY_UI)
  c.fillStyle = '#161616'
  c.beginPath()
  c.arc(80, 769, 17, 0, 7)
  c.fill()
  for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) prost(c, 71 + a * 7.5, 764 + b * 8, 4, 4, ZOLTY_UI, 2)
  tekst(c, 'Menu', 80, 817, 27, 650, '#161616')
}
/** nagłówek ekranu głównego jak na zdjęciu producenta: godzina nad nazwą, zakładki Print Status / Printer Info (akt = żółta), cienka jasna linia */
const gora = (c: C, akt: 0 | 1) => {
  const X = EK_W / 2
  prost(c, 0, 0, EK_W, 158, '#22252C')
  tekst(c, '15:10', X, 38, 27, 650)
  tekst(c, 'Home', X, 69, 31, 700)
  prost(c, akt * X, 82, X, 76, '#FFE65E')
  for (const i of [0, 1]) tekst(c, ['Print Status', 'Printer Info'][i], X * (0.5 + i), 131, 30, akt === i ? 700 : 650, akt === i ? '#4A3B00' : '#FFFFFF')
  prost(c, 0, 157, EK_W, 3, '#DCE3E6')
}
/** sieć Connection › Networks (do ekranu reset i list w filmach) */
export const LISTA_SIEC: [string, 0 | 1, string?][] = [
  ['Networks', 0],
  ['Reset Network', 1],
  ['Primary Network', 1, 'Wired'],
  ['Wired', 0],
  ['WLAN', 0],
  ['Bluetooth', 0],
]
/** Print › Print Quality z ustawieniami (wartości przykładowe) */
export const LISTA_JAKOSC = (o: { ciemnosc?: string; predkosc?: string; typ?: string; etykieta?: string } = {}): [string, 0 | 1, string?][] => [
  ['Print Quality', 0],
  ['Darkness', 1, o.ciemnosc ?? '20.0'],
  ['Print Speed', 1, o.predkosc ?? '6.0'],
  ['Print Type', 1, o.typ ?? 'Thermal Transfer'],
  ['Label Type', 1, o.etykieta ?? 'Gap/Notch'],
  ['Label Position', 0],
  ['Sensors', 0],
  ['Print Station', 0],
]
/** Print › Sensors */
export const LISTA_CZUJNIKI: [string, 0 | 1, string?][] = [
  ['Print Quality', 0],
  ['Label Position', 0],
  ['Sensors', 0],
  ['Manual Calibration', 1],
  ['Label Sensor', 1, '204'],
  ['Sensor Type', 1, 'Transmissive'],
  ['Print: Sensor Profile', 1],
  ['Print Station', 0],
]
/** wysokość wiersza i (lista) i opcji i (wybór) na ekranie, w pikselach od góry (środek wiersza) */
export const Y_LISTA = (i: number) => 158 + i * 78 + 38
export const Y_WYBOR = (i: number) => 232 + i * 78 + 38

/** ekran ZT231 (480 × 800) w proporcjach ZT411: rozciągnięty w pionie, niebieskie tło w odcieniu ZT411 */
const zZt231 = (c: C, s: Ek231) => {
  const m = c.getTransform()
  const sk = Math.max(1, Math.round(Math.hypot(m.a, m.b) * 2) / 2)
  const k = document.createElement('canvas')
  k.width = Math.round(EK_W * sk)
  k.height = Math.round(H231 * sk)
  const q = k.getContext('2d')!
  q.scale(sk, sk)
  rysuj231(q, s)
  // przekolorowanie: błękit ZT231 → błękit ZT411 (z wygładzonymi brzegami)
  const d = q.getImageData(0, 0, k.width, k.height)
  const A = [0x00, 0x7c, 0xb0]
  const B = [0x2f, 0x7f, 0xc1]
  const v = d.data
  for (let i = 0; i < v.length; i += 4) {
    const o = Math.abs(v[i] - A[0]) + Math.abs(v[i + 1] - A[1]) + Math.abs(v[i + 2] - A[2])
    if (o > 90) continue
    const w = 1 - o / 90
    for (let j = 0; j < 3; j++) v[i + j] = Math.round(v[i + j] + (B[j] - A[j]) * w)
  }
  q.putImageData(d, 0, 0)
  c.drawImage(k, 0, 0, EK_W, EK_H)
}

/** ekrany serii; zwraca false, gdy stan rysuje dalsza część rysujEkran */
const seria = (c: C, s: StanEkranu): boolean => {
  const X = EK_W / 2
  if (s.e === 'alert') {
    // jak ekran główny przy Media Out: kolor stanu, tytuł, opis, obrazek drukarki i dolne menu
    const kol = s.kol === 'r' ? CZERW_TLO : ZOLTY_STAN
    const tx = s.kol === 'r' ? '#FFFFFF' : '#161616'
    prost(c, 0, 0, EK_W, EK_H, kol)
    bryla(c, X, OBR_Y.out + 20, 92)
    gora(c, 0)
    miesc(c, s.tyt, X, 250, 74, EK_W - 40, 780, tx)
    s.l.forEach((l, i) => miesc(c, l, X, 312 + i * 42, 32, EK_W - 40, 550, tx))
    c.save()
    c.translate(0, 47)
    dolneMenu(c)
    c.restore()
    if (s.traf) kafelMenu(c)
    return true
  }
  if (s.e === 'info') {
    prost(c, 0, 0, EK_W, EK_H, s.kol === 'r' ? CZERW_TLO : NIEB_HOME)
    gora(c, 1)
    const W: [string, string][] = [
      ['Printer', `${s.model ?? 'ZT610'}-203dpi ZPL`],
      [s.wifi ? 'Active IP (Wireless)' : 'Active IP (Wired)', s.ip],
      s.wifi ? ['WLAN Status', s.wifi] : ['Bluetooth MAC', '00:07:4D:00:00:00'],
      ['Link-OS Version', '6.0'],
      ['Firmware', 'V92.21.00Z'],
    ]
    W.forEach(([a, b], i) => {
      const y = 184 + i * 104
      const ak = i === 1
      prost(c, 24, y, EK_W - 48, 94, ak ? '#FFFFFF' : CIEMNY2)
      tekst(c, a, 46, y + 36, 24, 550, ak ? '#161616' : '#C9D3D8', 'left')
      miesc(c, b, 46, y + 76, ak ? 38 : 29, EK_W - 92, 720, ak ? '#161616' : '#FFFFFF', 'left')
    })
    c.save()
    c.translate(0, 47)
    dolneMenu(c)
    c.restore()
    if (s.traf) kafelMenu(c)
    return true
  }
  if (s.e === 'logo') {
    prost(c, 0, 0, EK_W, EK_H, '#0C0D0E')
    tekst(c, s.model ?? 'ZT610', X, 410, 92, 750)
    prost(c, 90, 472, EK_W - 180, 10, '#3A3D40', 5)
    prost(c, 90, 472, Math.max(10, (EK_W - 180) * s.p), 10, '#FFFFFF', 5)
    return true
  }
  if (s.e === 'lista' || s.e === 'wybor' || s.e === 'liczba') {
    prost(c, 0, 0, EK_W, EK_H, NIEB_UI)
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
        c.arc(x, 420, 46, 0, 7)
        c.fill()
        prost(c, x - 22, 415, 44, 10, CIEMNY, 3)
        if (zn > 0) prost(c, x - 5, 398, 10, 44, CIEMNY, 3)
      }
      const f = (v: number) => v.toFixed(s.d ?? 0)
      tekst(c, f(s.v), X, 452, 92, 650)
      tekst(c, f(s.min), 52, 578, 25, 550, '#FFFFFF', 'left')
      tekst(c, f(s.max), EK_W - 52, 578, 25, 550, '#FFFFFF', 'right')
      prost(c, 48, 596, EK_W - 96, 30, '#FFFFFF', 6)
      prost(c, 48 + (EK_W - 96 - 30) * ((s.v - s.min) / (s.max - s.min)), 582, 30, 58, CIEMNY, 7)
      for (let i = 0; i < 3; i++) prost(c, X - 24, 770 + i * 14, 48, 7, '#FFFFFF', 3)
    }
    return true
  }
  if (s.e === 'adres') {
    prost(c, 0, 0, EK_W, EK_H, NIEB_UI)
    naglowek(c, s.nag ?? 'Connection', '11:38')
    tekst(c, s.nazwa, X, 138, 32, 650)
    prost(c, 36, 164, 408, 92, '#FFFFFF')
    miesc(c, s.v || ' ', X, 227, 46, 380, 720, '#161616')
    const K = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '✓']
    K.forEach((k, i) => {
      const x = 36 + (i % 3) * 138
      const y = 284 + Math.floor(i / 3) * 134
      const t = s.traf === k
      prost(c, x, y, 132, 128, t ? ZOLTY_UI : k === '✓' ? '#FFFFFF' : CIEMNY)
      const kol = t || k === '✓' ? '#161616' : '#FFFFFF'
      if (k === '✓') ptaszek(c, x + 66, y + 64, 24, kol, 11)
      else tekst(c, k, x + 66, y + 82, 52, 600, kol)
    })
    return true
  }
  if (s.e === 'reset') {
    rysujEkran(c, { e: 'lista', karta: 1, nag: 'Connection', poz: LISTA_SIEC })
    prost(c, 0, 0, EK_W, EK_H, 'rgba(0,0,0,.55)')
    prost(c, 24, 260, EK_W - 48, 190, CIEMNY)
    tekst(c, 'Reset Network', X, 314, 36, 700)
    tekst(c, 'You are about to reset your', X, 362, 26, 500)
    tekst(c, 'network. Are you sure?', X, 398, 26, 500)
    for (const i of [0, 1]) prost(c, 24 + i * 216, 450, 216, 92, s.traf === i ? ZOLTY_UI : '#FFFFFF')
    prost(c, X - 1, 450, 2, 92, '#9AA0A3')
    krzyzyk(c, 132, 496, 20, CIEMNY, 9)
    ptaszek(c, 348, 496, 23, CIEMNY, 10)
    return true
  }
  if (s.e === 'krok' || s.e === 'koniec' || s.e === 'temp' || s.e === 'typ' || s.e === 'menu' || s.e === 'rfidkal' || s.e === 'rfidtest') {
    zZt231(c, s)
    return true
  }
  return false
}
void NIEB

export const rysujEkran = (c: C, s: StanEkranu) => {
  c.save()
  c.lineCap = 'butt'
  if (seria(c, s)) return void c.restore()
  const X = EK_W / 2
  if (s.e === 'biel') prost(c, 0, 0, EK_W, EK_H, '#FFFFFF')
  if (s.e === 'home') {
    const kol = KOLOR[s.stan]
    const tx = s.stan === 'pauza' ? '#161616' : '#FFFFFF'
    prost(c, 0, 0, EK_W, EK_H, kol)
    const y = OBR_Y[s.stan]
    const o = s.obraz ? OBRAZY.get(s.obraz) : undefined
    if (o) c.drawImage(o, 0, y - OBR_H / 2, EK_W, OBR_H)
    else bryla(c, X, y, 92)
    gora(c, 0)
    if (s.stan === 'out') {
      tekst(c, 'Media Out', X, 250, 74, 780, tx)
      tekst(c, 'Media is out.', X, 312, 32, 550, tx)
      tekst(c, 'Load additional media.', X, 354, 32, 550, tx)
    } else tekst(c, s.stan === 'pauza' ? 'Paused' : 'Idle', X, 226, 48, 700, tx)
    c.save()
    c.translate(0, 47)
    dolneMenu(c)
    c.restore()
    if (s.traf) kafelMenu(c)
  }
  if (s.e === 'druk' || s.e === 'kal') {
    prost(c, 0, 0, EK_W, EK_H, NIEB_UI)
    naglowek(c, 'Print', '15:11')
    karty(c, 2)
  }
  if (s.e === 'druk') {
    const e = s.sensory ?? 0
    const ile = LISTA_S.length - LISTA.length
    const wiersz = ([n, b, d]: [string, 0 | 1, string?], i: number, dy: number) => {
      const [x, y0, w, h] = WIERSZ(i)
      const y = y0 + dy
      const traf = s.traf === i
      prost(c, x, y, w, h, traf ? ZOLTY_UI : b ? '#FFFFFF' : '#2D2D2D')
      const kol = b || traf ? '#161616' : '#FFFFFF'
      if (b) serce(c, 62, y + 37, 12)
      tekst(c, n, 92, d ? y + 35 : y + 48, 30, 680, kol, 'left')
      if (d) tekst(c, d, 92, y + 64, 24, 500, kol, 'left')
    }
    // podlista wysuwa się spod wiersza „Sensors” i spycha ostatni wiersz
    const H = ile * 78
    c.save()
    c.beginPath()
    c.rect(0, WIERSZ(3)[1], EK_W, H * e)
    c.clip()
    LISTA_S.slice(3, 3 + ile).forEach((l, i) => wiersz(l, 3 + i, -H * (1 - e)))
    c.restore()
    LISTA_S.slice(0, 3).forEach((l, i) => wiersz(l, i, 0))
    wiersz(LISTA_S[LISTA_S.length - 1], LISTA_S.length - 1, -H * (1 - e))
  }
  if (s.e === 'kal') {
    prost(c, 36, 178, 408, 636, '#262626')
    tekst(c, 'Manual Calibration', 60, 236, 34, 720, '#FFFFFF', 'left')
    ;['This procedure adjusts the', 'sensitivity of the media and', 'ribbon sensors.', '', 'All steps must be performed', 'even if only one sensor', 'requires adjustment.'].forEach((l, i) => tekst(c, l, 60, 292 + i * 40, 26, 500, '#FFFFFF', 'left'))
    prost(c, ...GUZIK, s.traf ? ZOLTY_UI : '#FFFFFF')
    kalIkona(c, 78, GUZIK[1] + 42, 14)
    tekst(c, 'Start Calibration', X + 18, GUZIK[1] + 54, 34, 720, '#161616')
  }
  if (s.e === 'zaslona') {
    const y = EK_H * IO(Math.max(0, Math.min(1, s.p)))
    rysujEkran(c, s.z)
    c.save()
    c.beginPath()
    c.rect(0, 0, EK_W, y)
    c.clip()
    rysujEkran(c, s.na)
    c.restore()
  }
  if (s.e === 'przejscie') {
    // dotknięty element rośnie do całego ekranu, a w nim od razu widać następną stronę
    const e = IO(Math.max(0, Math.min(1, s.p)))
    const [rx, ry, rw, rh] = s.r
    const sk = 1 + 0.16 * e
    const ox = rx + rw / 2
    const oy = ry + rh / 2
    c.save()
    c.translate(ox, oy)
    c.scale(sk, sk)
    c.translate(-ox, -oy)
    rysujEkran(c, s.z)
    c.restore()
    c.fillStyle = `rgba(0,0,0,${0.5 * e})`
    c.fillRect(0, 0, EK_W, EK_H)
    const x = rx * (1 - e)
    const y = ry * (1 - e)
    const w = rw + (EK_W - rw) * e
    const h = rh + (EK_H - rh) * e
    c.save()
    c.beginPath()
    c.rect(x, y, w, h)
    c.clip()
    c.globalAlpha = Math.min(1, s.p / 0.16)
    c.fillStyle = s.na.e === 'biel' ? '#FFFFFF' : ZOLTY_UI
    c.fillRect(x, y, w, h)
    c.globalAlpha = 1
    if (s.na.e !== 'biel') {
      c.globalAlpha = Math.max(0, Math.min(1, (s.p - 0.12) / 0.25))
      c.translate(x, y)
      c.scale(w / EK_W, w / EK_W)
      rysujEkran(c, s.na)
    }
    c.restore()
  }
  c.restore()
}
