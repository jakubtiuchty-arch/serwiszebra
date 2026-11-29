/**
 * Słownik poleceń ZPL: opis po polsku (podpowiedzi w edytorze) i stan obsługi w podglądzie.
 *
 *  - "tak"     – polecenie jest rysowane / interpretowane,
 *  - "pomijam" – ustawienie drukarki bez wpływu na wygląd etykiety (pomijane bez ostrzeżenia),
 *  - "nie"     – znane polecenie, którego podgląd nie odwzorowuje (informacja w ostrzeżeniach).
 */

export type Support = 'tak' | 'pomijam' | 'nie';

export interface CommandInfo {
  code: string;
  prefix: '^' | '~';
  opis: string;
  skladnia?: string;
  obsluga: Support;
}

const tak = (code: string, opis: string, skladnia?: string, prefix: '^' | '~' = '^'): CommandInfo => ({
  code,
  prefix,
  opis,
  skladnia,
  obsluga: 'tak',
});
const pomijam = (code: string, opis: string, prefix: '^' | '~' = '^'): CommandInfo => ({
  code,
  prefix,
  opis,
  obsluga: 'pomijam',
});
const nie = (code: string, opis: string, prefix: '^' | '~' = '^'): CommandInfo => ({
  code,
  prefix,
  opis,
  obsluga: 'nie',
});

