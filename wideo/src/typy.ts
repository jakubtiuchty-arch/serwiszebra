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
}

export interface DaneFilmu {
  tytul: string
  koniec: number
  sceny: Scena[]
  // nagranie lektora w katalogu filmu (np. lektor.mp3)
  lektor?: string
  // banerek „Subskrybuj + dzwonek” (bez lektora): na której planszy, ile sekund od jej początku, jak długo
  baner?: { plansza: string; start: number; dlugosc: number }
}
