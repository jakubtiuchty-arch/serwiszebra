import React from 'react'
import { AbsoluteFill, useCurrentFrame } from 'remotion'
import type { Kadr, V3 } from '../hc100/silnik'
import { ciemno } from './Film'
import { przesunTasme, samaGlowica, tylkoPustka, wBok } from './Zestaw'
import * as CoDruga from './CoDruga'
import * as Gilotyna from './Gilotyna'
import * as Goraco from './Goraco'
import * as Kody from './Kody'
import * as Linie from './Linie'
import * as Odklejanie from './Odklejanie'
import * as Rfid from './Rfid'
import * as Rozpoznanie from './Rozpoznanie'
import * as Wifi from './Wifi'
import * as Zaciecie from './Zaciecie'
import { MIN220, MIN230 } from './Miniatury200'
import { ZL } from './dodatki'
import { SKOK, type Drukarka } from './model'
import { Plotno, useZasoby, type Poza } from './Zasoby'

// Podkłady do miniatur YouTube: sam element omawiany w filmie, z bliska, bez napisów (klatka = kadr).
// Element stoi po prawej, lewa strona zostaje pusta na napis.
const orb = (cel: V3, d: number, az: number, el: number, fov = 24): Kadr => {
  const a = (az * Math.PI) / 180
  const e = (el * Math.PI) / 180
  return { poz: [cel[0] + d * Math.sin(a) * Math.cos(e), cel[1] + d * Math.sin(e), cel[2] + d * Math.cos(a) * Math.cos(e)], cel, fov, dy: 0 }
}
const TLO = '#0B0D10'
const CZ = '#FF2A1F'

const rozlozona: Poza = (d) => {
  d.obudowa(false)
  for (const x of [d.kalka, d.wieszak, d.rolka]) x.visible = false
  d.docisk(2, 2)
  d.etykiety({ posuw: 22, wystaje: 13, druk: 'kod', ugiecie: 0.7, od: -9 })
  d.wydruk.gestosc({ od: -1e6, l: 0.06, p: 1 })
  return { kadr: orb([2, 14, 17], 34, 14, 18), ust: ciemno({ tlo: TLO, cienR: 14, cienCel: [2, 13, 17], klucz: [12, 40, 34], kluczSila: 1.7, niebo: 0.85, otoczenie: 0.6 }) }
}
const bezObudowy = (d: Drukarka) => {
  d.obudowa(false)
  d.czesci.sciana.visible = false
  for (const x of [d.kalka, d.wieszak, d.rolka]) x.visible = false
}
const swiatlo = (cel: V3, r: number, klucz: V3 = [12, 40, 34]) => ciemno({ tlo: TLO, cienR: r, cienCel: cel, klucz, kluczSila: 1.7, niebo: 0.85, otoczenie: 0.6 })
/** czujnik etykiet z bliska: czerwona wiązka obok etykiety */
const czujnik = (kadr: Kadr, bok: number): Poza => (d) => {
  bezObudowy(d)
  d.glowica.visible = false
  d.etykiety({ posuw: 11.4, wystaje: 3, bok, druk: 'puste' })
  d.swiatlo(CZ, 1, 0)
  return { kadr, ust: swiatlo([0, 10.4, 7.5], 10, [10, 40, 26]) }
}
/** pomarszczona taśma barwiąca i etykieta z ukośnymi kreskami */
const kreski = (kadr: Kadr): Poza => (d) => {
  d.obudowa(false)
  d.rolka.visible = d.wieszak.visible = false
  d.etykiety({ posuw: 22, wystaje: 13, druk: 'kod', ugiecie: 0.7, od: -9 })
  d.wydruk.kreski(1, 3.6)
  d.barwiaca({ rz: 3.4, rn: 1.9, posuw: 8, zm: 1 })
  return { kadr, ust: swiatlo([2, 14, 17], 15) }
}
/** głowica niedomknięta: szczelina nad wałkiem i uniesiona dźwignia */
const niedomknieta = (kadr: Kadr, kat: number, dzw: number): Poza => (d) => {
  bezObudowy(d)
  d.etykiety({ posuw: 10.6, wystaje: 1.3, druk: 'kod', ugiecie: 0.75, od: -9 })
  d.glowica.rotation.x = -kat
  d.dzwignia.rotation.x = dzw
  return { kadr, ust: swiatlo([2, 14, 15], 14, [20, 40, 30]) }
}
// ───────────────────────── dodatkowe ustawienia ─────────────────────────

