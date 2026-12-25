import * as THREE from 'three'
import type { Kadr, V3 } from '../hc100/silnik'
import { pasek as rzedy, wlasnaTasma, type Nadruk } from './CoDruga'
import { ciemno } from './Film'
import * as Gilotyna from './Gilotyna'
import * as Goraco from './Goraco'
import * as Kody from './Kody'
import * as Linie from './Linie'
import * as Odklejanie from './Odklejanie'
import * as Rozpoznanie from './Rozpoznanie'
import { czyscGlowice, otwarta, panel, przesunTasme, samaGlowica, sprzet, tylkoPustka, wBok, type St } from './Zestaw'
import { BLEDY } from './Zestaw200'
import { zlacza } from './dodatki'
import type { StanLcd } from './lcd200'
import { Blona, ET_X, KAL_SZER, KAL_X, SKOK, SZER, plotno, tor, torKalki, type Drukarka } from './model'
import type { Poza } from './Zasoby'

// Podkłady do miniatur YouTube serii ZT220 i ZT230 (klatka = kadr): sam element omawiany w filmie, z bliska, bez napisów.
// Element stoi po prawej, lewa strona jest ciemna i pusta na napis. Ten sam temat w obu modelach ma inne ujęcie:
// ZT220 (bez ekranu) przy błędach pokazuje diody w kolorach z instrukcji, ZT230 ekran z komunikatem albo element w środku.

const TLO = '#0B0D10'
const CZ = '#FF2A1F'
const orb = (cel: V3, d: number, az: number, el: number, fov = 24): Kadr => {
  const a = (az * Math.PI) / 180
  const e = (el * Math.PI) / 180
  return { poz: [cel[0] + d * Math.sin(a) * Math.cos(e), cel[1] + d * Math.sin(e), cel[2] + d * Math.cos(a) * Math.cos(e)], cel, fov, dy: 0 }
}
/** kadr z elementem cel odsuniętym w prawo o bok (część szerokości obrazu) */
const kam = (cel: V3, d: number, az: number, el: number, bok = 0.24) => wBok(orb(cel, d, az, el), bok)
const swiatlo = (cel: V3, r: number, klucz: V3 = [12, 40, 34], p = {}) => ciemno({ tlo: TLO, cienR: r, cienCel: cel, klucz, kluczSila: 1.7, niebo: 0.85, otoczenie: 0.6, ...p })
type F = (d: Drukarka) => void
/** dowolne ujęcie: co ustawić, kamera, światło */
const kadr = (f: F, k: Kadr, cel: V3, r = 15, klucz?: V3, p = {}): Poza => (d) => (f(d), { kadr: k, ust: swiatlo(cel, r, klucz, p) })

// ───────────────────────── panel z diodami i ekran ─────────────────────────

const H220 = sprzet('ZT220')
const H230 = sprzet('ZT230')
/** punkt panelu: x = numer diody (może być ułamkiem), dy = o ile cm niżej od rzędu diod */
const naPanelu = (H: typeof H220, x: number, dy = 0): V3 => {
  const [a, b, g] = [H.LED(0), H.LED(4), H.GUZ(1)]
  return [a[0] + ((b[0] - a[0]) * x) / 4, a[1] - dy, a[2] + ((g[2] - a[2]) * dy) / (a[1] - g[1])]
}
const diody = (H: typeof H220, st: St[], cel: V3, d: number, az: number, el: number, bok = 0.24, f?: F, klucz: V3 = [az < 0 ? 18 : -16, 44, 40]): Poza =>
  kadr((x) => (panel(x, st), f?.(x)), kam(cel, d, az, el, bok), [-7, 23, 18], 12, klucz, { niebo: 0.8 })
const st = (b: keyof typeof BLEDY) => BLEDY[b].st(0.25)
const ekran = (stany: St[], s: StanLcd | null, cel: V3, d: number, az: number, el: number, bok = 0.24) => diody(H230, stany, cel, d, az, el, bok, (x) => x.lcd(s))
/** ramka z mniejszym pismem (jak przy kalibracji): długie komunikaty mieszczą się w niej w całości */
const wRamce = (s: StanLcd): StanLcd => ({ a: ' ', ramka: s.ramka })
const EK: V3 = [H230.EKR[0], H230.EKR[1] + 0.5, H230.EKR[2]]
const G: St[] = ['g', null, null, null, null]
const CIEMNO: St[] = [null, null, null, null, null]

