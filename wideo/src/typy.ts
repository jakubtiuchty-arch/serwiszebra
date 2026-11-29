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
  // elementy planszy wycięte przez scripts/elementy-png.mjs (data-anim) — po kolei lekko się powiększają
  elementy?: { src: string; x: number; y: number; w: number; h: number }[]
}

export interface DaneFilmu {
  tytul: string
  koniec: number
  sceny: Scena[]
  // nagranie lektora w katalogu filmu (np. lektor.mp3)
  lektor?: string
  // banerek „Subskrybuj + dzwonek” (bez lektora): na której planszy, ile sekund od jej początku, jak długo;
  // dzwieki: pliki w katalogu filmu (Epidemic Sound — licencja na jeden film, każdy film pobiera własne)
  baner?: { plansza: string; start: number; dlugosc: number; dzwieki?: { klik: string; dzwonek: string } }
}
