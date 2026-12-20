import React from 'react'
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame } from 'remotion'
import type { V3 } from '../hc100/silnik'
import { zmarszczka } from './model'
import { LISTA_SIEC, rysujEkran, type StanEkranu } from './ekrany'
import { Plotno, useZasoby, type Poza } from './Zasoby'

// Stanowisko do oglądania modelu: numer klatki = numer kadru (porównanie ze zdjęciami producenta).
const orb = (cel: V3, d: number, az: number, el: number, fov = 24) => {
  const a = (az * Math.PI) / 180
  const e = (el * Math.PI) / 180
  return { poz: [cel[0] + d * Math.sin(a) * Math.cos(e), cel[1] + d * Math.sin(e), cel[2] + d * Math.cos(a) * Math.cos(e)] as V3, cel, fov, dy: 0 }
}
const L = { tlo: '#FFFFFF', cienR: 36, cienCel: [0, 12, 0] as V3 }
const LL = { ...L, klucz: [-20, 46, 36] as V3 }
export const KADRY: Poza[] = [
  (d) => (d.etykiety({ wystaje: -0.2 }), { kadr: orb([0, 13, 0], 110, 32, 9), ust: L }),
  (d) => (d.otworz(1), d.etykiety({ wystaje: 6 }), { kadr: orb([0, 18, 0], 125, 42, 14), ust: L }),
  (d) => (d.etykiety({ wystaje: 9 }), { kadr: orb([0, 13, 0], 95, -30, 14), ust: LL }),
  (d) => (d.etykiety({ wystaje: 3 }), { kadr: orb([0, 13, 18], 48, 0, 4), ust: L }),
  (d) => (d.otworz(1), d.etykiety({ wystaje: 3 }), { kadr: orb([2, 13, 8], 48, 70, 14), ust: { ...L, cienR: 20, cienCel: [2, 12, 8] as V3 } }),
  (d) => (d.otworz(1), (d.glowica.rotation.x = -0.35), (d.dzwignia.rotation.x = 1.35), d.etykiety({ wystaje: 3, bok: 2.2 }), d.swiatlo('#FF2A1F', 1), { kadr: orb([1, 11, 8], 26, 60, 18), ust: { ...L, cienR: 16, cienCel: [2, 12, 8] as V3 } }),
  (d) => (d.etykiety({ wystaje: 3 }), { kadr: orb([0, 13, 0], 110, 150, 15), ust: L }),
  (d) => (d.rozloz(() => 1), d.etykiety({ wystaje: 6 }), { kadr: orb([0, 14, 0], 190, 38, 14), ust: L }),
  (d) => (d.dioda('status', '#FF2A1F', 1), d.dioda('supplies', '#FF2A1F', 1), d.pokaz({ e: 'home', stan: 'out' }), { kadr: orb([-8.3, 19, 21], 30, 8, 6), ust: { ...L, cienR: 16, cienCel: [-6, 18, 18] as V3 } }),
  // docisk głowicy: jak na rysunku „Toggle Assembly”, od przodu ze skalą, blady druk, słupki, czyszczenie
  (d) => (d.otworz(1), d.etykiety({ wystaje: 2 }), { kadr: orb([2, 14, 13], 46, 48, 16), ust: { ...L, cienR: 16, cienCel: [2, 14, 12] as V3 } }),
  (d) => (d.otworz(1), d.obudowa(false), d.etykiety({ wystaje: 2 }), d.docisk(2.5, 1.5), d.skala(0, 1, 12), d.skala(1, 1, 12), { kadr: orb([2, 16.6, 17], 34, 12, 9), ust: { ...L, cienR: 12, cienCel: [2, 15, 15] as V3 } }),
  (d) => (d.etykiety({ wystaje: 9, druk: 'kod' }), d.wydruk.gestosc({ od: -1e6, l: 0.12, p: 1 }), { kadr: orb([2, 10, 22], 36, 8, 30), ust: { ...L, cienR: 16, cienCel: [2, 12, 18] as V3 } }),
  (d) => ((d.glowica.rotation.x = -0.5), d.otworz(1), d.zuzycie(1), d.patyczek.position.set(3, 14.2, 18.4), (d.patyczek.rotation.x = -0.5), (d.patyczek.visible = true), { kadr: orb([2.5, 14.5, 17], 26, 14, -24), ust: { ...L, cienR: 12, cienCel: [2, 14, 15] as V3 } }),
  // taśma barwiąca: cała droga od boku, marszczenie pod głowicą, końcówki trzpieni, arkusz nad etykietą, ekran Darkness, słowa
  (d) => (d.otworz(1), d.etykiety({ wystaje: 3 }), d.barwiaca({}), d.koncowka(0, 1), d.koncowka(1, 1), { kadr: orb([2, 17, 9], 62, 84, 6), ust: { ...L, cienR: 18, cienCel: [2, 16, 8] as V3 } }),
  (d) => (d.otworz(1), d.etykiety({ wystaje: 6, druk: 'kod' }), d.wydruk.kreski(1), d.barwiaca({ zm: 1 }), d.koncowka(0, 1), d.koncowka(1, 1), { kadr: orb([2, 17, 12], 52, 46, 16), ust: { ...L, cienR: 18, cienCel: [2, 16, 10] as V3 } }),
  (d) => (d.otworz(1), d.etykiety({ wystaje: 2 }), d.koncowka(0, 1), { kadr: orb([6.5, 20.9, 7.7], 30, 62, 10), ust: { ...L, cienR: 10, cienCel: [5, 20, 8] as V3 } }),
  (d) => {
    d.obudowa(false)
    for (const g of [d.mech, d.glowica, d.czujnik, d.prowadnica, d.rolka, d.wieszak, d.kalka]) g.visible = false
    d.etykiety({ wystaje: -99 })
    d.tasmy[0].ustaw(-9, 9, (s) => [s, 10], -5.2, 3, 'kod')
    d.tasmy[0].kreski(1)
    d.arkusz.ustaw(-9, 2, (s) => [s, 10.06 + 0.06 * Math.max(0, -s) ** 1.7], -5.45, 10.9, (x, s) => 0.05 + zmarszczka(x - 0.25, 3 - s) * Math.min(1, Math.max(0, 0.25 - s * 0.16)))
    return { kadr: orb([0, 10, 0], 26, 18, 46), ust: { ...L, cienR: 14, cienCel: [0, 10, 0] as V3, podloga: false } }
  },
  (d) => (d.pokaz({ e: 'temp', v: 23 }), { kadr: orb([-8.1, 18.5, 21], 30, 8, 6), ust: { ...L, cienR: 16, cienCel: [-6, 18, 18] as V3 } }),
  (d) => (d.etykiety({ wystaje: 9, druk: 'kod' }), d.wydruk.kreski(1), d.slowo(4, [8, 18, -34], 24, 0, '#13202B'), { kadr: orb([1, 14, 18], 70, 8, 10, 30), ust: { ...L, cienR: 16, cienCel: [2, 12, 18] as V3 } }),
  (d) => ((d.glowica.rotation.x = -0.5), d.otworz(1), d.etykiety({ wystaje: 2 }), d.barwiaca({ kat: 0.5, do: 30 }), { kadr: orb([2, 17, 12], 58, 70, 8), ust: { ...L, cienR: 18, cienCel: [2, 16, 10] as V3 } }),
]
export const Zt231Proba: React.FC<{ probki: number; skala: number }> = ({ probki, skala }) => {
  const f = useCurrentFrame()
  const plan = useZasoby()
  return <AbsoluteFill style={{ background: '#fff' }}>{plan && <Plotno plan={plan} t={f} poza={KADRY[f % KADRY.length]} probki={probki} skala={skala} migawka={0} />}</AbsoluteFill>
}

