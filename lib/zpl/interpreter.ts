/**
 * Interpreter ZPL: zamienia polecenia na listę pól każdej etykiety.
 * Nie rysuje – rysowaniem zajmuje się render.ts.
 */
import type { Command, Diagnostic, Orientation, Severity } from './types';
import { lex, lineAt, lineStarts } from './lexer';
import { commandInfo } from './commands';
import { decodeHex, toBytes, hasNonAscii } from './encoding';
import { type Bitmap, decodeGraphic } from './graphics';

export interface FontSpec {
  /** "0", "A"–"H", "P"–"V" albo "@" (czcionka po nazwie). */
  name: string;
  /** Wysokość w punktach (0 = domyślna). */
  h: number;
  /** Szerokość w punktach (0 = proporcjonalna). */
  w: number;
}

export interface FieldBlock {
  width: number;
  maxLines: number;
  spacing: number;
  justify: 'L' | 'C' | 'R' | 'J';
  indent: number;
  /** ^TB: wysokość bloku (wiersze poza nią są obcinane). */
  height?: number;
}

export interface BarcodeSpec {
  /** Kod polecenia, np. "BC", "BQ". */
  type: string;
  /** Parametry polecenia kodu (bez orientacji). */
  params: string[];
  module: number;
  ratio: number;
  /** Domyślna wysokość z ^BY. */
  height: number;
}

export type GraphicSpec =
  | { type: 'GB'; w: number; h: number; t: number; color: 'B' | 'W'; r: number }
  | { type: 'GC'; d: number; t: number; color: 'B' | 'W' }
  | { type: 'GD'; w: number; h: number; t: number; color: 'B' | 'W'; dir: 'R' | 'L' }
  | { type: 'GE'; w: number; h: number; t: number; color: 'B' | 'W' }
  | { type: 'GF'; bitmap: Bitmap; mx: number; my: number }
  | { type: 'missing'; label: string };

export interface Field {
  /** Zakres w źródle (od pierwszego polecenia pola do ^FS) – do ostrzeżeń. */
  from: number;
  to: number;
  pos: 'FO' | 'FT';
  /** ^FT bez współrzędnych: pole tuż za poprzednim tekstem. */
  follow: boolean;
  x: number;
  y: number;
  justify: number;
  orientation: Orientation;
  font: FontSpec;
  block?: FieldBlock;
  reverse: boolean;
  direction: 'H' | 'V' | 'R';
  gap: number;
  ci: number;
  /** Dane pola (bajty po ^FH). */
  data: Uint8Array | null;
  sn?: { start: string; step: number; pad: boolean };
  fn?: number;
  barcode?: BarcodeSpec;
  graphic?: GraphicSpec;
  /** Nieobsługiwany kod kreskowy – rysujemy zastępczą ramkę. */
  unsupported?: string;
}

export interface FormatResult {
  index: number;
  from: number;
  to: number;
  fields: Field[];
  quantity: number;
  replicates: number;
  printable: boolean;
  printWidth?: number;
  labelLength?: number;
  invert: boolean;
  mirror: boolean;
  reverseAll: boolean;
  shift: number;
}

export interface Interpretation {
  formats: FormatResult[];
  printable: FormatResult[];
  diagnostics: Diagnostic[];
  labelCount: number;
  /** Etykiet przyciętych do limitu. */
  truncated: boolean;
}

export interface InterpretOptions {
  dpmm: number;
  /** Maksymalna liczba etykiet (ochrona przed ^PQ99999999). */
  maxLabels?: number;
}

const BITMAP_FONTS = 'ABCDEFGH';

/** Stan drukarki trwający między etykietami (jak w prawdziwej drukarce). */
interface PrinterState {
  lhX: number;
  lhY: number;
  ci: number;
  pw?: number;
  ll?: number;
  po: 'N' | 'I';
  pm: boolean;
  lr: boolean;
  ls: number;
  fwOrientation: Orientation;
  fwJustify: number;
  cf: FontSpec;
  byModule: number;
  byRatio: number;
  byHeight: number;
  unitScale: number;
}