// ───────────────────────── wnętrze ─────────────────────────

/** sama ścianka z mechanizmem, bez obudowy; bezSciany = sam mechanizm */
const bezObudowy = (d: Drukarka, sciana = false) => {
  d.obudowa(false)
  d.czesci.sciana.visible = sciana
  for (const x of [d.kalka, d.wieszak, d.rolka]) x.visible = false
}
const czujnik = (k: Kadr, bok: number, o: { pusta?: 'puste' | 'spod'; f?: F } = {}): Poza =>
  kadr((d) => {
    bezObudowy(d)
    d.glowica.visible = false
    d.etykiety({ posuw: 11.4, wystaje: 3, bok, druk: 'puste', pusta: o.pusta })
    d.swiatlo(CZ, 1, 0)
    o.f?.(d)
  }, k, [0, 10.4, 7.5], 10, [10, 40, 26])
/** etykiety wychodzą spod głowicy, bez obudowy */
const wychodza = (k: Kadr, f: F, klucz: V3 = [10, 44, 44]) => kadr((d) => (bezObudowy(d), f(d)), k, [2, 12, 21], 16, klucz)
/** własny nadruk na etykietach, które wychodzą z drukarki */
const zNadrukiem = (d: Drukarka, klucz: string, w: (d: Drukarka) => (Nadruk | null)[], posuw: number, wystaje: number, ugiecie: number) => {
  d.etykiety({ posuw, wystaje, druk: 'puste', ugiecie, od: -9 })
  d.wydruk.g.visible = false
  const t = wlasnaTasma(d, klucz, w)
  t.ustaw(-1.75, wystaje, (s) => tor(s, ugiecie), ET_X, posuw, 'druk')
  return t
}
const TUSZ_ET = new WeakMap<Drukarka, HTMLCanvasElement>()
/** sam tusz zwykłej etykiety, bez papieru */
const tusz = (d: Drukarka) => {
  let q = TUSZ_ET.get(d)
  if (q) return q
  const z = d.teks.druk.image as HTMLCanvasElement
  q = plotno(z.width, z.height)
  const c = q.getContext('2d', { willReadFrequently: true })!
  c.drawImage(z, 0, 0)
  const o = c.getImageData(0, 0, z.width, z.height)
  for (let i = 0; i < o.data.length; i += 4) {
    const l = (0.2126 * o.data[i] + 0.7152 * o.data[i + 1] + 0.0722 * o.data[i + 2]) / 255
    o.data.set([21, 23, 26, 255 * Math.max(0, Math.min(1, (0.75 - l) / 0.62))], i)
  }
  c.putImageData(o, 0, 0)
  TUSZ_ET.set(d, q)
  return q
}
/** rozmazany druk: tusz ciągnie się za kreskami w kierunku k (1 = w górę etykiety), do tego smugi w pustych miejscach */
const rozmazany = (dl: number, k: number, smugi: [number, number, number, number][]) => (d: Drukarka): (Nadruk | null)[] => [
  (c, s) => {
    const t = tusz(d)
    const [w, h] = [SZER * s, SKOK * s]
    c.save()
    c.beginPath()
    c.roundRect(0.2 * s, 0.15 * s, w - 0.4 * s, h - 0.3 * s, 0.16 * s)
    c.clip()
    const n = 46
    for (let i = n; i > 0; i--) {
      c.globalAlpha = 0.055 * (1 - i / (n + 6))
      c.drawImage(t, 0.012 * i * s, -k * (i / n) * dl * s, w, h)
    }
    c.globalAlpha = 0.9
    c.drawImage(t, 0, 0, w, h)
    for (const [x, y, sz, wys] of smugi) {
      const g = c.createLinearGradient(0, y * s, 0, (y + wys) * s)
      g.addColorStop(0, 'rgba(21,23,26,0)')
      g.addColorStop(0.25, 'rgba(21,23,26,.55)')
      g.addColorStop(1, 'rgba(21,23,26,0)')
      c.globalAlpha = 1
      c.fillStyle = g
      for (let i = 0; i < 9; i++) c.fillRect((x + (sz * i) / 9 + 0.03 * Math.sin(i * 7)) * s, y * s, (sz / 9) * (0.45 + 0.4 * Math.abs(Math.sin(i * 3.7))) * s, wys * s)
    }
    c.restore()
  },
]
/** etykieta z czarnymi polami i cienkimi białymi liniami wzdłuż wydruku: [cm od lewej, grubość] */
const zLiniami = (L: [number, number][]) => (d: Drukarka): (Nadruk | null)[] => [
  (c, s) => {
    c.save()
    c.beginPath()
    c.rect(0.2 * s, 0.15 * s, (SZER - 0.4) * s, (SKOK - 0.3) * s)
    c.clip()
    c.drawImage(Linie.dodane(d).et.image as HTMLCanvasElement, 0, 0, SZER * s, SKOK * s)
    c.fillStyle = '#FBFBF8'
    for (const [x, g] of L) c.fillRect((x - g / 2) * s, 0, g * s, SKOK * s)
    c.restore()
  },
]
/** wydruk konfiguracji jak w filmie (nazwy z tabeli „Configuration Report Listing”), z numerem starego oprogramowania */
const USTAW: [string, string][] = [['+10.0', 'DARKNESS'], ['4.0 IPS', 'PRINT SPEED'], ['+000', 'TEAR OFF'], ['TEAR OFF', 'PRINT MODE'], ['GAP/NOTCH', 'MEDIA TYPE'], ['THERMAL-TRANS.', 'PRINT METHOD'], ['V72.18.4Z <-', 'FIRMWARE']]
const ustawienia = (): (Nadruk | null)[] => [
  (c, s) => {
    c.fillStyle = '#15171A'
    c.font = `700 ${0.5 * s}px Menlo, Consolas, monospace`
    USTAW.forEach(([w, u], i) => {
      const y = (0.9 + i * 0.63) * s
      c.textAlign = 'left'
      c.fillText(w, 0.6 * s, y)
      c.fillText(u, 5.6 * s, y)
    })
  },
]
/** poszarpany brzeg folii, x = 0..1 w poprzek, wynik 0..1 */
const zabki = (x: number) => {
  const tr = (n: number, f: number) => Math.abs((((x * n + f) % 1) + 1) % 1 - 0.5) * 2
  return 0.5 * tr(2.3, 0.2) + 0.28 * tr(6.1, 0.45) + 0.14 * tr(14.7, 0.1) + 0.08 * tr(31, 0.3)
}
const URWANA = new WeakMap<Drukarka, Blona[]>()
/** Taśma zerwana przed głowicą: dolny kawałek kończy się przy sa, górny zwisa ze szpuli zwijającej od sb (cm toru taśmy za linią druku). */
const zerwana = (d: Drukarka, rz: number, rn: number, sa: number, sb: number, skos: number) => {
  let B = URWANA.get(d)
  if (!B) {
    const n = [new Blona(), new Blona()]
    for (const x of n) d.g.add(x.g)
    d.poZeruj.push(() => n.forEach((x) => (x.g.visible = false)))
    URWANA.set(d, (B = n))
  }
  d.barwiaca({ rz, rn, posuw: 8, folia: false })
  const T = torKalki(rz, rn, 0, d.wersja)
  const kawalek = (b: Blona, dl: number, pkt: (s: number) => [number, number], zab: (x: number) => number, odgiecie: number) => {
    b.ustaw(0, dl, pkt, KAL_X, KAL_SZER)
    const P = b.g.geometry.attributes.position as THREE.BufferAttribute
    const W = b.g.geometry.drawRange.count / (72 * 6)
    const od = W - Math.min(W, Math.ceil((2.8 * W) / dl))
    const s0 = (dl * od) / W
    for (let j = 0; j <= 72; j++)
      for (let i = od; i <= W; i++) {
        const u = (i - od) / (W - od)
        const [z, y] = pkt(s0 + (dl - zab(j / 72) - s0) * u)
        P.setXYZ(i * 73 + j, KAL_X + (j / 72) * KAL_SZER, y, z + odgiecie * u ** 3)
      }
    P.needsUpdate = true
  }
  kawalek(B[0], T.druk + sa + 1, (s) => T.p(s - 1), (x) => 1.1 * zabki(x) + skos * x, 0.5)
  kawalek(B[1], T.L + 1 - T.druk - sb, (s) => T.p(T.L + 1 - s), (x) => 1.1 * zabki(1 - x) + skos * (1 - x), 0.7)
}
const etykietaZKodem = (k: Kadr, rot: V3, o: Parameters<typeof Kody.kod>[2]) =>
  kadr((d) => {
    tylkoPustka(d)
    Kody.kod(d, 0, { poz: [0, 60, 0], ...o })
    Kody.dodane(d).et[0].g.rotation.set(...rot)
  }, k, [0, 60, 0], 14, [-10, 84, 40], { niebo: 0.8, otoczenie: 0.55 })
