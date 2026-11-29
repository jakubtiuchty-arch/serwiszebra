/**
 * Lexer ZPL: dzieli tekst na polecenia ^XX / ~XX z parametrami.
 *
 * Zasady drukarki Zebra, które odwzorowujemy:
 *  - parametry polecenia ciągną się do następnego prefiksu (^ albo ~),
 *  - znaki CR i LF są ignorowane wszędzie (także w danych ^FD),
 *  - ^A jest wyjątkiem: druga litera to nazwa czcionki, nie część kodu,
 *  - ^CC / ^CT / ^CD zmieniają znaki prefiksów i separator.
 */
import type { Command, Diagnostic } from './types';
import { isKnownTilde } from './commands';

export interface LexResult {
  commands: Command[];
  diagnostics: Diagnostic[];
  /** Separator parametrów obowiązujący dla każdego polecenia (zwykle przecinek). */
  delimiters: string[];
}

/** Polecenia, których parametr to dane (mogą zawierać przecinki i tyldy). */
const DATA_COMMANDS = new Set(['FD', 'FV', 'FX', 'GF', 'DG']);

export function lineStarts(src: string): number[] {
  const starts = [0];
  for (let i = 0; i < src.length; i++) if (src.charCodeAt(i) === 10) starts.push(i + 1);
  return starts;
}

export function lineAt(starts: number[], offset: number): number {
  let lo = 0;
  let hi = starts.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (starts[mid] <= offset) lo = mid;
    else hi = mid - 1;
  }
  return lo + 1;
}

export function lex(src: string): LexResult {
  const commands: Command[] = [];
  const delimiters: string[] = [];
  const diagnostics: Diagnostic[] = [];
  const starts = lineStarts(src);
  let caret = '^';
  let tilde = '~';
  let delim = ',';
  const n = src.length;

  const isPrefix = (ch: string) => ch === caret || ch === tilde;

  // Tekst przed pierwszym poleceniem.
  let i = 0;
  while (i < n && !isPrefix(src[i])) i++;
  if (src.slice(0, i).trim().length > 0) {
    diagnostics.push({
      from: 0,
      to: i,
      line: 1,
      severity: 'warning',
      rule: 'tekst-poza',
      message: 'Drukarka pominie tekst przed pierwszym poleceniem.',
    });
  }

  while (i < n) {
    const from = i;
    const prefix: '^' | '~' = src[i] === caret ? '^' : '~';
    i++;
    // Kod: dwa znaki, z pominięciem CR/LF.
    let code = '';
    while (i < n && code.length < 2) {
      const ch = src[i];
      if (ch === '\r' || ch === '\n') {
        i++;
        continue;
      }
      if (isPrefix(ch)) break;
      code += ch;
      i++;
    }
    code = code.toUpperCase();
    let paramsFrom = i;
    if (prefix === '^' && code.length >= 1 && code[0] === 'A' && code !== 'A@') {
      // ^A0N,30,30 → kod "A", parametry "0N,30,30"
      if (code.length === 2) {
        paramsFrom = i - 1;
        i = paramsFrom;
      }
      code = 'A';
    }
    if (code.length < 2 && code !== 'A') {
      diagnostics.push({
        from,
        to: i,
        line: lineAt(starts, from),
        severity: 'error',
        rule: 'niepelne',
        message: `Niepełne polecenie „${prefix}${code}”: po ${prefix} muszą stać dwa znaki.`,
      });
    }
    // ^CC / ^CT / ^CD: parametrem jest dokładnie jeden znak (nowy prefiks lub separator).
    if (code === 'CC' || code === 'CT' || code === 'CD') {
      let j = i;
      while (j < n && (src[j] === '\r' || src[j] === '\n')) j++;
      const ch = j < n ? src[j] : '';
      const end = ch ? j + 1 : j;
      commands.push({ prefix, code, params: ch, from, paramsFrom: i, to: end });
      delimiters.push(delim);
      if (ch && !/\s/.test(ch)) {
        if (code === 'CC') caret = ch;
        else if (code === 'CT') tilde = ch;
        else delim = ch;
      }
      i = end;
      while (i < n && !isPrefix(src[i])) i++;
      continue;
    }
    // Parametry do następnego prefiksu.
    const isData = DATA_COMMANDS.has(code) || code === 'SN';
    let j = i;
    while (j < n) {
      const ch = src[j];
      if (ch === caret) break;
      if (ch === tilde) {
        if (!isData) break;
        // W danych pola tylda przerywa tylko znane polecenie sterujące (~DG, ~JA...).
        const next = src.slice(j + 1, j + 3).toUpperCase();
        if (isKnownTilde(next)) break;
      }
      j++;
    }
    const raw = src.slice(paramsFrom, j);
    const params = raw.replace(/[\r\n]/g, '');
    commands.push({ prefix, code, params, from, paramsFrom, to: j });
    delimiters.push(delim);
    i = j;
  }
  return { commands, diagnostics, delimiters };
}

/** Dzieli parametry polecenia według separatora. */
export function splitParams(params: string, delim = ','): string[] {
  return params.split(delim);
}
