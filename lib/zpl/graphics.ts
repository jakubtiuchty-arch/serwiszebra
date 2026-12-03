/** Dekodowanie grafik ^GF i ~DG (ASCII hex z kompresją Zebra, :Z64:, :B64:, binarnie). */
import { unzlibSync } from 'fflate';

export interface Bitmap {
  /** Szerokość w punktach (bajty na wiersz × 8). */
  width: number;
  height: number;
  bytesPerRow: number;
  /** height × bytesPerRow bajtów; bit 1 = czarny punkt. */
  data: Uint8Array;
}

export interface GraphicDecode {
  bitmap: Bitmap | null;
  warning?: string;
}

const HEX = '0123456789ABCDEF';

function base64ToBytes(b64: string): Uint8Array {
  const clean = b64.replace(/[^A-Za-z0-9+/=]/g, '');
  const bin = atob(clean);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** Rozwija dane ASCII hex z kompresją Zebra (G–Y, g–z, przecinek, wykrzyknik, dwukropek). */
export function expandHex(data: string, bytesPerRow: number, totalRows: number): Uint8Array {
  const rowChars = bytesPerRow * 2;
  const rows: string[] = [];
  let cur = '';
  let count = 0;
  const pushRow = () => {
    rows.push(cur.padEnd(rowChars, '0').slice(0, rowChars));
    cur = '';
  };
  for (let i = 0; i < data.length && rows.length < totalRows; i++) {
    const ch = data[i];
    const up = ch.toUpperCase();
    if (ch >= 'G' && ch <= 'Y') {
      count += ch.charCodeAt(0) - 70; // G=1 … Y=19
      continue;
    }
    if (ch >= 'g' && ch <= 'z') {
      count += (ch.charCodeAt(0) - 102) * 20; // g=20 … z=400
      continue;
    }
    if (ch === ',') {
      cur = cur.padEnd(rowChars, '0');
      pushRow();
      count = 0;
      continue;
    }
    if (ch === '!') {
      cur = cur.padEnd(rowChars, 'F');
      pushRow();
      count = 0;
      continue;
    }
    if (ch === ':') {
      if (cur.length > 0) pushRow();
      rows.push(rows.length ? rows[rows.length - 1] : '0'.repeat(rowChars));
      count = 0;
      continue;
    }
    if (HEX.includes(up)) {
      const n = count > 0 ? count : 1;
      count = 0;
      for (let k = 0; k < n; k++) {
        cur += up;
        if (cur.length === rowChars) pushRow();
      }
    }
  }
  if (cur.length > 0 && rows.length < totalRows) pushRow();
  const out = new Uint8Array(totalRows * bytesPerRow);
  for (let r = 0; r < Math.min(rows.length, totalRows); r++) {
    const s = rows[r];
    for (let b = 0; b < bytesPerRow; b++) out[r * bytesPerRow + b] = parseInt(s.substr(b * 2, 2), 16) || 0;
  }
  return out;
}

/** Dane z prefiksem :Z64: lub :B64: (Base64, opcjonalnie zlib). */
function decodeB64(data: string): Uint8Array | null {
  const m = /^:(Z64|B64):([^:]*)(:[0-9a-fA-F]*)?/.exec(data.trim());
  if (!m) return null;
  const raw = base64ToBytes(m[2]);
  return m[1] === 'Z64' ? unzlibSync(raw) : raw;
}

export function decodeGraphic(
  format: string,
  totalBytes: number,
  bytesPerRow: number,
  data: string,
): GraphicDecode {
  if (!(bytesPerRow > 0)) return { bitmap: null, warning: 'Grafika: brak liczby bajtów na wiersz.' };
  const fmt = (format || 'A').toUpperCase();
  let bytes: Uint8Array;
  let rows = totalBytes > 0 ? Math.ceil(totalBytes / bytesPerRow) : 0;
  try {
    const trimmed = data.trim();
    if (trimmed.startsWith(':Z64:') || trimmed.startsWith(':B64:')) {
      bytes = decodeB64(trimmed) ?? new Uint8Array();
      if (!rows) rows = Math.ceil(bytes.length / bytesPerRow);
    } else if (fmt === 'A') {
      if (!rows) {
        const plain = trimmed.replace(/[^0-9A-Fa-f]/g, '');
        rows = Math.ceil(plain.length / 2 / bytesPerRow);
      }
      bytes = expandHex(trimmed, bytesPerRow, rows);
    } else if (fmt === 'B') {
      bytes = new Uint8Array(data.length);
      for (let i = 0; i < data.length; i++) bytes[i] = data.charCodeAt(i) & 0xff;
      if (!rows) rows = Math.ceil(bytes.length / bytesPerRow);
    } else {
      return { bitmap: null, warning: 'Grafika ^GF w formacie C (skompresowana binarnie) nie jest obsługiwana.' };
    }
  } catch {
    return { bitmap: null, warning: 'Nie udało się zdekodować danych grafiki.' };
  }
  const full = new Uint8Array(rows * bytesPerRow);
  full.set(bytes.subarray(0, full.length));
  return { bitmap: { width: bytesPerRow * 8, height: rows, bytesPerRow, data: full } };
}