/** sama ścianka z mechanizmem, bez obudowy */
const naSciance = (d: Drukarka) => {
  d.obudowa(false)
  d.czesci.sciana.visible = true
}
const tyl = (cel: V3) => swiatlo(cel, 12, [-26, 36, -44])
/** gniazda z tyłu drukarki */
const gniazda = (cel: V3, odl: number, az: number, el: number, bok: number, f: (d: Drukarka) => void): Poza => (d) => {
  f(d)
  return { kadr: wBok(orb(cel, odl, az, el, 26), bok), ust: tyl(cel) }
}
/** etykieta z białą linią wychodzi spod głowicy */
const bialaLinia = (kadr: Kadr): Poza => (d) => {
  bezObudowy(d)
  d.etykiety({ posuw: 2 * SKOK + 10.6, wystaje: 13, ugiecie: 0.6, od: -9 })
  const w = Linie.dodane(d)
  Linie.nadruk(d.wydruk, w.et)
  w.linie[0].value.y = 0.11
  return { kadr, ust: swiatlo([2, 12, 20], 15, [10, 44, 40]) }
}
/** zabrudzony pasek grzejny, widok od spodu */
const brudnaGlowica = (kadr: Kadr): Poza => (d) => {
  samaGlowica(d)
  Linie.punkty(d, () => 1)
  Linie.dodane(d).brud.visible = true
  return { kadr, ust: ciemno({ tlo: TLO, cienR: 10, cienCel: [2.6, 16, 16], klucz: [-10, -6, 46], kluczSila: 1.3, niebo: 0.9, otoczenie: 0.7 }) }
}
const gorac = (kadr: Kadr): Poza => (d) => {
  samaGlowica(d)
  Goraco.pasek(d, 1)
  return { kadr, ust: ciemno({ tlo: TLO, cienR: 10, cienCel: [2.6, 16, 16], klucz: [14, 2, 46], kluczSila: 1.1, niebo: 0.8, otoczenie: 0.6 }) }
}
const ostrze = (kadr: Kadr, noz: number, klej: number, etyk: boolean): Poza => (d) => {
  bezObudowy(d)
  d.etykiety(etyk ? { posuw: 2 * SKOK + 5.2, wystaje: 5.2, druk: 'druk', ugiecie: 0.7, od: -9 } : { wystaje: -2.2, od: -9 })
  Gilotyna.wlasne(d)
  d.op.pokazGilotyne({ srubaCm: 60, oslonaCm: 90, noz, klej })
  return { kadr, ust: swiatlo([2.4, 12, 20], 12, [8, 40, 46]) }
}
const wychodza = (kadr: Kadr, f: (d: Drukarka) => void, klucz: V3 = [10, 44, 44]): Poza => (d) => (f(d), { kadr, ust: swiatlo([2, 12, 21], 16, klucz) })
/** pas etykiet zbacza w bok od prowadnicy */
const zbacza = (kadr: Kadr, b: number): Poza => (d) => {
  naSciance(d)
  d.kalka.visible = d.glowica.visible = false
  d.etykiety({ posuw: 2 * SKOK + 4, wystaje: 8, druk: 'druk', ugiecie: 0.7, bokS: (s) => b * Math.max(0, 1 + s / 30) ** 1.7 })
  return { kadr, ust: swiatlo([2, 11, 10], 18, [10, 48, 30]) }
}
/** etykieta wychodzi ukosem: z lewej odsłania wałek */
const krzywa = (kadr: Kadr): Poza => (d) => {
  bezObudowy(d)
  d.etykiety({ posuw: 2 * SKOK + 9, wystaje: 13, druk: 'druk', ugiecie: 0.62, od: -9, bokS: (s) => 1.5 + 0.2 * Math.max(-4, s) })
  return { kadr, ust: swiatlo([2.4, 12, 20], 15, [8, 44, 42]) }
}
const etykietaZKodem = (kadr: Kadr, rot: V3, o: Parameters<typeof Kody.kod>[2]): Poza => (d) => {
  tylkoPustka(d)
  Kody.kod(d, 0, { poz: [0, 60, 0], ...o })
  Kody.dodane(d).et[0].g.rotation.set(...rot)
  return { kadr, ust: ciemno({ tlo: TLO, cienR: 14, cienCel: [0, 60, 0], klucz: [-10, 84, 40], kluczSila: 1.7, niebo: 0.8, otoczenie: 0.55 }) }
}
const naWalku = (kadr: Kadr): Poza => (d) => {
  bezObudowy(d)
  d.glowica.rotation.x = -0.62
  d.dzwignia.rotation.x = 1.35
  d.tasma.g.visible = d.wydruk.g.visible = false
  Zaciecie.bezRamy(d)
  Zaciecie.nawinieta(d, 15.7)
  return { kadr, ust: swiatlo([3, 12, 17], 12, [18, 40, 40]) }
}
const harmonijka = (kadr: Kadr): Poza => (d) => {
  bezObudowy(d)
  d.glowica.visible = false
  d.napinacz.visible = false
  Zaciecie.pas(d, 1.2, 9.4, 1.5, 'kod')
  d.rolka.visible = d.wieszak.visible = false
  return { kadr, ust: swiatlo([2, 11, 12], 12, [16, 40, 30]) }
}
/** sama głowica obrócona spodem do widza */
const samGlow = (kadr: Kadr, rx: number, ry: number): Poza => (d) => {
  samaGlowica(d, 0)
  Rozpoznanie.postaw(d, { poz: [0, 15, 4], rx, ry })
  return { kadr, ust: ciemno({ tlo: TLO, cienR: 12, cienCel: [0, 15, 4], klucz: [12, 34, 40], kluczSila: 1.7, niebo: 0.9, otoczenie: 0.7 }) }
}
const kabelGlowicy = (kadr: Kadr): Poza => (d) => {
  naSciance(d)
  for (const g of [d.rolka, d.wieszak, d.kalka, d.prowadnica]) g.visible = false
  d.etykiety({ wystaje: -99 })
  d.op.kabelGl(1.3, 0.8)
  return { kadr, ust: swiatlo([1, 14, 8], 12, [16, 44, 20]) }
}
/** taśma barwiąca na trzpieniach, odsunięta od ścianki o dx cm */
const tasma = (kadr: Kadr, dx: number, zm = 0): Poza => (d) => {
  naSciance(d)
  d.rolka.visible = d.wieszak.visible = false
  d.etykiety({ posuw: 10.6, wystaje: 2.2, druk: 'puste', ugiecie: 0.75, od: -9 })
  d.rolka.visible = d.wieszak.visible = false
  d.barwiaca({ rz: 3.4, rn: 1.9, posuw: 8, zm })
  przesunTasme(d, dx)
  return { kadr, ust: swiatlo([2, 18, 9], 14, [26, 44, 26]) }
}
const odklejanie = (kadr: Kadr): Poza => (d) => {
  bezObudowy(d)
  Odklejanie.tryb(d, 3 * SKOK + 4.6, () => 0)
  return { kadr, ust: swiatlo([2.6, 10.5, 20], 13, [14, 36, 46]) }
}
const panel111 = (cel: V3, odl: number, az: number, el: number, bok: number, f: (d: Drukarka) => void): Poza => (d) => {
  f(d)
  return { kadr: wBok(orb(cel, odl, az, el, 24), bok), ust: ciemno({ tlo: TLO, cienR: 12, cienCel: [-7, 23, 18], klucz: [-16, 44, 40], kluczSila: 1.7, niebo: 0.8, otoczenie: 0.6 }) }
}

