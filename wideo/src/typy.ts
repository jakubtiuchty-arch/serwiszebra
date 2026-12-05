export interface Scena {
  od: number
  do: number
  plansza: string
  tekst: string
  kod?: boolean
  ujecie?: string
  // kiedy lektor mówi w tej scenie; bez nich napisy zajmują całą scenę
  tekstOd?: number
  tekstDo?: number
  // elementy planszy wycięte przez scripts/elementy-png.mjs (data-anim) — po kolei lekko się powiększają;
  // z pojawia (data-pojawia w plansze.html, sekundy od początku sceny) element nie jest na planszy PNG
  // i wskakuje dopiero w tej chwili (np. „NIE”, gdy lektor je mówi)
  elementy?: { src: string; x: number; y: number; w: number; h: number; pojawia?: number }[]
}

export interface DaneFilmu {
  tytul: string
  koniec: number
  sceny: Scena[]
  // nagranie lektora w katalogu filmu (np. lektor.mp3)
  lektor?: string
  // podkład muzyczny w katalogu filmu (np. muzyka.mp3, znormalizowany do −14 LUFS); ściszany pod lektorem:
  // podGlosem = głośność w czasie mowy, przerwa = między scenami (domyślnie 0,1 i 0,18)
  muzyka?: { plik: string; podGlosem?: number; przerwa?: number }
  // banerek „Subskrybuj + dzwonek” (bez lektora): na której planszy, ile sekund od jej początku, jak długo;
  // dzwieki: pliki w katalogu filmu (Epidemic Sound — licencja na jeden film, każdy film pobiera własne)
  baner?: { plansza: string; start: number; dlugosc: number; dzwieki?: { klik: string; dzwonek: string } }
}
