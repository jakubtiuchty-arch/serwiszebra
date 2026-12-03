/**
 * Kodowanie danych pól: ^FH (szesnastkowo), ^CI (strona kodowa).
 *
 * Drukarka dostaje bajty. Kod z edytora traktujemy tak, jakby plik był zapisany w UTF-8
 * (tak robi praktycznie każdy edytor). Dlatego polskie znaki bez ^CI28 dają „krzaki”,
 * dokładnie jak na prawdziwej drukarce.
 */

const utf8 = new TextEncoder();

/** Zebra Code Page 850 – znaki 0x80–0xFF. */
const CP850_HIGH =
  'ÇüéâäàåçêëèïîìÄÅ' +
  'ÉæÆôöòûùÿÖÜø£Ø×ƒ' +
  'áíóúñÑªº¿®¬½¼¡«»' +
  '░▒▓│┤ÁÂÀ©╣║╗╝¢¥┐' +
  '└┴┬├─┼ãÃ╚╔╩╦╠═╬¤' +
  'ðÐÊËÈıÍÎÏ┘┌█▄¦Ì▀' +
  'ÓßÔÒõÕµþÞÚÛÙýÝ¯´' +
  '­±‗¾¶§÷¸°¨·¹³²■ ';

/** Kod z edytora → bajty, które dostałaby drukarka (UTF-8). */
export function toBytes(text: string): Uint8Array {
  return utf8.encode(text);
}

/** Dekoduje sekwencje ^FH: znak ucieczki + dwie cyfry szesnastkowe → bajt. */
export function decodeHex(bytes: Uint8Array, escape: string): Uint8Array {
  const esc = escape.charCodeAt(0);
  const out: number[] = [];
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    if (b === esc && i + 2 < bytes.length && isHex(bytes[i + 1]) && isHex(bytes[i + 2])) {
      out.push(parseInt(String.fromCharCode(bytes[i + 1], bytes[i + 2]), 16));
      i += 2;
    } else {
      out.push(b);
    }
  }
  return Uint8Array.from(out);
}

function isHex(b: number | undefined): boolean {
  if (b === undefined) return false;
  return (b >= 48 && b <= 57) || (b >= 65 && b <= 70) || (b >= 97 && b <= 102);
}

const decoders = new Map<string, TextDecoder>();
function decoder(label: string): TextDecoder | null {
  if (!decoders.has(label)) {
    try {
      decoders.set(label, new TextDecoder(label));
    } catch {
      return null;
    }
  }
  return decoders.get(label)!;
}

/** Nazwa kodowania dla ^CI (do komunikatów). */
export function ciName(ci: number): string {
  if (ci <= 12) return 'Code Page 850 (zestaw ' + ci + ')';
  if (ci === 13) return 'Zebra Code Page 850';
  if (ci === 27) return 'Code Page 1252';
  if (ci === 28) return 'UTF-8';
  if (ci === 29) return 'UTF-16 BE';
  if (ci === 30) return 'UTF-16 LE';
  if (ci === 31) return 'Code Page 1250';
  if (ci === 33) return 'Code Page 1251';
  if (ci === 34) return 'Code Page 1253';
  if (ci === 35) return 'Code Page 1254';
  if (ci === 36) return 'Code Page 1255';
  return 'kodowanie ' + ci;
}

/** Bajty pola → tekst do narysowania według ^CI. */
export function decodeText(bytes: Uint8Array, ci: number): string {
  const label =
    ci === 28 ? 'utf-8'
    : ci === 29 ? 'utf-16be'
    : ci === 30 ? 'utf-16le'
    : ci === 27 ? 'windows-1252'
    : ci === 31 ? 'windows-1250'
    : ci === 33 ? 'windows-1251'
    : ci === 34 ? 'windows-1253'
    : ci === 35 ? 'windows-1254'
    : ci === 36 ? 'windows-1255'
    : null;
  if (label) {
    const d = decoder(label);
    if (d) return d.decode(bytes);
  }
  // ^CI0–13 (i pozostałe): Zebra Code Page 850. Narodowe zamienniki znaków
  // (np. # → £ w ^CI2) pomijamy – patrz README.
  let s = '';
  for (const b of bytes) s += b >= 0x80 ? CP850_HIGH[b - 0x80] : String.fromCharCode(b);
  return s;
}

/** Bajty → „ciąg binarny” (jeden znak = jeden bajt) dla generatorów kodów kreskowych. */
export function bytesToBinary(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return s;
}

/** Czy tekst zawiera znaki spoza ASCII. */
export function hasNonAscii(text: string): boolean {
  return /[^\x00-\x7f]/.test(text);
}
