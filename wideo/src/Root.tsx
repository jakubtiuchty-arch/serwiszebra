import React from 'react'
import { Composition, Still } from 'remotion'
import { Film, type FilmProps } from './Film'
import { Tc201Film, TC201_CZAS, TC201_FPS } from './tc201/Tc201Film'
import { Tc201Reklama } from './tc201/Tc201Reklama'
import tc201Reklama from '../../docs/youtube/tc201-reklama/sceny.json'
import { Tc22Produkt } from './tc22/Tc22Produkt'
import { Hc100Film } from './hc100/Film'
import { OpaskiFilm } from './opaski/Film'
import { OPASKI } from './opaski/lista'
import { KADRY, KADRY111, KADRYO, KADRYT, Zt111Proba, Zt231Ekrany, Zt231Opcje, Zt231Proba, Zt231Tyl } from './zt231/Proba'
import { MIN111, MIN231, Miniatury } from './zt231/Miniatury'
import { MIN220, MIN230 } from './zt231/Miniatury200'
import { MIN411, MIN421, Miniatury as Miniatury411 } from './zt411/Miniatury'
import { MINIATURY_YT, MiniaturaYT } from './MiniaturyYT'
import { Zt231Film } from './zt231/Film'
import { SERIA } from './zt231/Seria'
import { SERIA as SERIA411 } from './zt411/Seria'
import { SERIA as SERIA510 } from './zt510/Seria'
import { MIN510, Miniatury as Miniatury510 } from './zt510/Miniatury'
import { SERIA as SERIA610 } from './zt610/Seria'
import { MIN as MIN610, MiniaturyZT610, MiniaturyZT620 } from './zt610/Miniatury'
import { SERIA as SERIAZD } from './zd220/Seria'
import { SERIA as SERIA62 } from './zd62x/Seria'
import { SERIA as SERIAGK } from './gk420/Seria'
import { MIN as MINZD, MiniaturyZD } from './zd220/Miniatury'
import { MiniaturaPorownanie, PorownanieZd } from './zd220/Porownanie'
import porownanieZd from '../../docs/youtube/zd220-zd230-porownanie/sceny.json'
import porownanieZdSlowa from '../../docs/youtube/zd220-zd230-porownanie/slowa.json'
import zt231 from '../../docs/youtube/zt231-media-out/sceny.json'
import zt231Slowa from '../../docs/youtube/zt231-media-out/slowa.json'
import { Zt411MediaOut } from './zt411/Film'
import zt411 from '../../docs/youtube/zt411-media-out/sceny.json'
import zt411Slowa from '../../docs/youtube/zt411-media-out/slowa.json'
import { Zt231Docisk } from './zt231/Docisk'
import zt231Docisk from '../../docs/youtube/zt231-docisk/sceny.json'
import zt231DociskSlowa from '../../docs/youtube/zt231-docisk/slowa.json'
import { Zt231Kreski } from './zt231/Kreski'
import zt231Kreski from '../../docs/youtube/zt231-kreski/sceny.json'
import zt231KreskiSlowa from '../../docs/youtube/zt231-kreski/slowa.json'
import { Zt111Dioda } from './zt231/Dioda'
import zt111 from '../../docs/youtube/zt111-dioda/sceny.json'
import zt111Slowa from '../../docs/youtube/zt111-dioda/slowa.json'
import hc100 from '../../docs/youtube/serwis-hc100/sceny.json'
import hc100Slowa from '../../docs/youtube/serwis-hc100/slowa.json'
import tc22Produkt from '../../docs/youtube/tc22-produkt/sceny.json'
import tc22Slowa from '../../docs/youtube/tc22-produkt/slowa.json'
import film01 from '../../docs/youtube/01-skaner-enter-tab/sceny.json'
import film02 from '../../docs/youtube/02-kalibracja-drukarki/sceny.json'
import kalibracja1 from '../../docs/youtube/kalibracja-1-zd400-zd600/sceny.json'
import kalibracja2 from '../../docs/youtube/kalibracja-2-gk-gx-gc/sceny.json'
import kalibracja3 from '../../docs/youtube/kalibracja-3-zt/sceny.json'
import kalibracja4 from '../../docs/youtube/kalibracja-4-zt-przyciski/sceny.json'
import nieDrukuje from '../../docs/youtube/drukarka-nie-drukuje-7-przyczyn/sceny.json'
import zsu from '../../docs/youtube/zebra-setup-utilities/sceny.json'
import jezykZpl from '../../docs/youtube/jezyk-zpl/sceny.json'
import wymianaGlowicy from '../../docs/youtube/wymiana-glowicy/sceny.json'
import gk420Dioda from '../../docs/youtube/gk420-czerwona-dioda/sceny.json'
import bladyWydruk from '../../docs/youtube/blady-wydruk/sceny.json'
import shortKalibracja from '../../docs/youtube/short-kalibracja-nie-pomaga/sceny.json'
import shortGk420Dioda from '../../docs/youtube/short-gk420-dioda/sceny.json'
import shortBladyWydruk from '../../docs/youtube/short-blady-wydruk/sceny.json'
import sterownikiWindows11 from '../../docs/youtube/sterowniki-windows-11/sceny.json'
import shortSterowniki from '../../docs/youtube/short-sterowniki-windows-11/sceny.json'
import firmwareZebra from '../../docs/youtube/firmware-zebra/sceny.json'
import ribbonOut from '../../docs/youtube/ribbon-out/sceny.json'
import shortFirmware from '../../docs/youtube/short-firmware-zebra/sceny.json'
import czyszczenieGlowicy from '../../docs/youtube/czyszczenie-glowicy/sceny.json'
import shortCzyszczenie from '../../docs/youtube/short-czyszczenie-glowicy/sceny.json'
import skanerNieSkanuje from '../../docs/youtube/skaner-nie-skanuje/sceny.json'
import shortSkaner from '../../docs/youtube/short-skaner-nie-wpisuje/sceny.json'
import serwisZd420 from '../../docs/youtube/serwis-zd420-zd421/sceny.json'
import shortZd421Reset from '../../docs/youtube/short-zd421-reset/sceny.json'
import shortZd420Glowica from '../../docs/youtube/short-zd420-zd421-glowica/sceny.json'

