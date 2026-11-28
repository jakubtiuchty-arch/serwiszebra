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
}