export const COMMANDS: CommandInfo[] = [
  // Struktura etykiety
  tak('XA', 'Początek etykiety (formatu)'),
  tak('XZ', 'Koniec etykiety (formatu)'),
  tak('FO', 'Pozycja pola (lewy górny róg)', '^FOx,y,z'),
  tak('FT', 'Pozycja pola od linii bazowej tekstu albo dołu kodu', '^FTx,y,z'),
  tak('FD', 'Dane pola (tekst lub treść kodu)', '^FDdane'),
  tak('FV', 'Dane pola zmiennego', '^FVdane'),
  tak('FS', 'Koniec pola'),
  tak('FH', 'Dane szesnastkowe w ^FD (domyślnie _41 = A)', '^FHznak'),
  tak('FX', 'Komentarz', '^FXtekst'),
  tak('FR', 'Odwrócenie pola (biały druk na czarnym)'),
  tak('FB', 'Blok tekstu z zawijaniem wierszy', '^FBszer,wiersze,odstęp,L|C|R|J,wcięcie'),
  tak('TB', 'Blok tekstu o stałej wysokości', '^TBo,szer,wys'),
  tak('FP', 'Kierunek tekstu (H, V, R) i odstęp znaków', '^FPd,g'),
  tak('FW', 'Domyślna orientacja pól', '^FWN|R|I|B,z'),
  tak('FN', 'Numer pola w szablonie', '^FNn'),
  tak('SN', 'Numeracja kolejnych etykiet', '^SNstart,krok,Y|N'),
  tak('PQ', 'Liczba etykiet do wydruku', '^PQilość,pauza,powtórzenia,Y|N'),
  tak('DF', 'Zapis etykiety jako szablon', '^DFE:NAZWA.ZPL'),
  tak('XF', 'Wywołanie zapisanego szablonu', '^XFE:NAZWA.ZPL'),
  // Etykieta
  tak('LH', 'Punkt zerowy etykiety (przesunięcie wszystkich pól)', '^LHx,y'),
  tak('LL', 'Długość etykiety w punktach', '^LLy'),
  tak('PW', 'Szerokość druku w punktach', '^PWszer'),
  tak('PO', 'Orientacja wydruku: N normalna, I odwrócona o 180°', '^PON|I'),
  tak('PM', 'Lustrzane odbicie etykiety', '^PMY|N'),
  tak('LR', 'Odwrócenie kolorów wszystkich pól', '^LRY|N'),
  tak('LS', 'Przesunięcie etykiety w poziomie', '^LSa'),
  tak('CI', 'Strona kodowa (^CI28 = UTF-8, polskie znaki)', '^CIn'),
  tak('CC', 'Zmiana znaku prefiksu ^', '^CCx'),
  tak('CT', 'Zmiana znaku prefiksu ~', '^CTx'),
  tak('CD', 'Zmiana separatora parametrów', '^CDx'),
  tak('CC', 'Zmiana znaku prefiksu ^', '~CCx', '~'),
  tak('CT', 'Zmiana znaku prefiksu ~', '~CTx', '~'),
  tak('CD', 'Zmiana separatora parametrów', '~CDx', '~'),
  tak('MU', 'Jednostki miary (D punkty, I cale, M milimetry)', '^MUa,b,c'),
  // Czcionki
  tak('A', 'Czcionka pola: ^A0 skalowalna, ^AA–^AH bitmapowe', '^Afo,wys,szer'),
  tak('A@', 'Czcionka po nazwie pliku', '^A@o,wys,szer,E:NAZWA.TTF'),
  tak('CF', 'Domyślna czcionka', '^CFf,wys,szer'),
  tak('CW', 'Przypisanie litery do czcionki', '^CWf,E:NAZWA.TTF'),
  // Grafika
  tak('GB', 'Prostokąt lub linia', '^GBszer,wys,grubość,B|W,zaokrąglenie'),
  tak('GC', 'Okrąg', '^GCśrednica,grubość,B|W'),
  tak('GD', 'Linia ukośna', '^GDszer,wys,grubość,B|W,R|L'),
  tak('GE', 'Elipsa', '^GEszer,wys,grubość,B|W'),
  tak('GF', 'Grafika bitmapowa', '^GFA,bajty,bajty,bajtyNaWiersz,dane'),
  tak('XG', 'Wywołanie zapisanej grafiki', '^XGR:NAZWA.GRF,mx,my'),
  tak('IM', 'Wywołanie zapisanego obrazu', '^IMR:NAZWA.GRF'),
  tak('DG', 'Zapis grafiki w pamięci drukarki', '~DGR:NAZWA.GRF,bajty,bajtyNaWiersz,dane', '~'),
  // Kody kreskowe
  tak('BY', 'Parametry kodów: szerokość modułu, proporcja, wysokość', '^BYszer,proporcja,wys'),
  tak('BC', 'Kod Code 128', '^BCo,wys,Y|N,Y|N,Y|N,N|U|A|D'),
  tak('B3', 'Kod Code 39', '^B3o,Y|N,wys,Y|N,Y|N'),
  tak('BE', 'Kod EAN-13', '^BEo,wys,Y|N,Y|N'),
  tak('B8', 'Kod EAN-8', '^B8o,wys,Y|N,Y|N'),
  tak('BU', 'Kod UPC-A', '^BUo,wys,Y|N,Y|N,Y|N'),
  tak('B2', 'Kod Interleaved 2 of 5', '^B2o,wys,Y|N,Y|N,Y|N'),
  tak('BA', 'Kod Code 93', '^BAo,wys,Y|N,Y|N,Y|N'),
  tak('BQ', 'Kod QR', '^BQN,2,powiększenie,Q,7'),
  tak('BX', 'Kod DataMatrix', '^BXo,moduł,200,kolumny,wiersze'),
  tak('B7', 'Kod PDF417', '^B7o,wysWiersza,poziom,kolumny,wiersze,N'),
  tak('BO', 'Kod Aztec', '^BOo,powiększenie'),
  // Kody kreskowe, których podgląd nie rysuje
  nie('B0', 'Kod Aztec (stara składnia)'),
  nie('B1', 'Kod Code 11'),
  nie('B4', 'Kod Code 49'),
  nie('B5', 'Kod Planet'),
  nie('B9', 'Kod UPC-E'),
  nie('BB', 'Kod CODABLOCK'),
  nie('BD', 'Kod MaxiCode'),
  nie('BF', 'Kod MicroPDF417'),
  nie('BI', 'Kod Industrial 2 of 5'),
  nie('BJ', 'Kod Standard 2 of 5'),
  nie('BK', 'Kod Codabar'),
  nie('BL', 'Kod LOGMARS'),
  nie('BM', 'Kod MSI'),
  nie('BP', 'Kod Plessey'),
  nie('BR', 'Kod GS1 DataBar'),
  nie('BS', 'Rozszerzenie UPC/EAN'),
  nie('BT', 'Kod TLC39'),
  nie('BZ', 'Kod pocztowy POSTNET'),
  nie('GS', 'Symbole graficzne (czcionka GS)'),
  nie('FE', 'Znak ucieczki w polach'),
  nie('FC', 'Znaczniki zegara'),
  nie('FM', 'Wiele położeń pola'),
  nie('FL', 'Powiązanie czcionek'),
  nie('SF', 'Numeracja z maską'),
  nie('TO', 'Kopiowanie obiektów'),
  nie('IL', 'Wczytanie obrazu jako tła'),
  nie('DY', 'Zapis pliku (grafika, czcionka)', '~'),
  nie('DB', 'Zapis czcionki bitmapowej', '~'),
  nie('DE', 'Zapis tabeli kodowania', '~'),
  nie('DS', 'Zapis czcionki skalowalnej', '~'),
  nie('DT', 'Zapis czcionki TrueType', '~'),
  nie('DU', 'Zapis czcionki TrueType', '~'),
  nie('EG', 'Usunięcie grafik z pamięci', '~'),
];