interface FieldState {
  from: number;
  to: number;
  pos?: 'FO' | 'FT';
  follow: boolean;
  x: number;
  y: number;
  justify?: number;
  font?: FontSpec;
  fontOrientation?: Orientation;
  block?: FieldBlock;
  tbOrientation?: Orientation;
  reverse: boolean;
  hex?: string;
  rawData?: string;
  sn?: { start: string; step: number; pad: boolean };
  fn?: number;
  barcode?: BarcodeSpec;
  barcodeOrientation?: Orientation;
  graphic?: GraphicSpec;
  unsupported?: string;
  direction: 'H' | 'V' | 'R';
  gap: number;
  hasContent: boolean;
  fromTemplate: boolean;
}

const num = (s: string | undefined, def: number): number => {
  if (s === undefined) return def;
  const t = s.trim();
  if (t === '') return def;
  const v = Number(t);
  return Number.isFinite(v) ? v : def;
};

const orient = (s: string | undefined, def: Orientation): Orientation => {
  const c = (s ?? '').trim().toUpperCase()[0];
  return c === 'N' || c === 'R' || c === 'I' || c === 'B' ? c : def;
};

const yn = (s: string | undefined, def: boolean): boolean => {
  const c = (s ?? '').trim().toUpperCase()[0];
  if (c === 'Y') return true;
  if (c === 'N') return false;
  return def;
};

/** Normalizacja nazwy obiektu w pamięci: "E:SZABLON.ZPL" → "SZABLON.ZPL". */
function objectName(raw: string, defExt: string): string {
  let s = raw.trim().toUpperCase();
  const colon = s.indexOf(':');
  if (colon >= 0 && colon <= 1) s = s.slice(colon + 1);
  if (!s.includes('.')) s += defExt;
  return s;
}

