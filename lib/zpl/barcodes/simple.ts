/** Code 39 (^B3), Interleaved 2 of 5 (^B2), EAN-13 (^BE), EAN-8 (^B8), UPC-A (^BU). */
import { type LinearResult, mod10 } from './linear';

// ---------- Code 39 ----------

const C39_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-. $/+%';
export const C39_PATTERNS: Record<string, string> = {
  '0': 'nnnwwnwnn', '1': 'wnnwnnnnw', '2': 'nnwwnnnnw', '3': 'wnwwnnnnn', '4': 'nnnwwnnnw',
  '5': 'wnnwwnnnn', '6': 'nnwwwnnnn', '7': 'nnnwnnwnw', '8': 'wnnwnnwnn', '9': 'nnwwnnwnn',
  A: 'wnnnnwnnw', B: 'nnwnnwnnw', C: 'wnwnnwnnn', D: 'nnnnwwnnw', E: 'wnnnwwnnn',
  F: 'nnwnwwnnn', G: 'nnnnnwwnw', H: 'wnnnnwwnn', I: 'nnwnnwwnn', J: 'nnnnwwwnn',
  K: 'wnnnnnnww', L: 'nnwnnnnww', M: 'wnwnnnnwn', N: 'nnnnwnnww', O: 'wnnnwnnwn',
  P: 'nnwnwnnwn', Q: 'nnnnnnwww', R: 'wnnnnnwwn', S: 'nnwnnnwwn', T: 'nnnnwnwwn',
  U: 'wwnnnnnnw', V: 'nwwnnnnnw', W: 'wwwnnnnnn', X: 'nwnnwnnnw', Y: 'wwnnwnnnn',
  Z: 'nwwnwnnnn', '-': 'nwnnnnwnw', '.': 'wwnnnnwnn', ' ': 'nwwnnnwnn', $: 'nwnwnwnnn',
  '/': 'nwnwnnnwn', '+': 'nwnnnwnwn', '%': 'nnnwnwnwn', '*': 'nwnnwnwnn',
};

function nw(pattern: string, narrow: number, wide: number): number[] {
  return [...pattern].map((c) => (c === 'w' ? wide : narrow));
}

export function encodeCode39(data: string, check: boolean, narrow: number, wide: number): LinearResult {
  let warning: string | undefined;
  let clean = '';
  for (const ch of data.toUpperCase()) {
    if (C39_CHARS.includes(ch)) clean += ch;
    else warning = `Znak „${ch}” nie występuje w Code 39 i został pominięty.`;
  }
  if (check) {
    let sum = 0;
    for (const ch of clean) sum += C39_CHARS.indexOf(ch);
    clean += C39_CHARS[sum % 43];
  }
  const full = '*' + clean + '*';
  const widths: number[] = [];
  [...full].forEach((ch, idx) => {
    widths.push(...nw(C39_PATTERNS[ch], narrow, wide));
    if (idx < full.length - 1) widths.push(narrow); // przerwa między znakami
  });
  return { widths, text: full, warning };
}

// ---------- Interleaved 2 of 5 ----------

const I25 = ['nnwwn', 'wnnnw', 'nwnnw', 'wwnnn', 'nnwnw', 'wnwnn', 'nwwnn', 'nnnww', 'wnnwn', 'nwnwn'];

export function encodeI2of5(data: string, check: boolean, narrow: number, wide: number): LinearResult {
  let digits = data.replace(/\D/g, '');
  const warning = digits.length !== data.length ? 'Interleaved 2 of 5 przyjmuje tylko cyfry.' : undefined;
  if (check) digits += String(mod10(digits));
  if (digits.length % 2 === 1) digits = '0' + digits;
  const widths: number[] = [narrow, narrow, narrow, narrow];
  for (let i = 0; i < digits.length; i += 2) {
    const a = I25[+digits[i]];
    const b = I25[+digits[i + 1]];
    for (let k = 0; k < 5; k++) {
      widths.push(a[k] === 'w' ? wide : narrow);
      widths.push(b[k] === 'w' ? wide : narrow);
    }
  }
  widths.push(wide, narrow, narrow);
  return { widths, text: digits, warning };
}

// ---------- EAN / UPC ----------

const L_CODES = ['3211', '2221', '2122', '1411', '1132', '1231', '1114', '1312', '1213', '3112'];
const PARITY = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];

export interface EanResult {
  /** Szerokości elementów w punktach (od kreski). */
  widths: number[];
  /** Dla każdego elementu: czy to wydłużona kreska strażnika. */
  guard: boolean[];
  /** Pełne cyfry z cyfrą kontrolną. */
  digits: string;
  warning?: string;
}

function digitWidths(d: number, kind: 'L' | 'G' | 'R'): number[] {
  const w = [...L_CODES[d]].map(Number);
  return kind === 'G' ? w.reverse() : w;
}

function push(res: EanResult, ws: number[], module: number, guard: boolean) {
  for (const w of ws) {
    res.widths.push(w * module);
    res.guard.push(guard);
  }
}

function cleanDigits(data: string, len: number, name: string): { digits: string; warning?: string } {
  let warning: string | undefined;
  let digits = data.replace(/\D/g, '');
  if (digits.length !== data.length) warning = `${name} przyjmuje tylko cyfry, resztę znaków pominięto.`;
  if (digits.length > len) {
    const given = digits.slice(len, len + 1);
    digits = digits.slice(0, len);
    const ok = String(mod10(digits));
    if (given && given !== ok) warning = `Cyfra kontrolna ${given} jest błędna, drukarka wstawi ${ok}.`;
  } else if (digits.length < len) {
    digits = digits.padStart(len, '0');
  }
  return { digits: digits + String(mod10(digits)), warning };
}

export function encodeEan13(data: string, module: number, upc = false): EanResult {
  const { digits, warning } = upc ? cleanDigits(data, 11, 'UPC-A') : cleanDigits(data, 12, 'EAN-13');
  const full = upc ? '0' + digits : digits;
  const res: EanResult = { widths: [], guard: [], digits, warning };
  const parity = PARITY[+full[0]];
  push(res, [1, 1, 1], module, true);
  for (let i = 1; i <= 6; i++) push(res, digitWidths(+full[i], parity[i - 1] as 'L' | 'G'), module, upc && i === 1);
  push(res, [1, 1, 1, 1, 1], module, true);
  for (let i = 7; i <= 12; i++) push(res, digitWidths(+full[i], 'R'), module, upc && i === 12);
  push(res, [1, 1, 1], module, true);
  return res;
}

export function encodeEan8(data: string, module: number): EanResult {
  const { digits, warning } = cleanDigits(data, 7, 'EAN-8');
  const res: EanResult = { widths: [], guard: [], digits, warning };
  push(res, [1, 1, 1], module, true);
  for (let i = 0; i < 4; i++) push(res, digitWidths(+digits[i], 'L'), module, false);
  push(res, [1, 1, 1, 1, 1], module, true);
  for (let i = 4; i < 8; i++) push(res, digitWidths(+digits[i], 'R'), module, false);
  push(res, [1, 1, 1], module, true);
  return res;
}
