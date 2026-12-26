// Ekrany ZD620 (kolorowy wyświetlacz z przyciskami) i ZD621 (ekran dotykowy) rysowane w kodzie według grafik z instrukcji Zebry.
// Teksty komunikatów są dosłownie takie jak na drukarce.

type C = CanvasRenderingContext2D
const F = (w: number, s: number) => `${w} ${s}px InterHC, Inter, Arial, sans-serif`
const prost = (c: C, x: number, y: number, w: number, h: number, kol: string, r = 0) => { c.fillStyle = kol; c.beginPath(); if (r) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); c.fill() }
const tekst = (c: C, t: string, x: number, y: number, s: number, w = 600, kol = '#FFFFFF', al: CanvasTextAlign = 'center') => { c.font = F(w, s); c.fillStyle = kol; c.textAlign = al; c.textBaseline = 'alphabetic'; c.fillText(t, x, y) }

// ───────── ekran dotykowy ZD621: 482 × 272
export const DOT = { w: 482, h: 272 }
export const UI = { nieb: '#2A6390', ciem: '#232323', zol: '#F5D547', czer: '#D73A2E' }
export type StanDotyku =
  | { e: 'home'; stan?: 'idle' | 'blad' | 'pauza' | 'druk'; napis?: string }
  /** czerwony komunikat: tytuł i dwa wiersze */
  | { e: 'alert'; tyt: string; l: string[]; traf?: 0 | 1 }
  /** Home → Printer Info: adres IP i wersje (układ i nagłówki z instrukcji ZD621) */
  | { e: 'info'; ip?: string }
  /** Menu → System: lista ustawień; traf = podświetlony wiersz 0..4 (2 = Screen Calibration, 3 = Restore Defaults) */
  | { e: 'system'; traf?: number }
  /** Wizards: lista kreatorów; traf = podświetlony wiersz 0..4 */
  | { e: 'kreatory'; traf?: number }
  | { e: 'czern' }