// Zebra ZT111: front jak na zdjęciu producenta, oba boki, diody z bliska, otwarta, rozłożona, wielkie słowa
const P = { ...L, cienR: 16, cienCel: [-6, 20, 18] as V3 }
export const KADRY111: Poza[] = [
  (d) => (d.etykiety({ wystaje: -0.2 }), { kadr: orb([0, 13.6, 0], 125, 0, 15, 19), ust: L }),
  (d) => (d.etykiety({ wystaje: -0.2 }), { kadr: orb([0, 12.6, 0], 105, -38, 14), ust: LL }),
  (d) => (d.etykiety({ wystaje: 13, druk: 'druk' }), { kadr: orb([0, 12.6, 0], 105, 34, 16), ust: L }),
  (d) => (d.dioda('status', '#FF2A1F', 1), d.dioda('supplies', '#FF2A1F', 1), { kadr: orb([-8.4, 23.4, 21], 30, 6, 4), ust: P }),
  (d) => (d.dioda('status', '#FF2A1F', 1), d.dioda('pause', '#FFC21A', 1), { kadr: orb([-8.6, 25.4, 20.6], 13, -14, 6), ust: P }),
  (d) => (d.otworz(1), d.etykiety({ wystaje: 6 }), d.barwiaca({}), { kadr: orb([0, 18, 0], 125, 42, 14), ust: L }),
  (d) => (d.rozloz(() => 1), d.etykiety({ wystaje: 6 }), { kadr: orb([0, 14, 0], 190, 38, 14), ust: L }),
  (d) => (d.etykiety({ wystaje: 3 }), d.slowo(6, [0, 24, -34], 25.5, 0, '#13202B'), { kadr: orb([0, 18, 0], 120, 0, 4, 30), ust: L }),
  (d) => (d.etykiety({ wystaje: 3 }), d.slowo(7, [0, 24, -34], 25.5, 0, '#13202B'), { kadr: orb([0, 18, 0], 120, 0, 4, 30), ust: L }),
  (d) => (d.etykiety({ wystaje: 3 }), d.slowo(8, [0, 24, -34], 21, 0, '#13202B'), { kadr: orb([0, 18, 0], 120, 0, 4, 30), ust: L }),
  (d) => (d.dioda('status', '#FF2A1F', 1), { kadr: orb([-10.9, 25.9, 20.4], 7, -24, 10), ust: P }),
]
export const Zt111Proba: React.FC<{ probki: number; skala: number }> = ({ probki, skala }) => {
  const f = useCurrentFrame()
  const plan = useZasoby('ZT111')
  return <AbsoluteFill style={{ background: '#fff' }}>{plan && <Plotno plan={plan} t={f} poza={KADRY111[f % KADRY111.length]} probki={probki} skala={skala} migawka={0} />}</AbsoluteFill>
}

