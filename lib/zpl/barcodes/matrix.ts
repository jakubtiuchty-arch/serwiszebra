/**
 * Kody 2D (QR, DataMatrix, PDF417, Aztec) i Code 93 – przez bwip-js (licencja MIT).
 * Biblioteka jest duża, dlatego ładujemy ją asynchronicznie (osobny plik w buildzie).
 */
/** Używamy tylko funkcji raw() – zwraca macierz modułów bez rysowania. */
type Bwip = { raw: (bcid: string, text: string, opts: Record<string, unknown>) => unknown };
let bwipjs: Bwip | null = null;
let loading: Promise<void> | null = null;

/** Wczytuje bwip-js; po zakończeniu kody 2D mogą być rysowane. */
export function loadBarcodeLibrary(): Promise<void> {
  if (!loading) {
    loading = import('bwip-js').then((m) => {
      bwipjs = ((m as { default?: unknown }).default ?? m) as Bwip;
    });
  }
  return loading;
}

export function barcodeLibraryReady(): boolean {
  return bwipjs !== null;
}

function lib(): Bwip {
  if (!bwipjs) throw new Error('Biblioteka kodów 2D jeszcze się wczytuje.');
  return bwipjs;
}

export interface Matrix {
  /** Liczba modułów w poziomie. */
  cols: number;
  /** Liczba wierszy modułów. */
  rows: number;
  /** cols*rows wartości 0/1. */
  bits: Uint8Array;
}

type RawMatrix = { pixs: number[]; pixx: number; pixy: number };

function rawMatrix(bcid: string, text: string, opts: Record<string, unknown>): Matrix {
  const res = lib().raw(bcid, text, opts) as unknown as RawMatrix[];
  const r = res[0];
  return { cols: r.pixx, rows: r.pixy, bits: Uint8Array.from(r.pixs) };
}

/** QR. Dane w „ciągu binarnym” (1 znak = 1 bajt). */
export function qrMatrix(data: string, ecc: 'L' | 'M' | 'Q' | 'H'): Matrix {
  return rawMatrix('qrcode', data, { eclevel: ecc, binarytext: true });
}

export function dataMatrix(data: string, opts: { cols?: number; rows?: number; rectangular?: boolean }): Matrix {
  const o: Record<string, unknown> = { binarytext: true };
  if (opts.cols && opts.rows) {
    o.columns = opts.cols;
    o.rows = opts.rows;
  } else if (opts.rectangular) {
    o.format = 'rectangle';
  }
  return rawMatrix('datamatrix', data, o);
}

export function pdf417Matrix(
  data: string,
  opts: { columns?: number; rows?: number; security?: number; compact?: boolean },
): Matrix {
  const o: Record<string, unknown> = { binarytext: true, rowmult: 1 };
  if (opts.columns) o.columns = opts.columns;
  if (opts.rows) o.rows = opts.rows;
  if (opts.security !== undefined && opts.security > 0) o.eclevel = opts.security;
  const m = rawMatrix(opts.compact ? 'pdf417compact' : 'pdf417', data, o);
  return m;
}

export function aztecMatrix(data: string, eccPercent?: number): Matrix {
  const o: Record<string, unknown> = { binarytext: true };
  if (eccPercent) o.eclevel = eccPercent;
  return rawMatrix('azteccode', data, o);
}

/** Code 93: szerokości w modułach (od kreski). */
export function code93Modules(data: string): number[] {
  const res = lib().raw('code93', data, { includecheck: true }) as unknown as Array<{
    sbs: number[];
  }>;
  return res[0].sbs;
}
