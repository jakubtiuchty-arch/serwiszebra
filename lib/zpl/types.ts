/** Wspólne typy przeglądarki etykiet ZPL. */

export type Severity = 'error' | 'warning' | 'info';

export interface Diagnostic {
  /** Początek fragmentu w kodzie źródłowym (indeks znaku). */
  from: number;
  /** Koniec fragmentu (wyłącznie). */
  to: number;
  /** Numer linii (od 1). */
  line: number;
  severity: Severity;
  message: string;
  /** Krótki kod reguły, np. "brak-xz". */
  rule: string;
}

export interface Command {
  /** Znak prefiksu w chwili odczytu (domyślnie ^ albo ~). */
  prefix: '^' | '~';
  /** Kod polecenia wielkimi literami: "XA", "FO", "A" (czcionka), "A@", "BC"... */
  code: string;
  /** Surowe parametry (bez znaków CR/LF). */
  params: string;
  /** Indeks znaku prefiksu w źródle. */
  from: number;
  /** Indeks pierwszego znaku parametrów. */
  paramsFrom: number;
  /** Koniec polecenia (wyłącznie). */
  to: number;
  /** Polecenie wstawione z szablonu ^XF. */
  fromTemplate?: boolean;
}

export type Orientation = 'N' | 'R' | 'I' | 'B';

export interface LabelSize {
  /** Szerokość etykiety w punktach (dots). */
  width: number;
  /** Wysokość etykiety w punktach. */
  height: number;
  /** Gęstość w punktach na milimetr: 6, 8, 12 albo 24. */
  dpmm: number;
}