export const ALERTY: Record<string, { tyt: string; l: string[] }> = {
  otwarta: { tyt: 'Head Open', l: ['Printhead is open.', 'Close the printhead.'] },
  etykiety: { tyt: 'Media Out', l: ['Media is Out', 'Please Load Media'] },
  tasma: { tyt: 'Ribbon Out', l: ['Ribbon is out', 'Replace the ribbon.'] },
  noz: { tyt: 'Cutter Error', l: ['A cutter error occurred.', 'Restart the printer.'] },
  goraca: { tyt: 'Head Over Temp', l: ['Printhead is too hot.', 'All printing is halted.'] },
  zimna: { tyt: 'Head Under Temp', l: ['Printhead is too cold.', 'All printing is halted.'] },
  pamiec: { tyt: 'Out of Memory Storing Format', l: ['Format not stored.', 'Out of memory.'] },
}
/** drukarka z ekranem dotykowym na ekranie głównym */
const drukarka = (c: C) => {
  const w = (P: number[][], kol: string) => { c.fillStyle = kol; c.beginPath(); P.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill() }
  w([[92, 97], [182, 97], [190, 128], [193, 146], [193, 205], [184, 214], [90, 214], [80, 205], [80, 146], [84, 128]], '#8E9496')
  w([[94, 97], [180, 97], [187, 126], [87, 126]], '#A9AEB0')
  w([[100, 96], [174, 96], [176, 100], [98, 100]], '#1E2124')
  prost(c, 108, 105, 58, 17, '#DDE3E8', 1)
  prost(c, 172, 106, 5, 4, '#E8EAEA', 1)
  prost(c, 172.6, 112, 5, 4, '#E8EAEA', 1)
  prost(c, 173.2, 118, 5, 4, '#E8EAEA', 1)
  c.fillStyle = '#E8EAEA'
  c.beginPath(); c.arc(101, 109, 2.6, 0, 7); c.fill()
  prost(c, 86, 145, 101, 66, '#35383B', 9)
  prost(c, 92, 178, 89, 3, '#141618')
  prost(c, 170, 153, 9, 8, '#C9CDCF', 1.5)
  prost(c, 88, 208, 97, 8, '#2A2D30', 3)
}
const szewron = (c: C, x: number, y: number, z: 1 | -1) => { c.strokeStyle = '#FFFFFF'; c.lineWidth = 3.4; c.lineCap = 'butt'; c.lineJoin = 'miter'; c.beginPath(); c.moveTo(x - 5 * z, y - 10); c.lineTo(x + 5 * z, y); c.lineTo(x - 5 * z, y + 10); c.stroke() }
/** prawa kolumna ekranu głównego: zakładki (0 = Print Status, 1 = Printer Info), Menu, Wizards, Shortcuts */
const prawa = (c: C, zak: 0 | 1) => {
  prost(c, 272.5, 44, 1.4, 228, '#E4E6E7')
  prost(c, zak ? 378 : 274, 44, zak ? 104 : 103, 43, UI.zol)
  tekst(c, 'Print Status', 325.5, 72, 17, zak ? 650 : 700, zak ? '#FFFFFF' : '#1B1B1B')
  tekst(c, 'Printer Info', 430, 72, 17, zak ? 700 : 650, zak ? '#1B1B1B' : '#FFFFFF')
  for (const y of [43.4, 87.4, 148.6, 210]) prost(c, y < 44 ? 0 : 274, y, 482, 1.3, '#D5D8DA')
  // Menu, Wizards, Shortcuts
  c.fillStyle = '#FFFFFF'
  c.beginPath(); c.arc(378, 108, 10, 0, 7); c.fill()
  c.fillStyle = UI.ciem
  for (const i of [-1, 0, 1]) for (const j of [-0.5, 0.5]) { c.beginPath(); c.arc(378 + i * 5, 108 + j * 5, 1.5, 0, 7); c.fill() }
  tekst(c, 'Menu', 378, 136, 17, 650)
  prost(c, 367.5, 160, 10, 15, '#FFFFFF', 1)
  prost(c, 379, 160, 10, 15, '#FFFFFF', 1)
  prost(c, 367, 176.4, 22.4, 2.2, '#FFFFFF')
  prost(c, 383, 160, 3, 7, UI.ciem)
  tekst(c, 'Wizards', 378, 198, 17, 650)
  c.strokeStyle = '#FFFFFF'
  c.lineWidth = 1.8
  c.strokeRect(370, 221, 16.6, 18)
  c.fillStyle = '#FFFFFF'
  c.beginPath(); c.moveTo(374, 224.4); c.lineTo(382.6, 224.4); c.lineTo(382.6, 236); c.lineTo(378.3, 231.8); c.lineTo(374, 236); c.fill()
  tekst(c, 'Shortcuts', 378, 259, 17, 650)
}
const home = (c: C, stan: 'idle' | 'blad' | 'pauza' | 'druk', napis?: string) => {
  const tlo = { idle: UI.nieb, blad: UI.czer, pauza: '#E9B91D', druk: UI.nieb }[stan]
  prost(c, 0, 0, 482, 272, UI.ciem)
  tekst(c, '20:09', 241, 17, 13.5, 600)
  tekst(c, 'Home', 241, 35, 17, 700)
  prost(c, 0, 44, 273, 228, tlo)
  c.save()
  c.beginPath(); c.rect(0, 44, 273, 228); c.clip()
  c.fillStyle = 'rgba(255,255,255,.05)'
  c.beginPath(); c.arc(136, 158, 106, 0, 7); c.fill()
  c.restore()
  tekst(c, napis ?? { idle: 'Idle', blad: 'Error', pauza: 'Paused', druk: 'Printing' }[stan], 136, 77, 18, 700)
  drukarka(c)
  szewron(c, 43, 158, -1)
  szewron(c, 230, 158, 1)
  prost(c, 91, 238, 91, 20, UI.ciem, 10)
  tekst(c, 'Reprint', 136.5, 253, 14.5, 650)
  prawa(c, 0)
}
const domek = (c: C, x: number, y: number) => { c.fillStyle = '#FFFFFF'; c.beginPath(); c.moveTo(x - 12, y + 1); c.lineTo(x, y - 10); c.lineTo(x + 12, y + 1); c.lineTo(x + 8.6, y + 1); c.lineTo(x + 8.6, y + 10); c.lineTo(x + 2.6, y + 10); c.lineTo(x + 2.6, y + 3.4); c.lineTo(x - 2.6, y + 3.4); c.lineTo(x - 2.6, y + 10); c.lineTo(x - 8.6, y + 10); c.lineTo(x - 8.6, y + 1); c.fill() }
const wstecz = (c: C) => { c.strokeStyle = '#FFFFFF'; c.lineWidth = 3; c.lineCap = 'butt'; c.lineJoin = 'miter'; c.beginPath(); c.moveTo(36, 22); c.lineTo(18, 22); c.moveTo(27, 12); c.lineTo(17.4, 22); c.lineTo(27, 32); c.stroke() }
const info = (c: C, ip = '111.222.333.444') => {
  prost(c, 0, 0, 482, 272, UI.ciem)
  tekst(c, '20:36', 241, 17, 13.5, 600)
  tekst(c, 'Home', 241, 35, 17, 700)
  prost(c, 0, 44, 273, 228, UI.nieb)
  const W: [string, string][] = [['Printer', 'Awesome Printer'], ['Active IP (Wired)', ip], ['Bluetooth MAC Address', 'A0:E6:F8:2E:E7:38'], ['Link-OS Version', 'X.X']]
  W.forEach(([a, b], i) => {
    const y = 61 + i * 52.4
    tekst(c, a, 136, y, 14, 700)
    tekst(c, b, 136, y + 23.5, 17, 450)
    prost(c, 33, y + 33, 217, 1, 'rgba(255,255,255,.85)')
  })
  c.save()
  c.beginPath(); c.rect(0, 44, 273, 228); c.clip()
  tekst(c, 'Firmware', 136, 270.5, 14, 700)
  c.restore()
  prawa(c, 1)
}
const system = (c: C, traf?: number) => {
  prost(c, 0, 0, 482, 272, UI.ciem)
  tekst(c, '04:24 AM', 213, 17, 13.5, 600)
  tekst(c, 'System', 213, 35, 17, 700)
  wstecz(c)
  domek(c, 389, 23)
  prost(c, 0, 44, 273, 228, UI.nieb)
  prost(c, 21, 44, 230, 228, '#FFFFFF')
  const L: [string, string?][] = [['Head Close Action', 'No Motion'], ['Display Orientation', '0'], ['Screen Calibration'], ['Restore Defaults'], ['Print: System Settings']]
  L.forEach(([a, b], i) => {
    const y = 46.5 + i * 44.2
    if (i === traf) prost(c, 21, y - 2, 230, 43.4, UI.zol)
    c.save()
    c.translate(35.5, y + 21.5)
    c.fillStyle = '#232323'
    c.beginPath(); c.moveTo(0, 8.4); c.bezierCurveTo(-13, -1, -9.4, -8.4, -4.8, -8.2); c.bezierCurveTo(-2, -8.2, -0.6, -6.6, 0, -5.2); c.bezierCurveTo(0.6, -6.6, 2, -8.2, 4.8, -8.2); c.bezierCurveTo(9.4, -8.4, 13, -1, 0, 8.4); c.fill()
    prost(c, -3.6, -1.7, 7.2, 1.9, '#FFFFFF')
    prost(c, -0.95, -4.4, 1.9, 7.2, '#FFFFFF')
    c.restore()
    tekst(c, a, 51, y + (b ? 18.5 : 26.5), 15.5, 700, '#1B1B1B', 'left')
    if (b) tekst(c, b, 51, y + 35, 14, 550, '#1B1B1B', 'left')
    prost(c, 21, y + 41.4, 230, 2, '#B9BDBF')
  })
  // Menu, Wizards, Shortcuts i kolumna ikon
  prost(c, 272.5, 44, 1.4, 228, '#E4E6E7')
  prost(c, 274, 45, 152.4, 75, UI.zol)
  const ik = (y: number, kol: string, f: () => void) => { c.save(); c.translate(350.5, y); c.fillStyle = c.strokeStyle = kol; f(); c.restore() }
  ik(71, '#1B1B1B', () => { c.beginPath(); c.arc(0, 0, 10.5, 0, 7); c.fill(); c.fillStyle = UI.zol; for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) { c.beginPath(); c.arc(i * 4.6, j * 4.6, 1.3, 0, 7); c.fill() } })
  tekst(c, 'Menu', 350.5, 101, 16.5, 700, '#1B1B1B')
  ik(146, '#FFFFFF', () => { prost(c, -10.4, -8.6, 9.8, 15, '#FFFFFF', 1); prost(c, 0.8, -8.6, 9.8, 15, '#FFFFFF', 1); prost(c, -11, 7.6, 22, 2, '#FFFFFF'); prost(c, 4.6, -8.6, 2.8, 7, UI.ciem) })
  tekst(c, 'Wizards', 350.5, 177, 16.5, 700)
  ik(222, '#FFFFFF', () => { c.lineWidth = 1.8; c.strokeRect(-8, -9.4, 16, 18.4); c.beginPath(); c.moveTo(-4.2, -6); c.lineTo(4.2, -6); c.lineTo(4.2, 6.4); c.lineTo(0, 2.4); c.lineTo(-4.2, 6.4); c.fill() })
  tekst(c, 'Shortcuts', 350.5, 253, 16.5, 700)
  for (const y of [119.6, 195.6]) prost(c, 274, y, 152.4, 1.3, '#D5D8DA')
  prost(c, 0, 43.4, 427, 1.3, '#D5D8DA')
  prost(c, 426.4, 0, 1.3, 272, '#D5D8DA')
  prost(c, 427.7, 0, 54.3, 54, UI.zol)
  for (const y of [54, 108.4, 163.4, 218.4]) prost(c, 427, y, 55, 1.3, '#D5D8DA')
  const kol = (i: number, f: () => void) => { c.save(); c.translate(454.6, [27, 82, 136.6, 191.4, 246][i]); c.fillStyle = c.strokeStyle = i ? '#FFFFFF' : '#1B1B1B'; f(); c.restore() }
  kol(0, () => { for (let i = 0; i < 8; i++) { c.save(); c.rotate((i * Math.PI) / 4); c.fillRect(-4.2, -17, 8.4, 9); c.restore() } c.beginPath(); c.arc(0, 0, 12.6, 0, 7); c.fill(); c.fillStyle = UI.zol; c.beginPath(); c.arc(0, 0, 6, 0, 7); c.fill() })
  kol(1, () => { c.fillRect(-7, -17, 14, 11); for (const x of [-17, -5.5, 6]) c.fillRect(x, 6, 11, 10); c.fillRect(-1.3, -6, 2.6, 12); c.fillRect(-12.8, -1.2, 25.6, 2.4); c.fillRect(-12.8, -1.2, 2.6, 8); c.fillRect(10.2, -1.2, 2.6, 8) })
  kol(2, () => { c.lineWidth = 2.6; c.strokeRect(-10, -15, 20, 8); prost(c, -16, -7, 32, 16, '#FFFFFF', 2); prost(c, -10, 1, 20, 14, UI.ciem); c.strokeRect(-10, 1, 20, 14); c.fillRect(-6, 5, 12, 2); c.fillRect(-6, 9.4, 12, 2) })
  kol(3, () => { c.fillRect(-16, -2, 32, 4); c.beginPath(); c.arc(0, 0, 5.4, 0, 7); c.fill(); c.lineWidth = 2.6; for (const s of [-1, 1]) for (const q of [10, 15]) { c.beginPath(); c.arc(0, 0, q, s * 1.57 - 0.75, s * 1.57 + 0.75); c.stroke() } })
  kol(4, () => { c.beginPath(); c.moveTo(-18, -12); c.lineTo(-5, -12); c.lineTo(-2, -8); c.lineTo(18, -8); c.lineTo(18, 14); c.lineTo(-18, 14); c.fill() })
}
const kreatory = (c: C, traf?: number) => {
  prost(c, 0, 0, 482, 272, UI.nieb)
  prost(c, 0, 0, 482, 44, UI.ciem)
  tekst(c, '20:47', 241, 17, 13.5, 600)
  tekst(c, 'Wizards', 241, 35, 17, 700)
  domek(c, 447, 23)
  ;['Set All Wizard', 'System', 'Connection', 'Print', 'RFID'].forEach((a, i) => {
    prost(c, 12, 44.6 + i * 44, 230, 43, i === traf ? UI.zol : UI.ciem)
    tekst(c, a, 26, 71.5 + i * 44, 14.5, 700, i === traf ? '#1B1B1B' : '#FFFFFF', 'left')
  })
  tekst(c, 'Introduction', 367, 73, 17.5, 700)
  c.fillStyle = '#FFFFFF'
  c.beginPath(); c.arc(455, 66, 13.4, 0, 7); c.fill()
  tekst(c, '?', 455, 73.4, 20, 750, UI.nieb)
  tekst(c, 'Choose a Wizard', 367, 99, 15, 500)
  ;['Choose a setup Wizard to run.', 'Choosing "Set All Wizards" will', 'run all Wizards in order.'].forEach((a, i) => tekst(c, a, 263, 120 + i * 21, 14, 500, '#FFFFFF', 'left'))
}
export const rysujDotyk = (c: C, s: StanDotyku) => {
  if (s.e === 'czern') return prost(c, 0, 0, 482, 272, '#050607')
  if (s.e === 'home') return home(c, s.stan ?? 'idle', s.napis)
  if (s.e === 'info') return info(c, s.ip)
  if (s.e === 'system') return system(c, s.traf)
  if (s.e === 'kreatory') return kreatory(c, s.traf)
  home(c, 'blad')
  prost(c, 274, 44, 208, 228, 'rgba(150,28,26,.72)')
  prost(c, 0, 44, 273, 228, 'rgba(215,58,46,.55)')
  prost(c, 0, 0, 482, 163, UI.ciem)
  c.fillStyle = '#E03326'
  c.beginPath(); c.arc(241, 23, 10, 0, 7); c.fill()
  tekst(c, '!', 241, 29, 17, 800)
  c.fillStyle = '#FFFFFF'
  c.beginPath(); c.arc(250.4, 16, 7, 0, 7); c.fill()
  tekst(c, '1', 250.4, 20.4, 12, 750, '#1B1B1B')
  prost(c, 0, 39, 482, 5, UI.czer)
  tekst(c, s.tyt, 241, 74, 19, 700)
  s.l.forEach((t, i) => tekst(c, t, 241, 111 + i * 21, 15, 550))
  prost(c, 0, 163, 239.6, 46, s.traf === 0 ? '#F5D547' : '#FFFFFF')
  prost(c, 240.8, 163, 241.2, 46, s.traf === 1 ? '#F5D547' : '#FFFFFF')
  c.strokeStyle = '#2D2D2D'
  c.lineWidth = 4
  c.beginPath(); c.moveTo(111, 177); c.lineTo(129, 195); c.moveTo(129, 177); c.lineTo(111, 195); c.stroke()
  tekst(c, 'Help', 361, 192, 18, 700, '#1B1B1B')
}

