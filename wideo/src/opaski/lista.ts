import type { OpaskiProps } from './Film'
import o1MigaHC100D from '../../../docs/youtube/opaski-1-miga-hc100/sceny.json'
import o1MigaHC100S from '../../../docs/youtube/opaski-1-miga-hc100/slowa.json'
import o1MigaZD510D from '../../../docs/youtube/opaski-1-miga-zd510/sceny.json'
import o1MigaZD510S from '../../../docs/youtube/opaski-1-miga-zd510/slowa.json'
import o2KasetaHC100D from '../../../docs/youtube/opaski-2-kaseta-nie-wychodzi-hc100/sceny.json'
import o2KasetaHC100S from '../../../docs/youtube/opaski-2-kaseta-nie-wychodzi-hc100/slowa.json'
import o2KasetaZD510D from '../../../docs/youtube/opaski-2-kaseta-nie-wychodzi-zd510/sceny.json'
import o2KasetaZD510S from '../../../docs/youtube/opaski-2-kaseta-nie-wychodzi-zd510/slowa.json'
import o3WystajeHC100D from '../../../docs/youtube/opaski-3-opaska-wystaje-hc100/sceny.json'
import o3WystajeHC100S from '../../../docs/youtube/opaski-3-opaska-wystaje-hc100/slowa.json'
import o3WystajeZD510D from '../../../docs/youtube/opaski-3-opaska-wystaje-zd510/sceny.json'
import o3WystajeZD510S from '../../../docs/youtube/opaski-3-opaska-wystaje-zd510/slowa.json'
import o4BladyHC100D from '../../../docs/youtube/opaski-4-blady-wydruk-hc100/sceny.json'
import o4BladyHC100S from '../../../docs/youtube/opaski-4-blady-wydruk-hc100/slowa.json'
import o4BladyZD510D from '../../../docs/youtube/opaski-4-blady-wydruk-zd510/sceny.json'
import o4BladyZD510S from '../../../docs/youtube/opaski-4-blady-wydruk-zd510/slowa.json'
import o5UcietyHC100D from '../../../docs/youtube/opaski-5-uciety-tekst-hc100/sceny.json'
import o5UcietyHC100S from '../../../docs/youtube/opaski-5-uciety-tekst-hc100/slowa.json'
import o5UcietyZD510D from '../../../docs/youtube/opaski-5-uciety-tekst-zd510/sceny.json'
import o5UcietyZD510S from '../../../docs/youtube/opaski-5-uciety-tekst-zd510/slowa.json'
import o6WirujeHC100D from '../../../docs/youtube/short-opaski-6-wiruje-hc100/sceny.json'
import o6WirujeHC100S from '../../../docs/youtube/short-opaski-6-wiruje-hc100/slowa.json'
import o6WirujeZD510D from '../../../docs/youtube/short-opaski-6-wiruje-zd510/sceny.json'
import o6WirujeZD510S from '../../../docs/youtube/short-opaski-6-wiruje-zd510/slowa.json'
import o7SwieciHC100D from '../../../docs/youtube/short-opaski-7-swieci-hc100/sceny.json'
import o7SwieciHC100S from '../../../docs/youtube/short-opaski-7-swieci-hc100/slowa.json'
import o7SwieciZD510D from '../../../docs/youtube/short-opaski-7-swieci-zd510/sceny.json'
import o7SwieciZD510S from '../../../docs/youtube/short-opaski-7-swieci-zd510/slowa.json'

// Siedem usterek × dwa modele. Shorty (6 i 7) są pionowe.
export const OPASKI: ({ id: string } & OpaskiProps)[] = [
  { id: 'Opaski-1-Miga-HC100', film: 'opaski-1-miga', zd: false, katalog: 'opaski-1-miga-hc100', dane: o1MigaHC100D, slowa: o1MigaHC100S },
  { id: 'Opaski-1-Miga-ZD510', film: 'opaski-1-miga', zd: true, katalog: 'opaski-1-miga-zd510', dane: o1MigaZD510D, slowa: o1MigaZD510S },
  { id: 'Opaski-2-Kaseta-HC100', film: 'opaski-2-kaseta-nie-wychodzi', zd: false, katalog: 'opaski-2-kaseta-nie-wychodzi-hc100', dane: o2KasetaHC100D, slowa: o2KasetaHC100S },
  { id: 'Opaski-2-Kaseta-ZD510', film: 'opaski-2-kaseta-nie-wychodzi', zd: true, katalog: 'opaski-2-kaseta-nie-wychodzi-zd510', dane: o2KasetaZD510D, slowa: o2KasetaZD510S },
  { id: 'Opaski-3-Wystaje-HC100', film: 'opaski-3-opaska-wystaje', zd: false, katalog: 'opaski-3-opaska-wystaje-hc100', dane: o3WystajeHC100D, slowa: o3WystajeHC100S },
  { id: 'Opaski-3-Wystaje-ZD510', film: 'opaski-3-opaska-wystaje', zd: true, katalog: 'opaski-3-opaska-wystaje-zd510', dane: o3WystajeZD510D, slowa: o3WystajeZD510S },
  { id: 'Opaski-4-Blady-HC100', film: 'opaski-4-blady-wydruk', zd: false, katalog: 'opaski-4-blady-wydruk-hc100', dane: o4BladyHC100D, slowa: o4BladyHC100S },
  { id: 'Opaski-4-Blady-ZD510', film: 'opaski-4-blady-wydruk', zd: true, katalog: 'opaski-4-blady-wydruk-zd510', dane: o4BladyZD510D, slowa: o4BladyZD510S },
  { id: 'Opaski-5-Uciety-HC100', film: 'opaski-5-uciety-tekst', zd: false, katalog: 'opaski-5-uciety-tekst-hc100', dane: o5UcietyHC100D, slowa: o5UcietyHC100S },
  { id: 'Opaski-5-Uciety-ZD510', film: 'opaski-5-uciety-tekst', zd: true, katalog: 'opaski-5-uciety-tekst-zd510', dane: o5UcietyZD510D, slowa: o5UcietyZD510S },
  { id: 'Opaski-6-Wiruje-HC100', film: 'short-opaski-6-wiruje', zd: false, katalog: 'short-opaski-6-wiruje-hc100', dane: o6WirujeHC100D, slowa: o6WirujeHC100S },
  { id: 'Opaski-6-Wiruje-ZD510', film: 'short-opaski-6-wiruje', zd: true, katalog: 'short-opaski-6-wiruje-zd510', dane: o6WirujeZD510D, slowa: o6WirujeZD510S },
  { id: 'Opaski-7-Swieci-HC100', film: 'short-opaski-7-swieci', zd: false, katalog: 'short-opaski-7-swieci-hc100', dane: o7SwieciHC100D, slowa: o7SwieciHC100S },
  { id: 'Opaski-7-Swieci-ZD510', film: 'short-opaski-7-swieci', zd: true, katalog: 'short-opaski-7-swieci-zd510', dane: o7SwieciZD510D, slowa: o7SwieciZD510S },
]