const odSpodu = (k: Kadr, f: F, klucz: V3 = [-10, -6, 46], p = {}) => kadr((d) => (samaGlowica(d), f(d)), k, [2.6, 16, 16], 10, klucz, { kluczSila: 1.3, niebo: 0.9, otoczenie: 0.7, ...p })
const tasma = (k: Kadr, dx: number, zm = 0, f?: F, klucz: V3 = [26, 44, 26]) =>
  kadr((d) => {
    bezObudowy(d, true)
    d.etykiety({ posuw: 10.6, wystaje: 2.2, druk: 'puste', ugiecie: 0.75, od: -9 })
    d.rolka.visible = d.wieszak.visible = false
    d.kalka.visible = true
    d.barwiaca({ rz: 3.4, rn: 1.9, posuw: 8, zm })
    przesunTasme(d, dx)
    f?.(d)
  }, k, [2, 18, 9], 14, klucz)
const tyl = (w: 'ZT220' | 'ZT230', gn: keyof ReturnType<typeof zlacza>, o: { dx?: number; dy?: number; d: number; az: number; el: number; bok?: number }, f: F): Poza => {
  const z = zlacza(w)[gn]
  const cel: V3 = [z[0] + (o.dx ?? 0), z[1] + (o.dy ?? 0), z[2] - 1.5]
  return kadr(f, kam(cel, o.d, o.az, o.el, o.bok ?? 0.27), cel, 12, [-26, 36, -44])
}