/** Ustawienia drukarki pomijane bez ostrzeżenia (nie zmieniają wyglądu etykiety). */
const POMIJANE_CARET = [
  'PR', 'MD', 'MN', 'MT', 'MM', 'MF', 'ML', 'MP', 'MW', 'MI', 'JU', 'JZ', 'JM', 'JS', 'JB', 'JJ', 'JW',
  'JT', 'JH', 'JI', 'JP', 'LT', 'PF', 'PN', 'PP', 'PA', 'PH', 'SC', 'SE', 'SL', 'SO', 'SQ', 'SR', 'SS', 'ST',
  'SX', 'SZ', 'SP', 'KL', 'KN', 'KP', 'KD', 'KV', 'CM', 'CO', 'CV', 'ID', 'IS', 'HH', 'HG', 'HT', 'HW', 'HZ',
  'HF', 'HV', 'HY', 'WD', 'XB', 'ZZ', 'NC', 'NI', 'NN', 'NP', 'NS', 'NT', 'NW', 'NB', 'MA', 'RF', 'RS', 'RT',
  'RW', 'RB', 'RI', 'RM', 'RN', 'RR', 'RU', 'WT', 'WV', 'WA', 'WE', 'WF', 'WI', 'WL', 'WP', 'WR', 'WS', 'WX',
  'FI', 'LF', 'DN', 'PL', 'TA', 'CN', 'MC', 'JC', 'JD', 'JL', 'JR', 'PE', 'SI', 'XS', 'HL', 'HD', 'HR', 'HA',
];
const POMIJANE_TILDE = [
  'HI', 'HM', 'HS', 'HU', 'HB', 'HD', 'HQ', 'JA', 'JB', 'JC', 'JD', 'JE', 'JF', 'JG', 'JI', 'JL', 'JN', 'JO',
  'JP', 'JQ', 'JR', 'JS', 'JX', 'KB', 'NC', 'NT', 'PL', 'PP', 'PR', 'PS', 'RO', 'SD', 'TA', 'WC', 'WQ', 'WR',
  'WS', 'DN', 'NR', 'NS', 'RV', 'HL', 'LH', 'SO', 'JH', 'HW', 'HZ', 'JK', 'JM', 'MA', 'PH',
];

for (const c of POMIJANE_CARET) COMMANDS.push(pomijam(c, 'Ustawienie drukarki, nie zmienia wyglądu etykiety'));
for (const c of POMIJANE_TILDE) COMMANDS.push(pomijam(c, 'Polecenie sterujące drukarką, nie zmienia wyglądu etykiety', '~'));

const byKey = new Map<string, CommandInfo>();
for (const c of COMMANDS) {
  const key = c.prefix + c.code;
  if (!byKey.has(key)) byKey.set(key, c);
}

/** Informacja o poleceniu albo undefined, gdy nieznane. */
export function commandInfo(prefix: '^' | '~', code: string): CommandInfo | undefined {
  return byKey.get(prefix + code);
}

/** Kody poleceń sterujących (~), które przerywają dane pola ^FD. */
export function isKnownTilde(code: string): boolean {
  return byKey.has('~' + code);
}