const FPS = 30

// Każdy film: katalog w docs/youtube/ z plansze/*.png i sceny.json; pionowy = Short 9:16 (1080×1920)
const FILMY: { id: string; katalog: string; dane: FilmProps['dane']; pionowy?: boolean }[] = [
  { id: 'Film01-SkanerEnterTab', katalog: '01-skaner-enter-tab', dane: film01 },
  { id: 'Film02-KalibracjaDrukarki', katalog: '02-kalibracja-drukarki', dane: film02 },
  { id: 'Kalibracja1-ZD400-ZD600', katalog: 'kalibracja-1-zd400-zd600', dane: kalibracja1 },
  { id: 'Kalibracja2-GK-GX-GC', katalog: 'kalibracja-2-gk-gx-gc', dane: kalibracja2 },
  { id: 'Kalibracja3-ZT', katalog: 'kalibracja-3-zt', dane: kalibracja3 },
  { id: 'Kalibracja4-ZT-Przyciski', katalog: 'kalibracja-4-zt-przyciski', dane: kalibracja4 },
  { id: 'NieDrukuje-7-Przyczyn', katalog: 'drukarka-nie-drukuje-7-przyczyn', dane: nieDrukuje },
  { id: 'ZebraSetupUtilities', katalog: 'zebra-setup-utilities', dane: zsu },
  { id: 'JezykZPL', katalog: 'jezyk-zpl', dane: jezykZpl },
  { id: 'WymianaGlowicy', katalog: 'wymiana-glowicy', dane: wymianaGlowicy },
  { id: 'GK420-CzerwonaDioda', katalog: 'gk420-czerwona-dioda', dane: gk420Dioda },
  { id: 'BladyWydruk', katalog: 'blady-wydruk', dane: bladyWydruk },
  { id: 'SterownikiWindows11', katalog: 'sterowniki-windows-11', dane: sterownikiWindows11 },
  { id: 'FirmwareZebra', katalog: 'firmware-zebra', dane: firmwareZebra },
  { id: 'RibbonOut', katalog: 'ribbon-out', dane: ribbonOut },
  { id: 'CzyszczenieGlowicy', katalog: 'czyszczenie-glowicy', dane: czyszczenieGlowicy },
  { id: 'SkanerNieSkanuje', katalog: 'skaner-nie-skanuje', dane: skanerNieSkanuje },
  { id: 'Serwis-ZD420-ZD421', katalog: 'serwis-zd420-zd421', dane: serwisZd420 },
  { id: 'Short-KalibracjaNiePomaga', katalog: 'short-kalibracja-nie-pomaga', dane: shortKalibracja, pionowy: true },
  { id: 'Short-GK420-Dioda', katalog: 'short-gk420-dioda', dane: shortGk420Dioda, pionowy: true },
  { id: 'Short-BladyWydruk', katalog: 'short-blady-wydruk', dane: shortBladyWydruk, pionowy: true },
  { id: 'Short-Sterowniki-Windows11', katalog: 'short-sterowniki-windows-11', dane: shortSterowniki, pionowy: true },
  { id: 'Short-FirmwareZebra', katalog: 'short-firmware-zebra', dane: shortFirmware, pionowy: true },
  { id: 'Short-CzyszczenieGlowicy', katalog: 'short-czyszczenie-glowicy', dane: shortCzyszczenie, pionowy: true },
  { id: 'Short-SkanerNieWpisuje', katalog: 'short-skaner-nie-wpisuje', dane: shortSkaner, pionowy: true },
  { id: 'Short-ZD421-Reset', katalog: 'short-zd421-reset', dane: shortZd421Reset, pionowy: true },
  { id: 'Short-ZD420-ZD421-Glowica', katalog: 'short-zd420-zd421-glowica', dane: shortZd420Glowica, pionowy: true },
]

