/** Wynik kodu liniowego: szerokości elementów w punktach (naprzemiennie kreska, przerwa, zaczynając od kreski). */
export interface LinearResult {
  widths: number[];
  /** Tekst linii interpretacji (pod lub nad kodem). */
  text: string;
  /** Ostrzeżenie o danych (np. niedozwolone znaki). */
  warning?: string;
}

/** Zamienia wzór cyfrowy "211214" (moduły) na szerokości w punktach. */
export function modulesToDots(pattern: string, module: number): number[] {
  const out: number[] = [];
  for (const ch of pattern) out.push(Number(ch) * module);
  return out;
}

/** Łączy kolejne wzorce, sklejając sąsiednie elementy tego samego koloru. */
export function concatWidths(parts: number[][]): number[] {
  const out: number[] = [];
  for (const p of parts) {
    for (const w of p) {
      // Elementy naprzemienne: parzysty indeks = kreska.
      out.push(w);
    }
  }
  return out;
}

/** Suma modulo 10 (GS1): wagi 3 i 1 od prawej. */
export function mod10(digits: string): number {
  let sum = 0;
  for (let i = digits.length - 1, k = 0; i >= 0; i--, k++) {
    const d = digits.charCodeAt(i) - 48;
    sum += d * (k % 2 === 0 ? 3 : 1);
  }
  return (10 - (sum % 10)) % 10;
}