// ───────────────────────── ZT220 ─────────────────────────

export const MIN220: Record<string, Poza> = {
  'zt220-biale-linie': wychodza(kam([1.8, 11, 23.2], 28, -14, 42, 0.265), (d) => zNadrukiem(d, 'min-linie', zLiniami([[1.32, 0.05], [2.62, 0.1], [4.35, 0.045], [8.9, 0.07]]), 2 * SKOK + 0.6, 13, 0.6)),
  'zt220-blad-gilotyny': diody(H220, st('gilotyna'), naPanelu(H220, 0.9, 0.05), 9.8, 24, 14, 0.27),
  'zt220-blado-z-jednej-strony': wychodza(kam([2.2, 13.8, 18.6], 34, 14, 22, 0.255), (d) => {
    d.docisk(3, 1.5)
    d.etykiety({ posuw: 22, wystaje: 13, druk: 'kod', ugiecie: 0.7, od: -9 })
    d.wydruk.gestosc({ od: -1e6, l: 0.06, p: 1 })
  }),
  'zt220-blady-wydruk': wychodza(kam([1.8, 10.8, 22.8], 30, 0, 38, 0.265), (d) => {
    d.etykiety({ posuw: 2 * SKOK + 1.2, wystaje: 13.4, druk: 'druk', ugiecie: 0.62, od: -9 })
    d.wydruk.gestosc({ od: -1e6, l: 0.62, p: 0.62 })
  }),
  'zt220-brak-etykiet': diody(H220, st('etykiety'), naPanelu(H220, 1.9, 0.6), 16, -14, 4, 0.24),
  'zt220-brak-sieci': tyl('ZT220', 'sieciowe', { d: 21, az: -150, el: 10, bok: 0.295 }, (d) => d.dod.siec(2.4, null)),
  'zt220-brak-tasmy': diody(H220, st('tasma'), naPanelu(H220, 3, -0.45), 11, 30, 4, 0.28),
  'zt220-drukuje-co-druga-etykiete': wychodza(kam([1.8, 10.4, 23.2], 33, -16, 34, 0.25), (d) => rzedy(d, 'codruga', 2 * SKOK + 1.2, 13.4, 0.66)),
  'zt220-etykiety-uciekaja-na-bok': wychodza(kam([3, 11, 22], 37, 0, 44, 0.24), (d) => d.etykiety({ posuw: 2 * SKOK + 2.6, wystaje: 13, druk: 'druk', ugiecie: 0.62, od: -9, bokS: (s) => 0.7 + 0.28 * Math.max(-4, s) })),
  'zt220-kody-sie-nie-skanuja': etykietaZKodem(kam([0, 60, 0], 25, 0, 0, 0.275), [-0.42, -0.34, 0.06], { moc: 0.5, braki: 1, las: -0.35 }),
  'zt220-komputer-nie-widzi-drukarki': tyl('ZT220', 'usb', { d: 21, az: -146, el: 12, bok: 0.29 }, (d) => d.dod.usb(2.8)),
  'zt220-marszczenie-tasmy': tasma(kam([2, 17.2, 16], 34, 16, 26, 0.265), 0, 1),
  'zt220-miga-data': diody(H220, ['g', null, 'g', null, null], naPanelu(H220, 2.1, 0.4), 15, 40, 8, 0.255),
  'zt220-nie-odkleja-etykiet': wychodza(kam([2.8, 10.4, 20], 31, 30, 20, 0.24), (d) => Odklejanie.tryb(d, 3 * SKOK + 4.6, () => 0)),
  'zt220-nie-rozpoznaje-glowicy': diody(H220, st('rozdzielczosc'), naPanelu(H220, 0.7, 0.1), 8.3, -24, 10, 0.24),
  'zt220-nie-wlacza-sie': tyl('ZT220', 'wlacznik', { d: 15, dx: -0.5, dy: -0.4, az: -160, el: 6, bok: 0.3 }, (d) => d.dod.wlacznik(0)),
  'zt220-nie-zapisuje-ustawien': wychodza(kam([1.9, 11.2, 21.4], 25, 6, 50, 0.24), (d) => zNadrukiem(d, 'min-ustawienia', ustawienia, 2 * SKOK + 0.05, 5.4, 0.6)),
  'zt220-nieoryginalna-glowica': diody(H220, st('obca'), naPanelu(H220, 1.7, 0.3), 15, -12, 14, 0.24),
  'zt220-nieudana-kalibracja': czujnik(kam([-0.6, 10.6, 7.8], 15, 6, 36, 0.31), 3, { pusta: 'spod' }),
  'zt220-odrywa-w-zlym-miejscu': wychodza(kam([2, 11.8, 20.4], 27, -16, 40, 0.275), (d) => d.etykiety({ posuw: 2 * SKOK + 2.7, wystaje: 5.4, druk: 'druk', ugiecie: 0.7, od: -9 })),
  'zt220-otwarta-glowica': diody(H220, st('otwarta'), naPanelu(H220, 1.2, 1.2), 14, -20, -4, 0.2),
  'zt220-pauza': diody(H220, ['g', 'y', null, null, null], naPanelu(H220, 1.9, 1.3), 15.5, 16, -3, 0.24),
  'zt220-przegrzana-glowica': diody(H220, st('goraca'), naPanelu(H220, 1.2, 1), 16, -10, 20, 0.2),
  'zt220-puste-etykiety': wychodza(kam([1.8, 10.6, 22.8], 33, -14, 32, 0.23), (d) => d.etykiety({ posuw: 2 * SKOK + 1.2, wystaje: 13.4, druk: 'puste', ugiecie: 0.66, od: -9 })),
  'zt220-staje-przy-starcie': diody(H220, ['g', 'y', 'y', 'y', 'y'], naPanelu(H220, 2, 1), 17.5, 32, 8, 0.24),
  'zt220-tasma-w-trybie-bez-tasmy': diody(H220, st('bezTasmy'), naPanelu(H220, 1.9, 0.4), 16.5, -14, -10, 0.24),
  'zt220-wifi': diody(H220, ['g', null, null, null, 'r'], naPanelu(H220, 3.7, -0.5), 11.5, 48, 6, 0.29),
  'zt220-wydruk-sie-rozmazuje': wychodza(kam([1.8, 10.8, 22.8], 29, -12, 40, 0.27), (d) => zNadrukiem(d, 'min-smugi', rozmazany(1.1, 1, [[1.2, 0.3, 1.5, 4.6], [6.8, 0.2, 0.9, 4.9]]), 2 * SKOK + 1.2, 13.4, 0.62)),
  'zt220-zimna-glowica': diody(H220, st('zimna'), naPanelu(H220, 0.6, 0.1), 9.5, 14, -6, 0.22),
  'zt220-zrywa-tasme': tasma(kam([2.2, 16.6, 16], 36, 26, 20, 0.23), 0, 0, (d) => zerwana(d, 3.4, 1.9, 2.6, 4.6, 0.9)),
}