export const Root: React.FC = () => (
  <>
    {FILMY.map((f) => (
      <Composition
        key={f.id}
        id={f.id}
        component={Film}
        durationInFrames={Math.round(f.dane.koniec * FPS)}
        fps={FPS}
        width={f.pionowy ? 1080 : 1920}
        height={f.pionowy ? 1920 : 1080}
        defaultProps={{ katalog: f.katalog, dane: f.dane, napisy: false, lektor: f.dane.lektor ?? null } satisfies FilmProps}
      />
    ))}
    {/* Film produktowy z zdjęć producenta w scenie three.js (bez lektora) */}
    <Composition
      id="TC201-3D"
      component={Tc201Film}
      durationInFrames={TC201_CZAS * TC201_FPS}
      fps={TC201_FPS}
      width={1920}
      height={1080}
    />
    {/* Reklama TC201 z lektorem: ta sama scena 3D, ujęcia zsynchronizowane ze scenami sceny.json */}
    <Composition
      id="TC201-Reklama"
      component={Tc201Reklama}
      durationInFrames={Math.max(1, Math.round(tc201Reklama.koniec * TC201_FPS))}
      fps={TC201_FPS}
      width={1920}
      height={1080}
      defaultProps={{ dane: tc201Reklama, lektor: 'tc201-reklama/lektor.mp3', muzyka: 'tc201-reklama/muzyka.mp3' }}
    />
    {/* Seria produktowa: Zebra TC22 dla magazynu i e-commerce (minimalizm w kodzie, zasady: docs/youtube/wideo-produktowe-zasady.md) */}
    <Composition
      id="TC22-Produkt"
      component={Tc22Produkt}
      durationInFrames={Math.max(1, Math.round(tc22Produkt.koniec * 60))}
      fps={60}
      width={1920}
      height={1080}
      defaultProps={{ dane: tc22Produkt, slowa: tc22Slowa, lektor: 'tc22-produkt/lektor.mp3', muzyka: 'tc22-produkt/muzyka.mp3' }}
    />
    {/* Serwis drukarki opasek Zebra HC100: model 3D w three.js, reżyseria według skilla cinetic-studio. Render z --gl=angle */}
    <Composition
      id="Serwis-HC100"
      component={Hc100Film}
      durationInFrames={Math.max(1, Math.round(hc100.koniec * 60))}
      fps={60}
      width={1920}
      height={1080}
      defaultProps={{ dane: hc100, slowa: hc100Slowa, lektor: 'serwis-hc100/lektor.mp3', muzyka: 'serwis-hc100/muzyka.mp3', probki: 20, skala: 1 }}
    />
    {/* Jedna usterka = jeden film: drukarki opasek HC100 i ZD510-HC. Render z --gl=angle */}
    {OPASKI.map(({ id, ...p }) => (
      <Composition
        key={id}
        id={id}
        component={OpaskiFilm}
        durationInFrames={Math.round(p.dane.koniec * 60)}
        fps={60}
        width={p.film.startsWith('short-') ? 1080 : 1920}
        height={p.film.startsWith('short-') ? 1920 : 1080}
        defaultProps={{ ...p, probki: 20, skala: 1 }}
      />
    ))}
    {/* Zebra ZT231, „Media Out” mimo włożonych etykiet. Render z --gl=angle */}
    <Composition id="ZT231-Media-Out" component={Zt231Film} durationInFrames={Math.round(zt231.koniec * 60)} fps={60} width={1920} height={1080} defaultProps={{ dane: zt231, slowa: zt231Slowa, katalog: 'zt231-media-out', probki: 20, skala: 1 }} />
    {/* Zebra ZT231, blady druk z jednej strony: docisk głowicy. Render z --gl=angle */}
    <Composition id="ZT231-Docisk" component={Zt231Docisk} durationInFrames={Math.round(zt231Docisk.koniec * 60)} fps={60} width={1920} height={1080} defaultProps={{ dane: zt231Docisk, slowa: zt231DociskSlowa, katalog: 'zt231-docisk', probki: 20, skala: 1 }} />
    {/* Zebra ZT231, ukośne kreski na etykietach: marszczy się taśma barwiąca. Render z --gl=angle */}
    <Composition id="ZT231-Kreski" component={Zt231Kreski} durationInFrames={Math.round(zt231Kreski.koniec * 60)} fps={60} width={1920} height={1080} defaultProps={{ dane: zt231Kreski, slowa: zt231KreskiSlowa, katalog: 'zt231-kreski', probki: 20, skala: 1 }} />
    {/* Zebra ZT111, czerwona dioda: co znaczą diody panelu. Render z --gl=angle */}
    <Composition id="ZT111-Dioda" component={Zt111Dioda} durationInFrames={Math.round(zt111.koniec * 60)} fps={60} width={1920} height={1080} defaultProps={{ dane: zt111, slowa: zt111Slowa, katalog: 'zt111-dioda', probki: 20, skala: 1 }} />
    {/* ZT231 i ZT111, jedna usterka = jeden film (id = folder w docs/youtube). Render z --gl=angle */}
    {SERIA.map(({ id, film, dane, slowa }) => (
      <Composition key={id} id={id} component={film} durationInFrames={Math.round(dane.koniec * 60)} fps={60} width={1920} height={1080} defaultProps={{ dane, slowa, katalog: id, probki: 20, skala: 1 }} />
    ))}
    {/* Seria „jedna usterka = jeden film” na ZT411 i ZT421 (src/zt411/Seria.ts generuje ZT_KAT=zt411 node scripts/zt-seria.mjs) */}
    {SERIA411.map(({ id, film, dane, slowa }) => (
      <Composition key={id} id={id} component={film} durationInFrames={Math.round(dane.koniec * 60)} fps={60} width={1920} height={1080} defaultProps={{ dane, slowa, katalog: id, probki: 20, skala: 1 }} />
    ))}
    {/* Seria „jedna usterka = jeden film” na ZT510 (src/zt510/Seria.ts generuje ZT_KAT=zt510 node scripts/zt-seria.mjs) */}
    {SERIA510.map(({ id, film, dane, slowa }) => (
      <Composition key={id} id={id} component={film} durationInFrames={Math.round(dane.koniec * 60)} fps={60} width={1920} height={1080} defaultProps={{ dane, slowa, katalog: id, probki: 20, skala: 1 }} />
    ))}
    {/* Seria „jedna usterka = jeden film” na ZT610 i ZT620 (src/zt610/Seria.ts generuje ZT_KAT=zt610 node scripts/zt-seria.mjs) */}
    {SERIA610.map(({ id, film, dane, slowa }) => (
      <Composition key={id} id={id} component={film} durationInFrames={Math.round(dane.koniec * 60)} fps={60} width={1920} height={1080} defaultProps={{ dane, slowa, katalog: id, probki: 20, skala: 1 }} />
    ))}
    {/* Seria „jedna usterka = jeden film” na ZD220 i ZD230 (src/zd220/Seria.ts generuje ZT_KAT=zd220 node scripts/zt-seria.mjs) */}
    {SERIAZD.map(({ id, film, dane, slowa }) => (
      <Composition key={id} id={id} component={film} durationInFrames={Math.round(dane.koniec * 60)} fps={60} width={1920} height={1080} defaultProps={{ dane, slowa, katalog: id, probki: 20, skala: 1 }} />
    ))}
    {/* Seria „jedna usterka = jeden film” na ZD620 i ZD621 (src/zd62x/Seria.ts generuje ZT_KAT=zd62x node scripts/zt-seria.mjs) */}
    {SERIA62.map(({ id, film, dane, slowa }) => (
      <Composition key={id} id={id} component={film} durationInFrames={Math.round(dane.koniec * 60)} fps={60} width={1920} height={1080} defaultProps={{ dane, slowa, katalog: id, probki: 20, skala: 1 }} />
    ))}
    {/* Seria „jedna usterka = jeden film” na GK420 i GC420 (src/gk420/Seria.ts generuje ZT_KAT=gk420 node scripts/zt-seria.mjs) */}
    {SERIAGK.map(({ id, film, dane, slowa }) => (
      <Composition key={id} id={id} component={film} durationInFrames={Math.round(dane.koniec * 60)} fps={60} width={1920} height={1080} defaultProps={{ dane, slowa, katalog: id, probki: 20, skala: 1 }} />
    ))}
    {/* Reklama porównawcza ZD220d, ZD220t, ZD230d, ZD230t. Paczka do podglądu i renderu: scripts/zd-porownanie.sh */}
    <Composition id="zd220-zd230-porownanie" component={PorownanieZd} durationInFrames={Math.round(porownanieZd.koniec * 60)} fps={60} width={1920} height={1080} defaultProps={{ dane: porownanieZd, slowa: porownanieZdSlowa, katalog: 'zd220-zd230-porownanie', probki: 20, skala: 1 }} />
    <Still id="zd220-zd230-porownanie-tlo" component={MiniaturaPorownanie} width={1920} height={1080} defaultProps={{ probki: 48, skala: 4 / 3 }} />
    {/* Zebra ZT411, „Media Out”: film próbny w stylu „świat w ekranie drukarki”. Render z --gl=angle */}
    <Composition id="ZT411-Media-Out" component={Zt411MediaOut} durationInFrames={Math.round(zt411.koniec * 60)} fps={60} width={1920} height={1080} defaultProps={{ dane: zt411, slowa: zt411Slowa, katalog: 'zt411-media-out', probki: 28, skala: 1 }} />
    {/* Serwis Zebra ZT231: stanowisko do oglądania modelu 3D (klatka = kadr) */}
    <Composition id="ZT231-Model" component={Zt231Proba} durationInFrames={KADRY.length} fps={60} width={1920} height={1080} defaultProps={{ probki: 20, skala: 1 }} />
    <Composition id="ZT231-Tyl" component={Zt231Tyl} durationInFrames={KADRYT.length} fps={60} width={1920} height={1080} defaultProps={{ probki: 20, skala: 1 }} />
    <Composition id="ZT231-Opcje" component={Zt231Opcje} durationInFrames={KADRYO.length} fps={60} width={1920} height={1080} defaultProps={{ probki: 20, skala: 1 }} />
    <Composition id="ZT231-Ekrany" component={Zt231Ekrany} durationInFrames={1} fps={60} width={1920} height={1080} />
    {MINIATURY_YT.map((m) => (
      <Still key={m.film} id={`miniatura-${m.film}`} component={MiniaturaYT} width={1280} height={720} defaultProps={m} />
    ))}
    <Composition id="ZT231-Miniatury" component={Miniatury} durationInFrames={Object.keys(MIN231).length} fps={60} width={1920} height={1080} defaultProps={{ wersja: 'ZT231' as const, probki: 48, skala: 4 / 3 }} />
    <Composition id="ZT111-Miniatury" component={Miniatury} durationInFrames={Object.keys(MIN111).length} fps={60} width={1920} height={1080} defaultProps={{ wersja: 'ZT111' as const, probki: 48, skala: 4 / 3 }} />
    <Composition id="ZT220-Miniatury" component={Miniatury} durationInFrames={Object.keys(MIN220).length} fps={60} width={1920} height={1080} defaultProps={{ wersja: 'ZT220' as const, probki: 48, skala: 4 / 3 }} />
    <Composition id="ZT230-Miniatury" component={Miniatury} durationInFrames={Object.keys(MIN230).length} fps={60} width={1920} height={1080} defaultProps={{ wersja: 'ZT230' as const, probki: 48, skala: 4 / 3 }} />
    <Composition id="ZT411-Miniatury" component={Miniatury411} durationInFrames={Object.keys(MIN411).length} fps={60} width={1920} height={1080} defaultProps={{ wersja: 'ZT411' as const, probki: 48, skala: 4 / 3 }} />
    <Composition id="ZT421-Miniatury" component={Miniatury411} durationInFrames={Object.keys(MIN421).length} fps={60} width={1920} height={1080} defaultProps={{ wersja: 'ZT421' as const, probki: 48, skala: 4 / 3 }} />
    <Composition id="ZT510-Miniatury" component={Miniatury510} durationInFrames={Object.keys(MIN510).length} fps={60} width={1920} height={1080} defaultProps={{ probki: 48, skala: 4 / 3 }} />
    <Composition id="ZT610-Miniatury" component={MiniaturyZT610} durationInFrames={Object.keys(MIN610.ZT610).length} fps={60} width={1920} height={1080} defaultProps={{ probki: 48, skala: 4 / 3 }} />
    <Composition id="ZT620-Miniatury" component={MiniaturyZT620} durationInFrames={Object.keys(MIN610.ZT620).length} fps={60} width={1920} height={1080} defaultProps={{ probki: 48, skala: 4 / 3 }} />
    {MiniaturyZD.map(({ id, w, C }) => (
      <Composition key={id} id={id} component={C} durationInFrames={Object.keys(MINZD[w]).length} fps={60} width={1920} height={1080} defaultProps={{ probki: 48, skala: 4 / 3 }} />
    ))}
    <Composition id="ZT111-Model" component={Zt111Proba} durationInFrames={KADRY111.length} fps={60} width={1920} height={1080} defaultProps={{ probki: 20, skala: 1 }} />
  </>
)