export function interpret(src: string, opts: InterpretOptions): Interpretation {
  const { commands, diagnostics: lexDiag, delimiters } = lex(src);
  const starts = lineStarts(src);
  const diagnostics: Diagnostic[] = [...lexDiag];
  const maxLabels = opts.maxLabels ?? 500;

  const diag = (from: number, to: number, severity: Severity, rule: string, message: string) => {
    diagnostics.push({ from, to: Math.max(to, from + 1), line: lineAt(starts, from), severity, rule, message });
  };

  const st: PrinterState = {
    lhX: 0,
    lhY: 0,
    ci: 0,
    po: 'N',
    pm: false,
    lr: false,
    ls: 0,
    fwOrientation: 'N',
    fwJustify: 0,
    cf: { name: 'A', h: 9, w: 5 },
    byModule: 2,
    byRatio: 3,
    byHeight: 10,
    unitScale: 1,
  };
  const templates = new Map<string, Command[]>();
  const graphics = new Map<string, Bitmap>();
  const formats: FormatResult[] = [];
  const warnedUnknown = new Set<string>();

  let format = null as FormatResult | null;
  let field = null as FieldState | null;
  let templateCapture: Command[] | null = null;
  let vars = new Map<number, Uint8Array>();
  let usedCi28 = false;
  let nonAsciiAt = -1;

  const u = (v: number) => Math.round(v * st.unitScale);

  const newField = (c: Command): FieldState => ({
    from: c.from,
    to: c.to,
    follow: false,
    x: 0,
    y: 0,
    reverse: false,
    direction: 'H',
    gap: 0,
    hasContent: false,
    fromTemplate: !!c.fromTemplate,
  });

  const fieldOf = (c: Command): FieldState => {
    if (!field) field = newField(c);
    field.to = Math.max(field.to, c.to);
    return field;
  };

  const finishField = (closedBy: Command | null) => {
    const f = field;
    field = null;
    if (!f || !format) return;
    const hasData = f.rawData !== undefined || f.sn !== undefined;
    const meaningful = hasData || f.graphic !== undefined || f.barcode !== undefined || f.unsupported !== undefined;
    if (!closedBy && meaningful) {
      diag(f.from, f.to, 'warning', 'brak-fs', 'Pole nie jest zamknięte, brakuje ^FS.');
    }
    let data: Uint8Array | null = null;
    if (f.rawData !== undefined) {
      const bytes = toBytes(f.rawData);
      data = f.hex !== undefined ? decodeHex(bytes, f.hex || '_') : bytes;
    }
    // ^FN bez pozycji = przypisanie danych do pola szablonu.
    if (f.fn !== undefined && f.pos === undefined && !f.graphic && !f.barcode) {
      if (data) vars.set(f.fn, data);
      return;
    }
    if (!meaningful && f.fn === undefined) return;
    const orientation = f.barcode
      ? (f.barcodeOrientation ?? st.fwOrientation)
      : (f.fontOrientation ?? f.tbOrientation ?? st.fwOrientation);
    const font = f.font ?? { ...st.cf };
    format.fields.push({
      from: f.from,
      to: f.to,
      pos: f.pos ?? 'FO',
      follow: f.follow,
      x: f.x + st.lhX - st.ls,
      y: f.y + st.lhY,
      justify: f.justify ?? st.fwJustify,
      orientation,
      font,
      block: f.block,
      reverse: f.reverse !== st.lr,
      direction: f.direction,
      gap: f.gap,
      ci: st.ci,
      data,
      sn: f.sn,
      fn: f.fn,
      barcode: f.barcode,
      graphic: f.graphic,
      unsupported: f.unsupported,
    });
  };

  const closeFormat = (end: Command | null) => {
    if (!format) return;
    if (field) finishField(null);
    format.to = end ? end.to : src.length;
    // Pola szablonu: dane z przypisań ^FN.
    for (const fl of format.fields) {
      if (fl.fn !== undefined && vars.has(fl.fn)) fl.data = vars.get(fl.fn)!;
    }
    format.printWidth = st.pw;
    format.labelLength = st.ll;
    format.invert = st.po === 'I';
    format.mirror = st.pm;
    format.shift = st.ls;
    if (!end) {
      diag(format.from, format.from + 3, 'error', 'brak-xz', 'Etykieta nie jest zamknięta, brakuje ^XZ.');
    }
    formats.push(format);
    format = null;
    templateCapture = null;
  };

  // Kolejka poleceń: ^XF wstawia polecenia szablonu w miejscu wywołania.
  const queue: Array<{ c: Command; delim: string }> = commands.map((c, k) => ({ c, delim: delimiters[k] }));

  for (let qi = 0; qi < queue.length; qi++) {
    const { c, delim } = queue[qi];
    const P = c.params.split(delim);
    const code = c.code;

    // Komentarz ^FX kończy się na pierwszym ^ – np. „^FX opis (^FB)” uruchamia ^FB.
    if (qi > 0 && queue[qi - 1].c.code === 'FX' && /^\s*[)\]]/.test(c.params)) {
      diag(
        c.from,
        c.to,
        'warning',
        'komentarz',
        `Komentarz ^FX kończy się na znaku ${c.prefix}, więc „${c.prefix}${code}” drukarka wykona jako polecenie. Usuń ${c.prefix} z komentarza.`,
      );
    }

    // --- polecenia sterujące (~) ---
    if (c.prefix === '~') {
      if (code === 'DG') {
        const [name, total, bpr] = c.params.split(delim);
        const data = c.params.split(delim).slice(3).join(delim);
        const res = decodeGraphic('A', num(total, 0), num(bpr, 0), data);
        if (res.bitmap) graphics.set(objectName(name ?? '', '.GRF'), res.bitmap);
        if (res.warning) diag(c.from, c.to, 'warning', 'grafika', res.warning);
        continue;
      }
      const info = commandInfo('~', code);
      if (!info) {
        diag(c.from, c.to, 'warning', 'nieznane', `Drukarka nie zna polecenia ~${code} i je pominie.`);
      } else if (info.obsluga === 'nie') {
        diag(c.from, c.to, 'info', 'nieobslugiwane', `Podgląd nie odtwarza ~${code} (${info.opis}).`);
      }
      continue;
    }

    if (code === 'XA') {
      if (format) {
        diag(format.from, format.from + 3, 'error', 'brak-xz', 'Przed kolejnym ^XA brakuje ^XZ, więc poprzednia etykieta nie jest zamknięta.');
        closeFormat(null);
        diagnostics.pop(); // komunikat już dodany wyżej
      }
      format = {
        index: formats.length,
        from: c.from,
        to: c.to,
        fields: [],
        quantity: 1,
        replicates: 0,
        printable: true,
        invert: false,
        mirror: false,
        reverseAll: false,
        shift: 0,
      };
      vars = new Map();
      continue;
    }

    if (!format) {
      if (['CC', 'CT', 'CD'].includes(code)) continue;
      const known = commandInfo('^', code);
      diag(
        c.from,
        c.to,
        'warning',
        'poza-etykieta',
        known
          ? `^${code} stoi poza ^XA…^XZ, drukarka je pominie.`
          : `Nieznane polecenie ^${code} poza ^XA…^XZ.`,
      );
      continue;
    }

    if (templateCapture && code !== 'XZ') {
      templateCapture.push({ ...c });
    }

    if (code === 'XZ') {
      closeFormat(c);
      continue;
    }

    if (nonAsciiAt < 0 && (code === 'FD' || code === 'FV') && hasNonAscii(c.params) && st.ci !== 28) {
      nonAsciiAt = c.from;
      diag(
        c.paramsFrom,
        c.to,
        'warning',
        'polskie-znaki',
        'Znaki takie jak ą, ę, ł bez ^CI28 wyjdą na wydruku jako krzaki. Dodaj ^CI28 zaraz po ^XA.',
      );
    }

    switch (code) {
      // ---------- pozycja i pole ----------
      case 'FO':
      case 'FT': {
        if (field && field.pos !== undefined && (field.hasContent || field.rawData !== undefined)) finishField(null);
        const f = fieldOf(c);
        f.pos = code;
        const xs = P[0]?.trim() ?? '';
        const ys = P[1]?.trim() ?? '';
        f.follow = code === 'FT' && xs === '' && ys === '';
        f.x = u(num(P[0], 0));
        f.y = u(num(P[1], 0));
        if (P[2] !== undefined && P[2].trim() !== '') f.justify = num(P[2], 0);
        break;
      }
      case 'FS':
        if (field) finishField(c);
        break;
      case 'FD':
      case 'FV': {
        const f = fieldOf(c);
        f.rawData = (f.rawData ?? '') + c.params;
        f.hasContent = true;
        break;
      }
      case 'FH':
        fieldOf(c).hex = c.params.trim()[0] ?? '_';
        break;
      case 'FR':
        fieldOf(c).reverse = true;
        break;
      case 'FX':
        break;
      case 'FN': {
        const f = fieldOf(c);
        f.fn = num(c.params.replace(/".*$/, ''), 0);
        break;
      }
      case 'SN': {
        const f = fieldOf(c);
        f.sn = { start: (P[0] ?? '1').trim() || '1', step: num(P[1], 1), pad: yn(P[2], false) };
        f.hasContent = true;
        break;
      }
      case 'FB': {
        const f = fieldOf(c);
        const j = (P[3] ?? 'L').trim().toUpperCase()[0];
        f.block = {
          width: u(num(P[0], 0)),
          maxLines: Math.max(1, num(P[1], 1)),
          spacing: u(num(P[2], 0)),
          justify: j === 'C' || j === 'R' || j === 'J' ? j : 'L',
          indent: u(num(P[4], 0)),
        };
        break;
      }
      case 'TB': {
        const f = fieldOf(c);
        f.tbOrientation = orient(P[0], st.fwOrientation);
        f.block = { width: u(num(P[1], 0)), maxLines: 9999, spacing: 0, justify: 'L', indent: 0, height: u(num(P[2], 0)) };
        break;
      }
      case 'FP': {
        const f = fieldOf(c);
        const d = (P[0] ?? 'H').trim().toUpperCase()[0];
        f.direction = d === 'V' || d === 'R' ? d : 'H';
        f.gap = num(P[1], 0);
        break;
      }
      case 'FW':
        st.fwOrientation = orient(P[0], st.fwOrientation);
        if (P[1] !== undefined && P[1].trim() !== '') st.fwJustify = num(P[1], 0);
        break;

      // ---------- czcionki ----------
      case 'A': {
        const f = fieldOf(c);
        const p = c.params;
        const name = (p[0] ?? 'A').toUpperCase();
        const rest = p.slice(1).split(delim);
        f.fontOrientation = rest[0]?.trim() ? orient(rest[0], st.fwOrientation) : undefined;
        const h = u(num(rest[1], 0));
        const w = u(num(rest[2], 0));
        f.font = h || w ? resolveFont(name, h, w) : resolveFont(name, st.cf.h, st.cf.w);
        break;
      }
      case 'A@': {
        const f = fieldOf(c);
        f.fontOrientation = P[0]?.trim() ? orient(P[0], st.fwOrientation) : undefined;
        const h = u(num(P[1], 0));
        const w = u(num(P[2], 0));
        f.font = h || w ? resolveFont('0', h, w) : resolveFont('0', st.cf.h, st.cf.w);
        break;
      }
      case 'CF': {
        const name = (P[0] ?? '').trim().toUpperCase()[0] || st.cf.name;
        const h = u(num(P[1], 0));
        const w = u(num(P[2], 0));
        if (!h && !w) {
          const base = BITMAP_BASE[name];
          st.cf = base && name !== st.cf.name ? { name, ...base } : { name, h: st.cf.h, w: st.cf.w };
        } else {
          st.cf = { name, h: h || st.cf.h, w: w || (h ? 0 : st.cf.w) };
        }
        break;
      }
      case 'CW':
        break;

      // ---------- ustawienia etykiety ----------
      case 'LH':
        st.lhX = u(num(P[0], 0));
        st.lhY = u(num(P[1], 0));
        break;
      case 'LL':
        st.ll = u(num(P[0], 0)) || undefined;
        break;
      case 'PW':
        st.pw = u(num(P[0], 0)) || undefined;
        break;
      case 'PO':
        st.po = (P[0] ?? 'N').trim().toUpperCase()[0] === 'I' ? 'I' : 'N';
        break;
      case 'PM':
        st.pm = yn(P[0], false);
        break;
      case 'LR':
        st.lr = yn(P[0], false);
        break;
      case 'LS':
        st.ls = num(P[0], 0);
        break;
      case 'CI': {
        const v = num(P[0], 0);
        st.ci = v;
        if (v === 28) usedCi28 = true;
        if ([14, 15, 16, 17, 24, 26].includes(v)) {
          diag(c.from, c.to, 'info', 'ci', `Podgląd nie obsługuje kodowania ^CI${v}, znaki pokazuje jak w Code Page 850.`);
        }
        break;
      }
      case 'MU': {
        const unit = (P[0] ?? 'D').trim().toUpperCase()[0];
        const base = num(P[1], 0);
        const target = num(P[2], 0);
        const conv = base > 0 && target > 0 ? target / base : 1;
        st.unitScale = (unit === 'I' ? opts.dpmm * 25.4 : unit === 'M' ? opts.dpmm : 1) * conv;
        break;
      }
      case 'CC':
      case 'CT':
      case 'CD':
        break;
      case 'PQ': {
        format.quantity = Math.max(1, Math.floor(num(P[0], 1)));
        format.replicates = Math.max(0, Math.floor(num(P[2], 0)));
        break;
      }
      case 'BY': {
        if (P[0]?.trim()) st.byModule = Math.min(10, Math.max(1, Math.round(num(P[0], 2))));
        if (P[1]?.trim()) st.byRatio = Math.min(3, Math.max(2, num(P[1], 3)));
        if (P[2]?.trim()) st.byHeight = Math.max(1, u(num(P[2], 10)));
        break;
      }

      // ---------- szablony ----------
      case 'DF': {
        templateCapture = [];
        templates.set(objectName(c.params, '.ZPL'), templateCapture);
        format.printable = false;
        break;
      }
      case 'XF': {
        const name = objectName(c.params, '.ZPL');
        const tpl = templates.get(name);
        if (!tpl) {
          diag(c.from, c.to, 'error', 'brak-szablonu', `Nie ma szablonu ${name}: brakuje wcześniejszego ^DF.`);
        } else {
          const ins = tpl.map((t) => ({ c: { ...t, fromTemplate: true }, delim }));
          queue.splice(qi + 1, 0, ...ins);
        }
        break;
      }

      // ---------- grafika ----------
      case 'GB': {
        const f = fieldOf(c);
        const t = Math.max(1, u(num(P[2], 1)));
        f.graphic = {
          type: 'GB',
          w: Math.max(t, u(num(P[0], 1))),
          h: Math.max(t, u(num(P[1], 1))),
          t,
          color: colorOf(P[3]),
          r: Math.min(8, Math.max(0, num(P[4], 0))),
        };
        f.hasContent = true;
        break;
      }
      case 'GC': {
        const f = fieldOf(c);
        const d = Math.max(3, u(num(P[0], 3)));
        f.graphic = { type: 'GC', d, t: Math.min(d, Math.max(1, u(num(P[1], 1)))), color: colorOf(P[2]) };
        f.hasContent = true;
        break;
      }
      case 'GD': {
        const f = fieldOf(c);
        const t = Math.max(1, u(num(P[2], 1)));
        const dir = (P[4] ?? 'R').trim().toUpperCase()[0];
        f.graphic = {
          type: 'GD',
          w: Math.max(t, u(num(P[0], t))),
          h: Math.max(t, u(num(P[1], t))),
          t,
          color: colorOf(P[3]),
          dir: dir === 'L' || dir === '\\' ? 'L' : 'R',
        };
        f.hasContent = true;
        break;
      }
      case 'GE': {
        const f = fieldOf(c);
        const t = Math.max(1, u(num(P[2], 1)));
        f.graphic = {
          type: 'GE',
          w: Math.max(t, u(num(P[0], t))),
          h: Math.max(t, u(num(P[1], t))),
          t,
          color: colorOf(P[3]),
        };
        f.hasContent = true;
        break;
      }
      case 'GF': {
        const f = fieldOf(c);
        const data = P.slice(4).join(delim);
        const res = decodeGraphic((P[0] ?? 'A').trim(), num(P[2], num(P[1], 0)), num(P[3], 0), data);
        if (res.warning) diag(c.from, c.to, 'warning', 'grafika', res.warning);
        if (res.bitmap) f.graphic = { type: 'GF', bitmap: res.bitmap, mx: 1, my: 1 };
        f.hasContent = true;
        break;
      }
      case 'XG':
      case 'IM': {
        const f = fieldOf(c);
        const name = objectName(P[0] ?? '', '.GRF');
        const bmp = graphics.get(name);
        const mx = code === 'XG' ? Math.max(1, num(P[1], 1)) : 1;
        const my = code === 'XG' ? Math.max(1, num(P[2], 1)) : 1;
        if (bmp) f.graphic = { type: 'GF', bitmap: bmp, mx, my };
        else {
          f.graphic = { type: 'missing', label: name };
          diag(c.from, c.to, 'warning', 'brak-grafiki', `W kodzie nie ma wcześniejszego ~DG z grafiką ${name}.`);
        }
        f.hasContent = true;
        break;
      }

      default: {
        // ---------- kody kreskowe ----------
        if (code[0] === 'B' && code.length === 2 && code !== 'BY') {
          const info = commandInfo('^', code);
          const f = fieldOf(c);
          f.barcodeOrientation = P[0]?.trim() ? orient(P[0], st.fwOrientation) : undefined;
          if (info?.obsluga === 'tak') {
            f.barcode = {
              type: code,
              params: P.slice(1).map((s) => s.trim()),
              module: st.byModule,
              ratio: st.byRatio,
              height: st.byHeight,
            };
          } else {
            f.unsupported = '^' + code;
            diag(
              c.from,
              c.to,
              info ? 'info' : 'warning',
              info ? 'nieobslugiwane' : 'nieznane',
              info
                ? `Podgląd nie rysuje jeszcze ^${code} (${info.opis}), w tym miejscu jest pusta ramka.`
                : `Drukarka nie zna kodu kreskowego ^${code}.`,
            );
          }
          f.hasContent = true;
          break;
        }
        const info = commandInfo('^', code);
        if (!info) {
          warnedUnknown.add(code);
          diag(c.from, c.to, 'warning', 'nieznane', `Drukarka nie zna polecenia ^${code} i je pominie.`);
        } else if (info.obsluga === 'nie') {
          diag(c.from, c.to, 'info', 'nieobslugiwane', `Podgląd nie odtwarza ^${code} (${info.opis}).`);
        }
      }
    }
  }
  if (format) closeFormat(null);

  // Ostrzeżenie: ^FD poza polem itp. nie jest potrzebne – drukarka i tak je przyjmie.
  if (formats.length === 0 && src.trim().length > 0 && !diagnostics.some((d) => d.rule === 'poza-etykieta')) {
    diag(0, Math.min(src.length, 3), 'error', 'brak-xa', 'Brakuje ^XA. Kod etykiety zaczyna się od ^XA i kończy na ^XZ.');
  }
  void usedCi28;

  const printable = formats.filter((f) => f.printable);
  let labelCount = 0;
  let truncated = false;
  for (const f of printable) {
    labelCount += f.quantity;
    if (labelCount > maxLabels) {
      truncated = true;
      labelCount = maxLabels;
      break;
    }
  }
  return { formats, printable, diagnostics, labelCount, truncated };
}