// tył i dodatki: pasek złącz, kabel zasilania, gniazdko, listwa z lampką, router, USB
const PT = { ...L, cienR: 26, cienCel: [-8, 10, -24] as V3, klucz: [-24, 40, -34] as V3 }
export const KADRYT: Poza[] = [
  (d) => (d.dod.zasilanie(0, null), d.dod.usb(0), { kadr: orb([0, 13, 0], 120, -142, 12), ust: PT }),
  (d) => (d.dod.zasilanie(5, null), { kadr: orb([-9.8, 9.5, -21], 42, -160, 8), ust: { ...PT, cienR: 16 } }),
  (d) => (d.dod.wlacznik(0), { kadr: orb([-9.8, 7.4, -21], 15, -152, 10), ust: { ...PT, cienR: 10, cienCel: [-9.8, 7, -21] as V3 } }),
  (d) => (d.dod.zasilanie(0, { poz: [-30, 12, -56], obrY: 0 }, [[-10, 1, -40], [-22, 2, -36]]), d.dod.sciana([-30, 12, -60.2]), { kadr: orb([-16, 11, -36], 90, -205, 16), ust: { ...PT, cienR: 40, cienCel: [-14, 8, -36] as V3 } }),
  (d) => {
    const o = d.dod
    o.listwa.visible = o.lampka.visible = true
    o.listwa.position.set(-30, 0, -30)
    o.lampka.position.set(-52, 0, -30)
    o.swiecLampka(1)
    return { kadr: orb([-36, 8, -30], 80, 10, 22), ust: { ...L, cienR: 34, cienCel: [-38, 6, -30] as V3 } }
  },
  (d) => {
    const o = d.dod
    o.router.visible = true
    o.router.position.set(-40, 0, -50)
    o.ledRouter(1)
    o.siec(0, { poz: [-45.4, 2.1, -43.9] }, [[-12, 3, -34], [-30, 0.6, -26], [-44, 1, -32]])
    return { kadr: orb([-26, 8, -34], 95, -20, 24), ust: { ...L, cienR: 44, cienCel: [-26, 6, -34] as V3 } }
  },
]
// opcje: gilotyna, odklejanie, RFID, kabel głowicy, antena, monitor
const PO = { ...L, cienR: 20, cienCel: [2, 9, 20] as V3 }
export const KADRYO: Poza[] = [
  (d) => (d.otworz(1), d.op.pokazGilotyne({}), d.etykiety({ wystaje: 5 }), { kadr: orb([2, 11, 14], 70, 32, 22), ust: PO }),
  (d) => (d.otworz(1), d.op.pokazGilotyne({ srubaCm: 2.6, oslonaCm: 3.4, noz: 1, klej: -9 }), d.etykiety({ wystaje: -2 }), { kadr: orb([2.4, 12, 20], 34, 22, 24), ust: PO }),
  (d) => (d.otworz(1), d.op.pokazGilotyne({ srubaCm: 60, oslonaCm: 90, noz: 0.7, klej: 3 }), d.etykiety({ wystaje: -2 }), { kadr: orb([2.4, 12, 20], 17, 10, 26), ust: PO }),
  (d) => (d.otworz(1), d.op.pokazOdklejanie(0), d.etykiety({ wystaje: -1 }), { kadr: orb([2.4, 11, 19], 40, 36, 18), ust: PO }),
  (d) => (d.otworz(1), d.op.pokazOdklejanie(1), d.etykiety({ wystaje: -1 }), { kadr: orb([2.4, 10, 19], 40, 36, 22), ust: PO }),
  (d) => (d.op.pokazGilotyne({ noz: 0 }), d.etykiety({ wystaje: 5 }), { kadr: orb([0, 14, 0], 120, 28, 12), ust: L }),
  (d) => {
    d.obudowa(false)
    d.czesci.sciana.visible = true
    d.op.antena.visible = true
    d.op.chipNaTorze(0, 2.6)
    d.op.chipNaTorze(1, -2.8)
    d.op.falowanie([1.85, 11.4, 14.7], [-Math.PI / 2 + 0.2, 0, 0], 0.4, 6, '#1E86C8')
    d.glowica.visible = false
    d.etykiety({ wystaje: 6 })
    return { kadr: orb([2, 11.6, 17], 34, 30, 32), ust: PO }
  },
  (d) => (d.obudowa(false), (d.czesci.sciana.visible = true), (d.rolka.visible = d.wieszak.visible = false), (d.kalka.visible = false), d.op.kabelGl(1.2, 1), { kadr: orb([1, 14, 9], 36, 60, 34), ust: PO }),
  (d) => (d.op.pokazMonitor([-44, 0, -4], 0.35, { tyt: 'Ustawienia sterownika', w: [['Prędkość (Speed)', '2 cale/s'], ['Temperatura druku (Darkness)', '+2'], ['Port', 'USB001']], traf: 1 }), { kadr: orb([-22, 17, 0], 130, 6, 10), ust: { ...L, cienR: 60, cienCel: [-20, 10, 0] as V3 } }),
]
export const Zt231Opcje: React.FC<{ probki: number; skala: number }> = ({ probki, skala }) => {
  const f = useCurrentFrame()
  const plan = useZasoby()
  return <AbsoluteFill style={{ background: '#fff' }}>{plan && <Plotno plan={plan} t={f} poza={KADRYO[f % KADRYO.length]} probki={probki} skala={skala} migawka={0} />}</AbsoluteFill>
}
export const Zt231Tyl: React.FC<{ probki: number; skala: number }> = ({ probki, skala }) => {
  const f = useCurrentFrame()
  const plan = useZasoby()
  return <AbsoluteFill style={{ background: '#fff' }}>{plan && <Plotno plan={plan} t={f} poza={KADRYT[f % KADRYT.length]} probki={probki} skala={skala} migawka={0} />}</AbsoluteFill>
}

