// Zebra GK420 i GC420: ta sama elektronika i sterowanie, dwie różne obudowy, każda w wersji termicznej („d”) i z taśmą barwiącą („t”).
export type P2 = [number, number]
export type V3 = [number, number, number]
export type Wersja = 'GK420d' | 'GK420t' | 'GC420d' | 'GC420t'
export type Typ = 'd' | 't'
export type Odm = 'gkd' | 'gkt' | 'gcd' | 'gct'
export const odm = (w: Wersja): Odm => `${w.slice(0, 2).toLowerCase()}${w.slice(-1)}` as Odm
/** to, czego warstwa filmowa potrzebuje od bryły (skorupa-gk.ts, skorupa-gc.ts) */
export type Bryla = {
  odm: Odm
  typ: Typ
  /** zawias: oś [zr, y] w mm i kąt otwarcia w stopniach */
  O: { zaw: { o: P2; kat: number } }
  /** odległość od czoła (mm) → z modelu (cm) */
  Z: (zr: number) => number
  /** wysokość linii podziału (mm) dla danej odległości od czoła */
  S: (zr: number) => number
}
/** punkt górnej powierzchni klapy: s = cm po obrysie, zr = mm od czoła */
export type Gora = { s: (s: number) => { p: P2; n: P2 }; sZr: (zr: number) => number; koniec: number }
/** panel na klapie (mm): dioda [x, zr, promień], przycisk wysuwu [x od–do, zr od–do] */
export type Panel = { x: P2; zr: P2; led: V3; feed: [P2, P2]; /** promień rogów przycisku; owal = elipsa wpisana w pole */ r: number; owal?: boolean }
/** wymiary i miejsca dla kamer i wielkich słów (cm, świat), złącza z tyłu */
export type Miary = {
  /** pół szerokości, wysokość, pół głębokości bryły */
  X: number
  YG: number
  ZB: number
  /** mnożnik odległości kamery względem drukarki termicznej */
  F: number
  WYL: V3
  /** żółty/zielony zatrzask po prawej stronie zamkniętej klapy (x dodatnie) */
  ZATRZ: V3
  /** płaszczyzna tyłu ze złączami: zr w mm */
  tyl: number
  ZL: Record<'usb' | 'lan' | 'zas' | 'com' | 'lpt' | 'wlacznik', V3>
  /** wysokość wierzchu otwartej klapy */
  otw: number
  /** osad na linii grzejnej: zakres x (cm) i szerokość pasa (cm) */
  osad: { x: P2; wys: number }
  /** poprawki gotowych ustawień kamery H.K dla tej obudowy */
  kam?: Record<string, { az?: number; el?: number; d?: number; cel?: V3; fov?: number }>
}