const BITMAP_BASE: Record<string, { h: number; w: number }> = {
  A: { h: 9, w: 5 },
  B: { h: 11, w: 7 },
  C: { h: 18, w: 10 },
  D: { h: 18, w: 10 },
  E: { h: 28, w: 15 },
  F: { h: 26, w: 13 },
  G: { h: 60, w: 40 },
  H: { h: 21, w: 13 },
};

/** Czcionki P–V to stałe rozmiary czcionki 0. */
const FIXED_ZERO: Record<string, { h: number; w: number }> = {
  P: { h: 20, w: 18 },
  Q: { h: 28, w: 24 },
  R: { h: 35, w: 31 },
  S: { h: 40, w: 35 },
  T: { h: 48, w: 42 },
  U: { h: 59, w: 53 },
  V: { h: 80, w: 71 },
};

function resolveFont(name: string, h: number, w: number): FontSpec {
  if (BITMAP_FONTS.includes(name)) return { name, h, w };
  if (FIXED_ZERO[name] && !h && !w) return { name: '0', h: FIXED_ZERO[name].h, w: FIXED_ZERO[name].w };
  // 0, cyfry 1–9, litery I–Z i czcionki pobrane – jako skalowalna czcionka 0.
  return { name: '0', h, w };
}

function colorOf(s: string | undefined): 'B' | 'W' {
  return (s ?? 'B').trim().toUpperCase()[0] === 'W' ? 'W' : 'B';
}

/** Etykieta do narysowania: format + numer kopii (dla ^PQ/^SN). */
export interface LabelRef {
  format: FormatResult;
  copy: number;
}

export function labelAt(interp: Interpretation, index: number): LabelRef | null {
  let k = index;
  for (const f of interp.printable) {
    if (k < f.quantity) return { format: f, copy: k };
    k -= f.quantity;
  }
  return null;
}

/** Wartość ^SN dla danej kopii etykiety. */
export function serialValue(sn: { start: string; step: number; pad: boolean }, step: number): string {
  const m = /(\d+)(?!.*\d)/.exec(sn.start);
  if (!m) return sn.start;
  const digits = m[1];
  const width = digits.length;
  let v = Number(digits) + sn.step * step;
  const mod = 10 ** Math.max(width, 1);
  if (v < 0) v = ((v % mod) + mod) % mod;
  let s = String(v);
  if (s.length < width) s = sn.pad ? s.padStart(width, '0') : s.padStart(width, ' ');
  return sn.start.slice(0, m.index) + s + sn.start.slice(m.index + digits.length);
}
