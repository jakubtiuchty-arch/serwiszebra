/**
 * Code 128 (^BC) z trybami ZPL:
 *  N – zwykły: start w zestawie B, kody wywołania >9 >: >; >5 >6 >7 >8 ...
 *  A – automatyczny: drukarka sama dobiera zestawy A/B/C,
 *  U – UCC Case Mode (19 cyfr + cyfra kontrolna, FNC1),
 *  D – UCC/EAN (GS1-128) z identyfikatorami w nawiasach.
 */
import { type LinearResult, modulesToDots, mod10 } from './linear';

export const C128_PATTERNS = [
  '212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312', '132212', '221213',
  '221312', '231212', '112232', '122132', '122231', '113222', '123122', '123221', '223211', '221132',
  '221231', '213212', '223112', '312131', '311222', '321122', '321221', '312212', '322112', '322211',
  '212123', '212321', '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313',
  '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121', '313121', '211331',
  '231131', '213113', '213311', '213131', '311123', '311321', '331121', '312113', '312311', '332111',
  '314111', '221411', '431111', '111224', '111422', '121124', '121421', '141122', '141221', '112214',
  '112412', '122114', '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111',
  '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112', '421211', '212141',
  '214121', '412121', '111143', '111341', '131141', '114113', '114311', '411113', '411311', '113141',
  '114131', '311141', '411131', '211412', '211214', '211232', '2331112',
];

const START_A = 103;
const START_B = 104;
const START_C = 105;
const STOP = 106;
const FNC1 = 102;
type CSet = 'A' | 'B' | 'C';

const FNC1_TOKEN = -1;

function valuesToWidths(values: number[], module: number): number[] {
  const out: number[] = [];
  for (const v of values) out.push(...modulesToDots(C128_PATTERNS[v], module));
  return out;
}

function withChecksum(values: number[]): number[] {
  let sum = values[0];
  for (let k = 1; k < values.length; k++) sum += values[k] * k;
  return [...values, sum % 103, STOP];
}

const isDigit = (c: number) => c >= 48 && c <= 57;

/** Wartość znaku w zestawie A albo B; -1 gdy znak nie należy do zestawu. */
function valueIn(set: 'A' | 'B', c: number): number {
  if (set === 'A') {
    if (c >= 32 && c <= 95) return c - 32;
    if (c >= 0 && c < 32) return c + 64;
    return -1;
  }
  if (c >= 32 && c <= 127) return c - 32;
  return -1;
}

/** Tryb N: dane z kodami wywołania ZPL. */
function encodeModeN(data: string): { values: number[]; text: string; warning?: string } {
  const values: number[] = [];
  let text = '';
  let warning: string | undefined;
  let set: CSet = 'B';
  let i = 0;
  if (data.startsWith('>9')) {
    set = 'A';
    i = 2;
  } else if (data.startsWith('>:')) {
    set = 'B';
    i = 2;
  } else if (data.startsWith('>;')) {
    set = 'C';
    i = 2;
  }
  values.push(set === 'A' ? START_A : set === 'B' ? START_B : START_C);
  const switchTo = (target: CSet) => {
    if (target === set) return;
    if (target === 'C') values.push(99);
    else if (target === 'B') values.push(100);
    else values.push(set === 'B' ? 101 : 101);
    set = target;
  };
  while (i < data.length) {
    const ch = data[i];
    if (ch === '>' && i + 1 < data.length) {
      const nx = data[i + 1];
      i += 2;
      switch (nx) {
        case '<':
          if (set === 'C') switchTo('B');
          values.push(62);
          text += '^';
          continue;
        case '0':
          if (set === 'C') switchTo('B');
          values.push(30);
          text += '>';
          continue;
        case '=':
          if (set === 'C') switchTo('B');
          values.push(94);
          if (set === 'B') text += '~';
          continue;
        case '1':
          if (set === 'C') switchTo('B');
          values.push(95);
          continue;
        case '2':
          values.push(96);
          continue;
        case '3':
          values.push(97);
          continue;
        case '4':
          values.push(98);
          continue;
        case '5':
          switchTo('C');
          continue;
        case '6':
          if (set === 'B') values.push(100); // FNC4
          else switchTo('B');
          continue;
        case '7':
          if (set === 'A') values.push(101); // FNC4
          else switchTo('A');
          continue;
        case '8':
          values.push(FNC1);
          continue;
        case '9':
          switchTo('A');
          continue;
        case ':':
          switchTo('B');
          continue;
        case ';':
          switchTo('C');
          continue;
        default:
          i -= 1; // samotny '>' jako zwykły znak
      }
    }
    const c = data.charCodeAt(i);
    if (set === 'C') {
      if (i + 1 < data.length && isDigit(c) && isDigit(data.charCodeAt(i + 1))) {
        values.push((c - 48) * 10 + data.charCodeAt(i + 1) - 48);
        text += data.slice(i, i + 2);
        i += 2;
        continue;
      }
      switchTo('B');
      continue;
    }
    let v = valueIn(set, c);
    if (v < 0) {
      const other: 'A' | 'B' = set === 'A' ? 'B' : 'A';
      if (valueIn(other, c) >= 0) {
        switchTo(other);
        v = valueIn(other, c);
      } else {
        warning = 'Znak spoza zakresu Code 128 został pominięty.';
        i++;
        continue;
      }
    }
    values.push(v);
    if (c >= 32) text += ch;
    i++;
  }
  return { values, text, warning };
}