// ───────────────────────── kadry ─────────────────────────

const USB: V3 = ZL.usb
const SIEC: V3 = ZL.sieciowe
export const MIN231: Record<string, Poza> = {
  // docisk głowicy: dwa żółte pokrętła i etykieta, która blednie z jednej strony
  'zt231-docisk': (d, t) => ({ ...rozlozona(d, t), kadr: wBok(orb([2.2, 13.9, 18.5], 33, 12, 20), 0.2) }),
  'zt231-media-out': czujnik(wBok(orb([-0.4, 10.7, 8], 15.5, 20, 23), 0.29), 3.2),
  'zt231-kreski': kreski(wBok(orb([2, 13.3, 19], 27, 12, 30), 0.22)),
  'zt231-head-open': niedomknieta(wBok(orb([4.4, 14.5, 15], 35, 46, 9), 0.29), 0.17, 0.5),
  'zt231-biale-linie': bialaLinia(wBok(orb([2, 11.2, 23.5], 31, 14, 34), 0.25)),
  'zt231-brak-sieci': gniazda([SIEC[0], SIEC[1] - 0.2, SIEC[2] - 2], 21, -148, 10, 0.29, (d) => d.dod.siec(2.6, null)),
  'zt231-cutter-error': ostrze(wBok(orb([2.4, 12.6, 19.8], 27, 26, 17), 0.22), 1, -9, false),
  'zt231-drukuje-co-druga-etykiete': wychodza(wBok(orb([1.8, 10.4, 23.4], 33, -16, 34), 0.25), (d) => (bezObudowy(d), CoDruga.pasek(d, 'codruga', 2 * SKOK + 1.2, 13.4, 0.66))),
  'zt231-etykiety-uciekaja-na-bok': krzywa(wBok(orb([2.4, 11.6, 20.6], 35, -10, 34), 0.24)),
  'zt231-head-over-temp': gorac(wBok(orb([2.6, 15.9, 16], 28, 12, -27), 0.22)),
  'zt231-kody-sie-nie-skanuja': etykietaZKodem(wBok(orb([0, 60, 0], 27, 0, 0), 0.22), [-0.62, -0.34, 0.1], { moc: 0.52, braki: 1, las: -0.35 }),
  'zt231-nie-podaje-etykiet': naWalku(wBok(orb([5.4, 12.4, 17.4], 24, 60, 18), 0.26)),
  'zt231-nie-rozpoznaje-glowicy': samGlow(wBok(orb([0, 15, 4], 39, 0, 0), 0.235), -0.75, -0.55),
  'zt231-nie-wlacza-sie': gniazda([ZL.wlacznik[0], 5.8, ZL.wlacznik[2] - 2], 27, -146, 12, 0.29, (d) => (d.dod.wlacznik(0), d.dod.zasilanie(4.5, null))),
  'zt231-ribbon-out': tasma(wBok(orb([3, 18.4, 8], 44, 50, 18), 0.22), 3.4),
  'zt231-wifi': gniazda([-9.2, 25.2, -21], 34, -150, 8, 0.29, (d) => Wifi.antena(d)),
  'zt231r-rfid-void': wychodza(wBok(orb([1.8, 11.6, 20.8], 31, 14, 30), 0.22), (d) => (bezObudowy(d), Rfid.etVoid(d))),
}
export const MIN111: Record<string, Poza> = {
  // panel z diodami: świeci STATUS i SUPPLIES
  'zt111-dioda': panel111([-8.4, 24.55, 20.8], 18.5, -12, 5, 0.2, (d) => (d.dioda('status', CZ, 1), d.dioda('supplies', CZ, 1))),
  'zt111-biale-linie': brudnaGlowica(wBok(orb([2.9, 16, 16], 21, -14, -26), 0.28)),
  'zt111-blado-z-jednej-strony': (d, t) => {
    const r = rozlozona(d, t)
    d.wydruk.gestosc({ od: -1e6, l: 1, p: 0.06 })
    return { ...r, kadr: wBok(orb([2.4, 13.6, 19], 34, -18, 28), 0.2) }
  },
  'zt111-brak-sieci': gniazda([SIEC[0], SIEC[1] - 0.4, SIEC[2] - 2.4], 23, 162, 14, 0.23, (d) => d.dod.siec(4.4, null)),
  'zt111-drukuje-co-druga-etykiete': wychodza(wBok(orb([1.9, 10.4, 23], 30, 14, 46), 0.2), (d) => CoDruga.pasek(d, 'przerwa', 2 * SKOK + 3, 13.4, 0.66)),
  'zt111-etykiety-uciekaja-na-bok': zbacza(wBok(orb([3.4, 11, 9], 40, 46, 34), 0.22), 3.4),
  'zt111-gilotyna': ostrze(wBok(orb([2.4, 12.2, 20.4], 30, -24, 24), 0.22), 0.7, 1.5, true),
  'zt111-glowica-otwarta': niedomknieta(wBok(orb([3.6, 15.4, 15], 42, 58, 14), 0.24), 0.5, 1.35),
  'zt111-kody-sie-nie-skanuja': etykietaZKodem(wBok(orb([0, 60, 0], 25, 0, 0), 0.24), [-0.5, 0.42, -0.08], { grub: 0.05, las: -0.35 }),
  'zt111-komputer-nie-widzi-drukarki': gniazda([USB[0], USB[1] - 0.2, USB[2] - 2], 22, -144, 12, 0.3, (d) => d.dod.usb(2.8)),
  'zt111-nie-odkleja-etykiet': odklejanie(wBok(orb([2.8, 10.4, 20], 31, 30, 20), 0.24)),
  'zt111-nie-podaje-etykiet': harmonijka(wBok(orb([2.4, 11.4, 12.4], 33, 52, 26), 0.24)),
  'zt111-nie-rozpoznaje-glowicy': kabelGlowicy(wBok(orb([1.9, 14.6, 6.6], 19, 24, 50), 0.22)),
  'zt111-nie-widzi-etykiet': czujnik(wBok(orb([-0.9, 10.5, 7.6], 13.5, 40, 27), 0.26), 3.4),
  'zt111-nie-widzi-tasmy': tasma(wBok(orb([2.6, 19, 10], 38, 22, 24), 0.22), 3.4),
  'zt111-nie-wlacza-sie': gniazda([ZL.wlacznik[0], 7, ZL.wlacznik[2]], 19, 164, 8, 0.2, (d) => (d.dod.wlacznik(0), d.dod.zasilanie(0, null))),
  'zt111-puste-etykiety': wychodza(wBok(orb([1.8, 10.6, 22.6], 33, 24, 30), 0.2), (d) => d.etykiety({ posuw: 2 * SKOK + 1.2, wystaje: 13.4, druk: 'puste', ugiecie: 0.66 })),
  'zt111-ukosne-kreski': wychodza(wBok(orb([1.9, 10.6, 23.2], 30, -14, 40), 0.22), (d) => {
    d.etykiety({ posuw: 2 * SKOK + 1.2, wystaje: 13.4, druk: 'kod', ugiecie: 0.66 })
    d.wydruk.kreski(1, 4)
  }),
  'zt111-wifi': panel111([-6.6, 24.9, 20.8], 13, 10, 5, 0.22, (d) => (d.dioda('status', '#2ECF5B', 1), d.dioda('network', CZ, 1))),
  'zt111-zolta-dioda': panel111([-10, 24.9, 20.6], 14, -20, 6, 0.24, (d) => d.dioda('status', '#FFC21A', 1)),
}
export const Miniatury: React.FC<{ wersja: 'ZT231' | 'ZT111' | 'ZT220' | 'ZT230'; probki: number; skala: number }> = ({ wersja, probki, skala }) => {
  const f = useCurrentFrame()
  const plan = useZasoby(wersja)
  const K = Object.values({ ZT231: MIN231, ZT111: MIN111, ZT220: MIN220, ZT230: MIN230 }[wersja])
  return <AbsoluteFill style={{ background: TLO }}>{plan && <Plotno plan={plan} t={f} poza={K[f % K.length]} probki={probki} skala={skala} migawka={0} />}</AbsoluteFill>
}