// ───────── kolorowy wyświetlacz ZD620: 420 × 316
export const LCD = { w: 420, h: 316 }
export type StanWysw =
  | { e: 'gotowa' }
  /** komunikat w dwóch wierszach jak w tabeli z instrukcji */
  | { e: 'kom'; l: string[]; kol?: string }
  | { e: 'menu'; wyb?: number }
  | { e: 'czern' }
export const KOMUNIKATY: Record<string, string[]> = {
  otwarta: ['HEAD OPEN', 'CLOSE HEAD'],
  etykiety: ['MEDIA OUT', 'LOAD MEDIA'],
  tasma: ['ALERT', 'RIBBON OUT'],
  noz: ['ERROR CONDITION', 'CUT ERROR'],
  goraca: ['PRINTHEAD OVER TEMP', 'PRINTING HALTED'],
  zimna: ['PRINTHEAD UNDER TEMP', 'PRINTING HALTED'],
  termistor: ['THERMISTOR', 'REPLACE PRINTHEAD'],
  stop: ['PRINTHEAD SHUTDOWN', 'PRINTING HALTED'],
  pamiec: ['OUT OF MEMORY', 'STORING GRAPHIC'],
}
const MENU = ['SETTINGS', 'TOOLS', 'NETWORK', 'RFID', 'LANGUAGE', 'SENSORS', 'PORTS', 'BLUETOOTH']
/** adres na ekranie głównym ZD620: taki jak na zdjęciu Zebry; film o sieci wpisuje ten sam, co w raporcie */
export const adresEkranu = { tx: '168.192.0.1' }
export const rysujWysw = (c: C, s: StanWysw) => {
  prost(c, 0, 0, 420, 316, '#000000')
  if (s.e === 'czern') return
  const L = F(560, 27)
  const napis = (t: string, x: number, y: number, r: number, al: CanvasTextAlign = 'center', kol = '#F4F6F7') => { c.font = L.replace('27px', `${r}px`); c.fillStyle = kol; c.textAlign = al; c.textBaseline = 'alphabetic'; (c as unknown as { letterSpacing: string }).letterSpacing = '0.6px'; const m = c.measureText(t).width; if (m > 404) c.font = L.replace('27px', `${(r * 404) / m}px`); c.fillText(t, x, y) }
  if (s.e === 'menu') {
    const g = c.createLinearGradient(0, 0, 0, 264)
    g.addColorStop(0, '#000008'); g.addColorStop(0.5, '#0C1C50'); g.addColorStop(1, '#050A20')
    prost(c, 0, 0, 420, 264, '#000')
    c.fillStyle = g
    c.fillRect(0, 26, 420, 238)
  }
  napis('ZEBRA', 5, 38, 27, 'left')
  napis('ZD620', 416, 38, 27, 'right')
  if (s.e === 'gotowa') {
    napis('PRINTER READY', 206, 114, 27)
    napis('V84.20.05ZP37288', 206, 194, 26)
    napis(adresEkranu.tx, 206, 228, 26)
  }
  if (s.e === 'kom') s.l.forEach((t, i) => napis(t, 210, 122 + i * 46, 32, 'center', s.kol ?? '#F4F6F7'))
  if (s.e === 'menu') {
    napis('HOME MENU', 210, 84, 27)
    MENU.forEach((_, i) => {
      const [x, y] = [68 + (i % 4) * 95, i < 4 ? 142 : 222]
      const z = i === (s.wyb ?? 0) ? '#FFE84A' : '#E9D83A'
      c.strokeStyle = z
      c.fillStyle = z
      c.lineWidth = i === (s.wyb ?? 0) ? 5 : 3
      c.strokeRect(x - 30, y - 32, 60, 64)
      c.lineWidth = 4
      c.beginPath()
      if (i === 0) { c.arc(x, y, 14, 0, 7); for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4; c.moveTo(x + 14 * Math.cos(a), y + 14 * Math.sin(a)); c.lineTo(x + 21 * Math.cos(a), y + 21 * Math.sin(a)) } }
      else if (i === 1) { c.moveTo(x - 11, y - 18); c.lineTo(x - 11, y + 20); c.moveTo(x + 11, y - 6); c.lineTo(x + 11, y + 20); c.moveTo(x + 2, y - 18); c.lineTo(x + 20, y - 18); c.moveTo(x - 19, y - 18); c.lineTo(x - 3, y - 10) }
      else if (i === 2) { c.rect(x - 6, y - 20, 12, 10); c.rect(x - 21, y + 8, 12, 10); c.rect(x + 9, y + 8, 12, 10); c.moveTo(x, y - 10); c.lineTo(x, y); c.moveTo(x - 15, y + 8); c.lineTo(x - 15, y); c.lineTo(x + 15, y); c.lineTo(x + 15, y + 8) }
      else if (i === 3) { c.rect(x - 10, y - 20, 20, 40); c.moveTo(x, y - 8); c.lineTo(x, y + 8) }
      else if (i === 4) { c.rect(x - 20, y - 18, 40, 24); c.moveTo(x - 8, y + 6); c.lineTo(x - 14, y + 18); c.moveTo(x - 10, y - 6); c.lineTo(x + 10, y - 6) }
      else if (i === 5) { c.rect(x - 12, y - 20, 24, 14); c.rect(x - 12, y + 6, 24, 14); c.moveTo(x - 20, y); c.lineTo(x + 20, y) }
      else if (i === 6) { c.rect(x - 18, y - 16, 36, 14); c.moveTo(x - 10, y - 2); c.lineTo(x - 10, y + 18); c.moveTo(x + 10, y - 2); c.lineTo(x + 10, y + 18); c.moveTo(x, y - 2); c.lineTo(x, y + 12) }
      else { c.ellipse(x, y, 13, 21, 0, 0, 7); c.moveTo(x - 7, y - 8); c.lineTo(x + 7, y + 7); c.lineTo(x, y + 14); c.lineTo(x, y - 14); c.lineTo(x + 7, y - 7); c.lineTo(x - 7, y + 8) }
      c.stroke()
    })
  }
  prost(c, 0, 263, 420, 5, s.e === 'menu' ? '#000' : '#8A8F93')
  if (s.e === 'menu') {
    prost(c, 126, 270, 168, 42, '#F4F6F7')
    napis(MENU[s.wyb ?? 0], 210, 301, 27, 'center', '#000')
    c.strokeStyle = '#F4F6F7'
    c.lineWidth = 4
    c.beginPath(); c.moveTo(24, 282); c.lineTo(24, 278); c.lineTo(50, 278); c.lineTo(50, 304); c.lineTo(24, 304); c.lineTo(24, 300); c.moveTo(42, 291); c.lineTo(16, 291); c.lineTo(24, 284); c.moveTo(16, 291); c.lineTo(24, 298); c.stroke()
  } else {
    c.fillStyle = '#F4F6F7'
    c.beginPath(); c.moveTo(20, 291); c.lineTo(35, 276); c.lineTo(50, 291); c.lineTo(46, 291); c.lineTo(46, 304); c.lineTo(38, 304); c.lineTo(38, 294); c.lineTo(32, 294); c.lineTo(32, 304); c.lineTo(24, 304); c.lineTo(24, 291); c.fill()
  }
}