// ───────────────────────── ZT230 ─────────────────────────

export const MIN230: Record<string, Poza> = {
  // przyjęte przez Jakuba: nie zmieniać
  'zt230-brak-etykiet': czujnik(wBok(orb([-0.8, 10.6, 7.7], 14, 48, 21), 0.27), 3.6),
  'zt230-biale-linie': odSpodu(kam([2.9, 15.8, 16], 21, 10, -26, 0.295), (d) => {
    Linie.punkty(d, () => 1)
    Linie.dodane(d).brud.visible = true
  }),
  'zt230-blad-gilotyny': wychodza(kam([2.4, 12.2, 20.4], 29, 24, 22, 0.265), (d) => {
    d.etykiety({ posuw: 2 * SKOK + 5.2, wystaje: 5.2, druk: 'druk', ugiecie: 0.7, od: -9 })
    Gilotyna.wlasne(d)
    d.op.pokazGilotyne({ srubaCm: 60, oslonaCm: 90, noz: 0.7, klej: 1.5 })
  }, [8, 40, 46]),
  'zt230-blad-zasilania': ekran(BLEDY.zasilanie.st(0), BLEDY.zasilanie.lcd, EK, 16.5, 40, 3),
  'zt230-blado-z-jednej-strony': wychodza(kam([2.2, 16, 17.4], 27, -20, 20, 0.27), (d) => {
    d.docisk(3, 1)
    d.etykiety({ posuw: 22, wystaje: 13, druk: 'kod', ugiecie: 0.7, od: -9 })
    d.wydruk.gestosc({ od: -1e6, l: 1, p: 0.06 })
  }),
  'zt230-blady-wydruk': odSpodu(kam([2.4, 15.7, 16.4], 24, 20, -24, 0.24), (d) => void czyscGlowice(d, 0.52, 0, 1)),
  'zt230-brak-pamieci': ekran(BLEDY.pamiec.st(0), BLEDY.pamiec.lcd, EK, 16.5, 27, 13),
  'zt230-brak-sieci': ekran(['g', null, null, null, 'r'], { a: 'PRINTER READY', b: '0.0.0.0' }, EK, 16.5, 36, 8),
  'zt230-brak-tasmy': tasma(kam([3, 19, 8], 42, 52, 24, 0.26), 0, 0, (d) => d.barwiaca({ rz: 1.42, rn: 3.3, posuw: 8, folia: false })),
  'zt230-brakuje-znakow': ekran(G, { a: 'PRINTER READY', b: 'V72.20.25Z', gubi: [[120, 60, 152, 200], [232, 60, 262, 200], [340, 60, 372, 200]] }, EK, 16.5, 6, 8),
  'zt230-czujnik-temperatury-glowicy': ekran(BLEDY.termistor.st(0), wRamce(BLEDY.termistor.lcd), EK, 16.5, 14, 12),
  'zt230-drukuje-co-druga-etykiete': wychodza(kam([1.9, 10.4, 23], 30, 5, 46, 0.27), (d) => rzedy(d, 'codruga', 3 * SKOK + 2.4, 13.4, 0.66)),
  'zt230-etykiety-uciekaja-na-bok': kadr((d) => {
    d.obudowa(false)
    d.czesci.sciana.visible = false
    d.kalka.visible = d.glowica.visible = false
    d.etykiety({ posuw: 2 * SKOK + 4, wystaje: 8, druk: 'druk', ugiecie: 0.7, bokS: (s) => 3.4 * Math.max(0, 1 + s / 30) ** 1.7 })
  }, kam([3.4, 11, 12], 36, 14, 46, 0.25), [2, 11, 10], 18, [10, 48, 30]),
  'zt230-kody-sie-nie-skanuja': etykietaZKodem(kam([0, 60, 0], 23, 0, 0, 0.27), [-0.3, 0.4, -0.1], { grub: 0.05, las: -0.35 }),
  'zt230-komputer-nie-widzi-drukarki': tyl('ZT230', 'usb', { d: 18, az: -166, el: 18, bok: 0.27 }, (d) => d.dod.usb(4.2)),
  'zt230-marszczenie-tasmy': wychodza(kam([1.9, 10.6, 23.2], 30, -14, 40, 0.26), (d) => {
    d.etykiety({ posuw: 2 * SKOK + 1.2, wystaje: 13.4, druk: 'kod', ugiecie: 0.66, od: -9 })
    d.wydruk.kreski(1, 4)
  }),
  'zt230-miga-data': ekran(['g', null, 'g', null, null], {}, naPanelu(H230, 2, 0.6), 14.5, 32, -6),
  'zt230-nie-odkleja-etykiet': wychodza(kam([2.8, 9.8, 20], 32, -24, 26, 0.28), (d) => Odklejanie.tryb(d, 3 * SKOK + 4.6, () => 0, { klapka: 1 })),
  'zt230-nie-rozpoznaje-glowicy': kadr((d) => {
    samaGlowica(d, 0)
    Rozpoznanie.postaw(d, { poz: [0, 15, 4], rx: -0.75, ry: -0.55 })
  }, kam([0, 15, 4], 32, 0, 0, 0.26), [0, 15, 4], 12, [12, 34, 40], { niebo: 0.9, otoczenie: 0.7 }),
  'zt230-nie-wlacza-sie': ekran(CIEMNO, null, naPanelu(H230, 2, 2.6), 17, 26, 10),
  'zt230-nie-zapisuje-ustawien': ekran(G, { a: 'PRINTER READY', b: 'V72.18.4Z' }, EK, 16.5, 18, 18),
  'zt230-nieoryginalna-glowica': ekran(BLEDY.obca.st(0), wRamce(BLEDY.obca.lcd), EK, 16.5, 30, 15),
  'zt230-nieudana-kalibracja': czujnik(kam([-1, 10.5, 7.6], 13, 22, 30, 0.295), 3.2, { f: (d) => d.ustawKurz(1, 2) }),
  'zt230-obcy-jezyk': ekran(G, { menu: 3 }, EK, 16.5, 8, 12),
  'zt230-odrywa-w-zlym-miejscu': wychodza(kam([2.2, 11.8, 20.6], 29, 24, 30, 0.275), (d) => d.etykiety({ posuw: 2 * SKOK + 1.2, wystaje: 4.4, druk: 'druk', ugiecie: 0.7, od: -9 })),
  'zt230-otwarta-glowica': kadr((d) => {
    bezObudowy(d)
    d.etykiety({ posuw: 10.6, wystaje: 1.3, druk: 'kod', ugiecie: 0.75, od: -9 })
    otwarta(d, 1)
  }, kam([3.6, 15.4, 15], 40, 54, 13, 0.265), [2, 14, 15], 14, [20, 40, 30]),
  'zt230-pauza': ekran(['g', 'y', null, null, null], {}, naPanelu(H230, 2, 1.3), 15.5, 20, 12),
  'zt230-przegrzana-glowica': odSpodu(kam([2.6, 15.9, 16], 27, 14, -26, 0.275), (d) => Goraco.pasek(d, 1), [14, 2, 46], { kluczSila: 1.1, niebo: 0.8, otoczenie: 0.6 }),
  'zt230-puste-etykiety': wychodza(kam([2, 10.8, 21.8], 32, 10, 28, 0.275), (d) => d.etykiety({ posuw: 2 * SKOK + 1.2, wystaje: 13.4, druk: 'puste', ugiecie: 0.66, od: -9 })),
  'zt230-staje-przy-starcie': ekran(['g', 'y', 'y', 'y', 'y'], { logo: true }, EK, 16.5, 24, 4),
  'zt230-tasma-w-trybie-bez-tasmy': ekran(st('bezTasmy'), BLEDY.bezTasmy.lcd, EK, 16.5, 34, -5),
  'zt230-wifi': ekran(['g', null, null, null, 'r'], { menu: 2 }, EK, 16.5, 22, 12),
  'zt230-wydruk-sie-rozmazuje': wychodza(kam([2, 11, 22.2], 30, 12, 34, 0.275), (d) => {
    zNadrukiem(d, 'min-smugi2', rozmazany(1.6, 1, [[3.2, 0.2, 1.8, 4.9]]), 2 * SKOK + 1.2, 13.4, 0.62)
    d.kalka.visible = true
    d.barwiaca({ rz: 3.4, rn: 1.9, posuw: 8 })
  }),
  'zt230-zimna-glowica': ekran(st('zimna'), BLEDY.zimna.lcd, EK, 16.5, 4, 14),
  'zt230-zrywa-tasme': tasma(kam([2, 16.4, 15], 34, 10, 12, 0.265), 0, 0, (d) => zerwana(d, 2.6, 2.6, 1.8, 6.2, -1.2)),
}