/** Tryb automatyczny: tokeny = kody znaków albo FNC1_TOKEN. */
function encodeAuto(tokens: number[], fnc1First = false): number[] {
  const n = tokens.length;
  const digitRun = new Array<number>(n + 1).fill(0);
  for (let k = n - 1; k >= 0; k--) digitRun[k] = isDigit(tokens[k]) ? digitRun[k + 1] + 1 : 0;
  const needsA = (from: number) => {
    for (let k = from; k < n; k++) {
      const c = tokens[k];
      if (c >= 0 && c < 32) return true;
      if (c >= 96) return false;
    }
    return false;
  };
  const values: number[] = [];
  let set: CSet;
  const first = digitRun[0];
  if (first >= 4 || (first === n && n >= 2 && n % 2 === 0) || (fnc1First && first >= 2)) set = 'C';
  else set = needsA(0) ? 'A' : 'B';
  values.push(set === 'A' ? START_A : set === 'B' ? START_B : START_C);
  if (fnc1First) values.push(FNC1);
  let i = 0;
  while (i < n) {
    const c = tokens[i];
    if (c === FNC1_TOKEN) {
      values.push(FNC1);
      i++;
      continue;
    }
    if (set === 'C') {
      if (digitRun[i] >= 2) {
        values.push((c - 48) * 10 + tokens[i + 1] - 48);
        i += 2;
        continue;
      }
      const target: 'A' | 'B' = needsA(i) ? 'A' : 'B';
      values.push(target === 'A' ? 101 : 100);
      set = target;
      continue;
    }
    const run = digitRun[i];
    const atEnd = i + run === n;
    if ((atEnd && run >= 4) || run >= 6) {
      if (run % 2 === 1) {
        values.push(valueIn(set, c));
        i++;
      }
      values.push(99);
      set = 'C';
      continue;
    }
    let v = valueIn(set, c);
    if (v < 0) {
      const other: 'A' | 'B' = set === 'A' ? 'B' : 'A';
      v = valueIn(other, c);
      if (v < 0) {
        i++;
        continue;
      }
      // Jeden znak: SHIFT, więcej: zmiana zestawu.
      const nextC = i + 1 < n ? tokens[i + 1] : -2;
      if (nextC >= 0 && valueIn(set, nextC) >= 0 && valueIn(other, nextC) < 0) {
        values.push(98, v);
      } else {
        values.push(other === 'A' ? 101 : 100, v);
        set = other;
      }
      i++;
      continue;
    }
    values.push(v);
    i++;
  }
  return values;
}

/** Stałe długości danych dla identyfikatorów GS1 (bez FNC1 po nich). */
const GS1_FIXED: Record<string, number> = {
  '00': 18, '01': 14, '02': 14, '03': 14, '04': 16, '11': 6, '12': 6, '13': 6, '14': 6, '15': 6,
  '16': 6, '17': 6, '18': 6, '19': 6, '20': 2, '31': 6, '32': 6, '33': 6, '34': 6, '35': 6, '36': 6, '41': 13,
};

export function encodeCode128(data: string, mode: string, module: number): LinearResult {
  const m = (mode || 'N').toUpperCase();
  if (m === 'A') {
    const tokens: number[] = [];
    let text = '';
    for (let i = 0; i < data.length; i++) {
      if (data[i] === '>' && data[i + 1] === '8') {
        tokens.push(FNC1_TOKEN);
        i++;
        continue;
      }
      tokens.push(data.charCodeAt(i));
      text += data[i];
    }
    return { widths: valuesToWidths(withChecksum(encodeAuto(tokens)), module), text };
  }
  if (m === 'U') {
    let digits = data.replace(/\D/g, '');
    if (digits.length > 19) digits = digits.slice(0, 19);
    digits = digits.padStart(19, '0');
    digits += String(mod10(digits));
    const tokens = [...digits].map((c) => c.charCodeAt(0));
    const values = encodeAuto(tokens, true);
    const text = `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    return { widths: valuesToWidths(withChecksum(values), module), text };
  }
  if (m === 'D') {
    // (01)12345678901231(10)ABC → FNC1 01... [FNC1 po polach zmiennej długości]
    const tokens: number[] = [];
    const parts = [...data.matchAll(/\((\d{2,4})\)([^(]*)/g)];
    if (parts.length === 0) {
      for (const ch of data.replace(/>8/g, '')) tokens.push(ch.charCodeAt(0));
    } else {
      parts.forEach((p, idx) => {
        const ai = p[1];
        const val = p[2];
        for (const ch of ai + val) tokens.push(ch.charCodeAt(0));
        const fixed = GS1_FIXED[ai.slice(0, 2)];
        if (idx < parts.length - 1 && fixed === undefined) tokens.push(FNC1_TOKEN);
      });
    }
    return { widths: valuesToWidths(withChecksum(encodeAuto(tokens, true)), module), text: data };
  }
  const { values, text, warning } = encodeModeN(data);
  return { widths: valuesToWidths(withChecksum(values), module), text, warning };
}