// wszystkie ekrany dotykowe obok siebie (do porównania ze zrzutami producenta)
const EKRANY: StanEkranu[] = [
  { e: 'alert', tyt: 'Ribbon Out', l: ['Ribbon is out.', 'Replace the ribbon.'], kol: 'r' },
  { e: 'alert', tyt: 'Ribbon In', l: ['Ribbon was detected in', 'Direct Thermal mode.', 'Remove the ribbon.'], kol: 'y' },
  { e: 'alert', tyt: 'Head Identification Failed', l: ['Printhead is not a Zebra', 'Certified Product.', 'Replace the Printhead'], kol: 'r' },
  { e: 'info', ip: '192.168.0.13' },
  { e: 'lista', karta: 1, nag: 'Connection', poz: LISTA_SIEC, traf: 1 },
  { e: 'reset', traf: 1 },
  { e: 'adres', nazwa: 'Wired IP Address', v: '192.168.0.13', traf: '✓' },
  { e: 'wybor', karta: 2, nag: 'Print', nazwa: 'Print Type', op: ['Thermal Transfer', 'Direct Thermal'], wyb: 0 },
  { e: 'liczba', karta: 2, nag: 'Print', nazwa: 'Print Speed', v: 6, min: 2, max: 14, d: 1, traf: -1 },
  { e: 'rfidkal', stan: 'start', traf: true },
  { e: 'rfidkal', stan: 'ok' },
  { e: 'rfidtest', odczyt: true, zapis: true },
  { e: 'logo', p: 0.6 },
  { e: 'home', stan: 'idle' },
]
export const Zt231Ekrany: React.FC = () => {
  const [ok, setOk] = React.useState(false)
  React.useEffect(() => {
    const h = delayRender('ekrany')
    document.fonts.ready.then(() => {
      document.querySelectorAll<HTMLCanvasElement>('canvas[data-ek]').forEach((k) => rysujEkran(k.getContext('2d')!, EKRANY[Number(k.dataset.ek)]))
      setOk(true)
      continueRender(h)
    })
  }, [])
  return (
    <AbsoluteFill style={{ background: '#888', display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 8, padding: 8 }} data-ok={ok}>
      {EKRANY.map((_, i) => (
        <canvas key={i} data-ek={i} width={480} height={800} style={{ height: 528, width: 264, objectFit: 'contain' }} />
      ))}
    </AbsoluteFill>
  )
}
