/**
 * Renderer etykiety ZPL na canvas 2D. Działa w przeglądarce i w Node (@napi-rs/canvas – testy).
 * Wszystkie współrzędne są w punktach drukarki (dots); 1 piksel canvas = 1 punkt.
 */
import type { Diagnostic, LabelSize, Orientation } from './types';
import type { Field, FormatResult, GraphicSpec, LabelRef } from './interpreter';
import { serialValue } from './interpreter';
import { bytesToBinary, decodeText } from './encoding';
import { encodeCode128 } from './barcodes/code128';
import { encodeCode39, encodeEan13, encodeEan8, encodeI2of5 } from './barcodes/simple';
import type { LinearResult } from './barcodes/linear';
import {
  type Matrix,
  aztecMatrix,
  barcodeLibraryReady,
  code93Modules,
  dataMatrix,
  pdf417Matrix,
  qrMatrix,
} from './barcodes/matrix';

type Ctx = CanvasRenderingContext2D;

/** Zamiennik czcionki ^A0 (CG Triumvirate Bold Condensed): Roboto Condensed Bold, licencja OFL. */
export const FONT0_FAMILY = 'Roboto Condensed';
/** Czcionka linii interpretacji i przybliżenie czcionek bitmapowych A–H: DejaVu Sans Mono. */
export const MONO_FAMILY = 'DejaVu Sans Mono ZPL';

// Kalibracja względem wzorców Labelary (patrz README, sekcja „Różnice”).
const F0_CAP = 0.775; // wysokość wersalików / wysokość czcionki ZPL
const F0_CAP_RATIO = 0.711; // wysokość wersalików Roboto Condensed / em
const F0_BASELINE = 0.765; // linia bazowa od góry pola ^FO, ułamek wysokości
/** Zwężenie poziome Roboto Condensed, by szerokości odpowiadały CG Triumvirate (dopasowane do wzorców). */
const F0_SX: Record<'U' | 'L' | 'D' | 'O', number> = { U: 0.91, L: 0.94, D: 0.87, O: 0.94 };
const F0_DASH_ADV = 0.92; // szerokość znaku „-” (z odstępami) / wysokość czcionki
const F0_DASH_W = 0.567; // długość kreski „-”
const F0_DASH_H = 0.133; // grubość kreski
const F0_DASH_TOP = 0.367; // góra kreski nad linią bazową
const MONO_CAP_RATIO = 0.729;
const MONO_ADVANCE = 0.602;

/** Matryce czcionek bitmapowych (8 dpmm): wysokość, szerokość, odstęp, linia bazowa. */
const BITMAP: Record<string, { h: number; w: number; gap: number; base: number; upper?: boolean }> = {
  A: { h: 9, w: 5, gap: 1, base: 7 },
  B: { h: 11, w: 7, gap: 2, base: 11, upper: true },
  C: { h: 18, w: 10, gap: 2, base: 14 },
  D: { h: 18, w: 10, gap: 2, base: 14 },
  E: { h: 28, w: 15, gap: 5, base: 23 },
  F: { h: 26, w: 13, gap: 3, base: 21 },
  G: { h: 60, w: 40, gap: 8, base: 48 },
  H: { h: 21, w: 13, gap: 6, base: 21, upper: true },
};

export interface RenderWarning {
  from: number;
  to: number;
  message: string;
}

export interface RenderResult {
  warnings: RenderWarning[];
}

/** Macierz przekształcenia 2D [a, b, c, d, e, f]. */
type M = [number, number, number, number, number, number];
const mul = (p: M, q: M): M => [
  p[0] * q[0] + p[2] * q[1],
  p[1] * q[0] + p[3] * q[1],
  p[0] * q[2] + p[2] * q[3],
  p[1] * q[2] + p[3] * q[3],
  p[0] * q[4] + p[2] * q[5] + p[4],
  p[1] * q[4] + p[3] * q[5] + p[5],
];
const apply = (m: M, x: number, y: number): [number, number] => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
const ROT: Record<Orientation, [number, number, number, number]> = {
  N: [1, 0, 0, 1],
  R: [0, 1, -1, 0],
  I: [-1, 0, 0, -1],
  B: [0, -1, 1, 0],
};

/** Element pola w lokalnym układzie (przed obrotem): rozmiar, kotwica ^FT i rysowanie. */
interface Element {
  w: number;
  h: number;
  /** Punkt dopasowany do współrzędnych ^FT (np. linia bazowa tekstu, dół kodu). */
  ax: number;
  ay: number;
  /** Dodatkowe przesunięcie przy ^FO (np. QR: +10 punktów w dół). */
  foDy?: number;
  /** Czy pole podlega obrotowi (grafiki ^GB/^GF nie). */
  rotates: boolean;
  draw: (ctx: Ctx) => void;
  /** Koniec tekstu (dla ^FT bez współrzędnych). */
  endX?: number;
}

export interface RenderOptions {
  /** Obrót całego obrazu do wyświetlenia (0/90/180/270) – nie zmienia ZPL. */
  dpmm: number;
}

/** Wysokość/szerokość etykiety w punktach jak w Labelary: cale × floor(dpmm·25,4). */
export function inchesToDots(inches: number, dpmm: number): number {
  return Math.floor(inches * Math.floor(dpmm * 25.4) + 1e-9);
}
export function mmToDots(mm: number, dpmm: number): number {
  return Math.floor(mm * dpmm + 1e-9);
}

export function renderLabel(ctx: Ctx, ref: LabelRef, size: LabelSize): RenderResult {
  const warnings: RenderWarning[] = [];
  const W = size.width;
  const H = size.height;
  const fmt = ref.format;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, W, H);

  let base: M = [1, 0, 0, 1, 0, 0];
  if (fmt.invert) base = mul(base, [-1, 0, 0, -1, W, H]);
  if (fmt.mirror) base = mul(base, [-1, 0, 0, 1, W, 0]);
  ctx.setTransform(...base);
  if (fmt.printWidth && fmt.printWidth < W) {
    ctx.beginPath();
    ctx.rect(0, 0, fmt.printWidth, H);
    ctx.clip();
  }

  const copy = ref.copy;
  const perSerial = Math.max(1, fmt.replicates);
  const serialStep = Math.floor(copy / perSerial);
  let cursorX = 0;
  let cursorY = 0;

  for (const f of fmt.fields) {
    let el: Element | null = null;
    try {
      el = buildElement(ctx, f, serialStep, size.dpmm, warnings);
    } catch (e) {
      warnings.push({ from: f.from, to: f.to, message: 'Nie udało się narysować pola: ' + (e as Error).message });
    }
    if (!el) continue;
    const o: Orientation = el.rotates ? f.orientation : 'N';
    const [a, b, c, d] = ROT[o];
    let x = f.x;
    let y = f.y;
    let m: M;
    if (f.pos === 'FT') {
      if (f.follow) {
        x = cursorX;
        y = cursorY;
      }
      const jx = f.justify === 1 ? el.w : el.ax;
      m = mul([a, b, c, d, x, y], [1, 0, 0, 1, -jx, -el.ay]);
    } else {
      const dy = el.foDy ?? 0;
      // lewy górny róg obróconego prostokąta w (x, y)
      const tx = o === 'R' ? x + el.h : o === 'I' ? x + el.w : x;
      const ty = o === 'I' ? y + el.h : o === 'B' ? y + el.w : y;
      m = [a, b, c, d, tx, ty + dy];
      if (f.justify === 1) m = mul(m, [1, 0, 0, 1, -el.w, 0]);
    }
    // Granice pola na etykiecie.
    const corners = [apply(m, 0, 0), apply(m, el.w, 0), apply(m, 0, el.h), apply(m, el.w, el.h)];
    const minX = Math.min(...corners.map((p) => p[0]));
    const maxX = Math.max(...corners.map((p) => p[0]));
    const minY = Math.min(...corners.map((p) => p[1]));
    const maxY = Math.max(...corners.map((p) => p[1]));
    const limitW = fmt.printWidth && fmt.printWidth < W ? fmt.printWidth : W;
    if (el.w > 0 && el.h > 0) {
      if (maxX <= 0 || minX >= limitW || maxY <= 0 || minY >= H) {
        warnings.push({ from: f.from, to: f.to, message: 'Pole leży w całości poza etykietą, nie wydrukuje się.' });
      } else if (minX < -0.5 || maxX > limitW + 0.5 || minY < -0.5 || maxY > H + 0.5) {
        const side =
          maxX > limitW + 0.5 ? 'prawą' : minX < -0.5 ? 'lewą' : maxY > H + 0.5 ? 'dolną' : 'górną';
        warnings.push({ from: f.from, to: f.to, message: `Pole wychodzi poza ${side} krawędź etykiety.` });
      }
    }
    ctx.save();
    ctx.setTransform(...mul(base, m));
    if (f.reverse) {
      ctx.globalCompositeOperation = 'difference';
      ctx.fillStyle = '#fff';
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#000';
    }
    el.draw(ctx);
    ctx.restore();
    if (el.endX !== undefined) {
      const [ex, ey] = apply(m, el.endX, el.ay);
      cursorX = ex;
      cursorY = ey;
    }
  }
  ctx.restore();
  return { warnings };
}

// ---------------------------------------------------------------------------
// Budowa elementów

function fieldText(f: Field, serialStep: number): string | null {
  if (f.sn) return serialValue(f.sn, serialStep);
  if (!f.data) return null;
  return decodeText(f.data, f.ci);
}

function fieldBinary(f: Field, serialStep: number): string | null {
  if (f.sn) return serialValue(f.sn, serialStep);
  if (!f.data) return null;
  return bytesToBinary(f.data);
}

function buildElement(ctx: Ctx, f: Field, serialStep: number, dpmm: number, warnings: RenderWarning[]): Element | null {
  if (f.graphic) return graphicElement(f.graphic, f);
  if (f.unsupported) return placeholderElement(f.unsupported, f);
  if (f.barcode) {
    const data = fieldBinary(f, serialStep);
    if (data === null || data === '') {
      warnings.push({ from: f.from, to: f.to, message: 'Kod kreskowy bez danych (^FD).' });
      return null;
    }
    return barcodeElement(ctx, f, data, dpmm, warnings);
  }
  const text = fieldText(f, serialStep);
  if (text === null) return null;
  return textElement(ctx, f, text, warnings);
}

// ---------- Tekst ----------

interface FontMetrics {
  lineH: number;
  baseline: number;
  measure: (s: string) => number;
  draw: (ctx: Ctx, s: string, x: number, baseline: number) => void;
  upper: boolean;
}

function fontMetrics(ctx: Ctx, name: string, h: number, w: number, gap: number): FontMetrics {
  const bm = BITMAP[name];
  if (bm) {
    const mh = h > 0 ? Math.max(1, Math.round(h / bm.h)) : 1;
    const mw = w > 0 ? Math.max(1, Math.round(w / bm.w)) : mh;
    const capH = bm.base * mh * (bm.upper ? 0.92 : 0.78);
    const em = capH / MONO_CAP_RATIO;
    const advance = (bm.w + bm.gap) * mw + gap;
    const sx = ((bm.w + bm.gap) * mw) / (MONO_ADVANCE * em);
    const font = `${em}px "${MONO_FAMILY}"`;
    return {
      lineH: bm.h * mh,
      baseline: bm.base * mh,
      upper: !!bm.upper,
      measure: (s) => [...s].length * advance,
      draw: (c, s, x, by) => {
        c.font = font;
        let k = 0;
        for (const ch of s) {
          c.save();
          c.translate(x + k * advance, by);
          c.scale(sx, 1);
          c.fillText(ch, 0, 0);
          c.restore();
          k++;
        }
      },
    };
  }
  // Skalowalna czcionka 0.
  let hh = h > 0 ? h : w > 0 ? w : 9;
  let ww = w > 0 ? w : hh;
  hh = Math.max(1, hh);
  ww = Math.max(1, ww);
  const em = (hh * F0_CAP) / F0_CAP_RATIO;
  const k = ww / hh;
  const font = `700 ${em}px "${FONT0_FAMILY}"`;
  // Łącznik „-” Zebra (i Labelary) rysuje jako szeroką kreskę z odstępami po bokach.
  const dashAdv = F0_DASH_ADV * hh * k;
  const dashW = F0_DASH_W * hh * k;
  const dashH = Math.max(1, Math.round(F0_DASH_H * hh));
  const dashTop = Math.round(F0_DASH_TOP * hh);
  const runs = (s: string) => {
    const out: Array<{ cls: F0Class; text: string }> = [];
    for (const ch of s) {
      const cls = f0Class(ch);
      const last = out[out.length - 1];
      if (last && last.cls === cls && cls !== '-') last.text += ch;
      else out.push({ cls, text: ch });
    }
    return out;
  };
  const runWidth = (r: { cls: F0Class; text: string }) => {
    if (r.cls === '-') return dashAdv + gap;
    const sx = F0_SX[r.cls] * k;
    if (gap > 0) return [...r.text].reduce((acc, ch) => acc + ctx.measureText(ch).width * sx + gap, 0);
    return ctx.measureText(r.text).width * sx;
  };
  const measure = (s: string) => {
    ctx.font = font;
    return runs(s).reduce((acc, r) => acc + runWidth(r), 0);
  };
  ctx.font = font;
  return {
    lineH: hh,
    baseline: Math.round(hh * F0_BASELINE),
    upper: false,
    measure,
    draw: (c, s, x, by) => {
      c.font = font;
      let cx = x;
      for (const r of runs(s)) {
        const wRun = runWidth(r);
        if (r.cls === '-') {
          c.fillRect(cx + (dashAdv - dashW) / 2, by - dashTop, dashW, dashH);
        } else {
          const sx = F0_SX[r.cls] * k;
          const parts = gap > 0 ? [...r.text] : [r.text];
          let px = cx;
          for (const part of parts) {
            c.save();
            c.translate(px, by);
            c.scale(sx, 1);
            c.fillText(part, 0, 0);
            c.restore();
            px += c.measureText(part).width * sx + (gap > 0 ? gap : 0);
          }
        }
        cx += wRun;
      }
    },
  };
}

type F0Class = 'U' | 'L' | 'D' | 'O' | '-';
function f0Class(ch: string): F0Class {
  if (ch === '-') return '-';
  if (/\p{Lu}/u.test(ch)) return 'U';
  if (/\p{Ll}/u.test(ch)) return 'L';
  if (/\p{Nd}/u.test(ch)) return 'D';
  return 'O';
}

/** Zawijanie wierszy ^FB: \& = nowa linia, \\ = ukośnik; za długie słowo dzielone z łącznikiem. */
function wrapLines(text: string, width: number, indent: number, measure: (s: string) => number): string[] {
  const paragraphs = text
    .replace(/\\\\/g, '\u0001')
    .split('\\&')
    .map((p) => p.replace(/\u0001/g, '\\'));
  const lines: string[] = [];
  for (const para of paragraphs) {
    const words = para.split(' ');
    let line = '';
    const avail = () => width - (lines.length > 0 ? indent : 0);
    for (let wi = 0; wi < words.length; wi++) {
      let word = words[wi];
      const candidate = line === '' ? word : line + ' ' + word;
      if (measure(candidate) <= avail() || (line === '' && word === '')) {
        line = candidate;
        continue;
      }
      if (line !== '') {
        lines.push(line);
        line = '';
      }
      // Słowo dłuższe niż wiersz – dzielimy z łącznikiem.
      while (measure(word) > avail() && word.length > 1) {
        let k = word.length - 1;
        while (k > 1 && measure(word.slice(0, k) + '-') > avail()) k--;
        lines.push(word.slice(0, k) + '-');
        word = word.slice(k);
      }
      line = word;
    }
    lines.push(line);
  }
  return lines;
}

function textElement(ctx: Ctx, f: Field, rawText: string, warnings: RenderWarning[]): Element | null {
  const fm = fontMetrics(ctx, f.font.name, f.font.h, f.font.w, f.direction === 'H' ? f.gap : 0);
  const text = fm.upper ? rawText.toUpperCase() : rawText;

  // ^FP V – znaki jeden pod drugim.
  if (f.direction === 'V' && !f.block) {
    const chars = [...text];
    const step = fm.lineH + f.gap;
    const wMax = Math.max(1, ...chars.map((ch) => fm.measure(ch)));
    return {
      w: wMax,
      h: chars.length * step,
      ax: 0,
      ay: fm.baseline,
      rotates: true,
      draw: (c) => chars.forEach((ch, k) => fm.draw(c, ch, 0, k * step + fm.baseline)),
    };
  }
  const shown = f.direction === 'R' ? [...text].reverse().join('') : text;

  if (!f.block) {
    const w = fm.measure(shown);
    return {
      w,
      h: fm.lineH,
      ax: 0,
      ay: fm.baseline,
      rotates: true,
      endX: w,
      draw: (c) => fm.draw(c, shown, 0, fm.baseline),
    };
  }

  const b = f.block;
  if (b.width <= 0 || b.width < fm.measure('W') * 0.5) {
    warnings.push({ from: f.from, to: f.to, message: 'Blok ^FB jest węższy niż jeden znak, więc drukarka nie wydrukuje tego tekstu.' });
    return null;
  }
  const lines = wrapLines(shown, b.width, b.indent, fm.measure);
  const lineStep = fm.lineH + b.spacing;
  let maxLines = b.maxLines;
  if (b.height !== undefined) maxLines = Math.max(1, Math.floor((b.height + b.spacing) / lineStep));
  if (lines.length > maxLines && b.height === undefined) {
    warnings.push({
      from: f.from,
      to: f.to,
      message: `Tekst ma ${lines.length} wierszy, a blok ^FB mieści ${maxLines}. Nadmiarowe wiersze drukarka nadrukuje na ostatnim.`,
    });
  }
  const blockH = b.height ?? maxLines * lineStep - b.spacing;
  return {
    w: b.width,
    h: Math.max(fm.lineH, blockH),
    ax: 0,
    ay: (maxLines - 1) * lineStep + fm.baseline,
    rotates: true,
    draw: (c) => {
      lines.forEach((line, k) => {
        if (b.height !== undefined && k >= maxLines) return;
        const row = Math.min(k, maxLines - 1);
        const indent = k > 0 ? b.indent : 0;
        const avail = b.width - indent;
        const lw = fm.measure(line);
        const by = row * lineStep + fm.baseline;
        const last = k === lines.length - 1;
        if (b.justify === 'J' && !last && line.includes(' ')) {
          const words = line.split(' ');
          const wordsW = words.reduce((acc, wd) => acc + fm.measure(wd), 0);
          const space = (avail - wordsW) / (words.length - 1);
          let x = indent;
          for (const wd of words) {
            fm.draw(c, wd, x, by);
            x += fm.measure(wd) + space;
          }
          return;
        }
        const x = b.justify === 'C' ? indent + (avail - lw) / 2 : b.justify === 'R' ? indent + avail - lw : indent;
        fm.draw(c, line, x, by);
      });
    },
  };
}

// ---------- Grafika ----------

function rowSpanRounded(w: number, h: number, r: number, y: number): [number, number] {
  if (r <= 0) return [0, w];
  const cy = y + 0.5;
  let dy = 0;
  if (cy < r) dy = r - cy;
  else if (cy > h - r) dy = cy - (h - r);
  if (dy <= 0) return [0, w];
  const dx = r - Math.sqrt(Math.max(0, r * r - dy * dy));
  return [Math.round(dx), Math.round(w - dx)];
}

/** Wypełnia wiersz po wierszu obszar między konturem zewnętrznym a wewnętrznym. */
function fillSpans(
  c: Ctx,
  h: number,
  outer: (y: number) => [number, number] | null,
  inner: (y: number) => [number, number] | null,
) {
  for (let y = 0; y < h; y++) {
    const o = outer(y);
    if (!o || o[1] <= o[0]) continue;
    const i = inner(y);
    if (!i || i[1] <= i[0]) {
      c.fillRect(o[0], y, o[1] - o[0], 1);
      continue;
    }
    if (i[0] > o[0]) c.fillRect(o[0], y, i[0] - o[0], 1);
    if (o[1] > i[1]) c.fillRect(i[1], y, o[1] - i[1], 1);
  }
}

function ellipseSpan(w: number, h: number, y: number): [number, number] | null {
  const a = w / 2;
  const b = h / 2;
  if (a <= 0 || b <= 0) return null;
  const dy = y + 0.5 - b;
  if (Math.abs(dy) >= b) return null;
  const hw = a * Math.sqrt(1 - (dy * dy) / (b * b));
  return [Math.round(a - hw), Math.round(a + hw)];
}

function graphicElement(g: GraphicSpec, f: Field): Element {
  void f;
  switch (g.type) {
    case 'GB': {
      const { w, h, t } = g;
      const r = Math.round((Math.min(w, h) / 2) * (g.r / 8));
      return {
        w,
        h,
        ax: 0,
        ay: h,
        rotates: false,
        draw: (c) => {
          if (g.color === 'W' && c.globalCompositeOperation !== 'difference') c.fillStyle = '#fff';
          if (r <= 0) {
            if (2 * t >= w || 2 * t >= h) {
              c.fillRect(0, 0, w, h);
              return;
            }
            c.fillRect(0, 0, w, t);
            c.fillRect(0, h - t, w, t);
            c.fillRect(0, t, t, h - 2 * t);
            c.fillRect(w - t, t, t, h - 2 * t);
            return;
          }
          const iw = w - 2 * t;
          const ih = h - 2 * t;
          const ir = Math.max(0, r - t);
          fillSpans(
            c,
            h,
            (y) => rowSpanRounded(w, h, r, y),
            (y) => {
              const yy = y - t;
              if (iw <= 0 || ih <= 0 || yy < 0 || yy >= ih) return null;
              const s = rowSpanRounded(iw, ih, ir, yy);
              return [s[0] + t, s[1] + t];
            },
          );
        },
      };
    }
    case 'GE':
    case 'GC': {
      const w = g.type === 'GC' ? g.d : g.w;
      const h = g.type === 'GC' ? g.d : g.h;
      const t = g.t;
      return {
        w,
        h,
        ax: 0,
        ay: h,
        rotates: false,
        draw: (c) => {
          if (g.color === 'W' && c.globalCompositeOperation !== 'difference') c.fillStyle = '#fff';
          fillSpans(
            c,
            h,
            (y) => ellipseSpan(w, h, y),
            (y) => {
              const s = ellipseSpan(w - 2 * t, h - 2 * t, y - t);
              return s ? [s[0] + t, s[1] + t] : null;
            },
          );
        },
      };
    }
    case 'GD': {
      const { w, h, t } = g;
      return {
        w,
        h,
        ax: 0,
        ay: h,
        rotates: false,
        draw: (c) => {
          if (g.color === 'W' && c.globalCompositeOperation !== 'difference') c.fillStyle = '#fff';
          for (let y = 0; y < h; y++) {
            const k = h > 1 ? y / (h - 1) : 0;
            const x0 = Math.round((w - t) * (g.dir === 'R' ? 1 - k : k));
            c.fillRect(x0, y, t, 1);
          }
        },
      };
    }
    case 'GF': {
      const { bitmap, mx, my } = g;
      return {
        w: bitmap.width * mx,
        h: bitmap.height * my,
        ax: 0,
        ay: bitmap.height * my,
        rotates: false,
        draw: (c) => {
          const { data, bytesPerRow } = bitmap;
          for (let y = 0; y < bitmap.height; y++) {
            let run = -1;
            for (let x = 0; x <= bitmap.width; x++) {
              const on = x < bitmap.width && (data[y * bytesPerRow + (x >> 3)] & (0x80 >> (x & 7))) !== 0;
              if (on && run < 0) run = x;
              if (!on && run >= 0) {
                c.fillRect(run * mx, y * my, (x - run) * mx, my);
                run = -1;
              }
            }
          }
        },
      };
    }
    case 'missing':
      return placeholderBox(120, 60, g.label);
  }
}

function placeholderBox(w: number, h: number, label: string): Element {
  return {
    w,
    h,
    ax: 0,
    ay: h,
    rotates: false,
    draw: (c) => {
      c.fillRect(0, 0, w, 2);
      c.fillRect(0, h - 2, w, 2);
      c.fillRect(0, 0, 2, h);
      c.fillRect(w - 2, 0, 2, h);
      c.font = `14px "${MONO_FAMILY}"`;
      c.fillText(label, 6, h / 2 + 5);
    },
  };
}

function placeholderElement(code: string, f: Field): Element {
  const el = placeholderBox(160, 80, code + ': brak podglądu');
  el.rotates = true;
  void f;
  return el;
}

// ---------- Kody kreskowe ----------

const isYes = (s: string | undefined, def: boolean) => {
  const c = (s ?? '').trim().toUpperCase()[0];
  return c === 'Y' ? true : c === 'N' ? false : def;
};
const pnum = (s: string | undefined, def: number) => {
  const t = (s ?? '').trim();
  if (t === '') return def;
  const v = Number(t);
  return Number.isFinite(v) ? v : def;
};

/** Domyślne powiększenie QR zależne od gęstości. */
function defaultQrMag(dpmm: number): number {
  return dpmm <= 6 ? 1 : dpmm <= 8 ? 2 : dpmm <= 12 ? 3 : 6;
}

function linearElement(
  res: LinearResult,
  height: number,
  module: number,
  showText: boolean,
  above: boolean,
): Element {
  const total = res.widths.reduce((a, b) => a + b, 0);
  const fontPx = 10 * module;
  const textBlock = showText ? Math.round(12.5 * module) : 0;
  const barsTop = above ? textBlock : 0;
  return {
    w: total,
    h: height + textBlock,
    ax: 0,
    ay: barsTop + height,
    rotates: true,
    draw: (c) => {
      let x = 0;
      res.widths.forEach((wd, i) => {
        if (i % 2 === 0 && wd > 0) c.fillRect(x, barsTop, wd, height);
        x += wd;
      });
      if (showText && res.text) {
        c.font = `${fontPx}px "${MONO_FAMILY}"`;
        const tw = c.measureText(res.text).width;
        const by = above ? Math.round(9 * module) : height + 10 * module;
        c.fillText(res.text, (total - tw) / 2 - module / 2, by);
      }
    },
  };
}

function eanElement(kind: 'BE' | 'B8' | 'BU', data: string, f: Field, warnings: RenderWarning[]): Element {
  const bc = f.barcode!;
  const module = bc.module;
  const height = Math.max(1, Math.round(pnum(bc.params[0], bc.height)));
  const showText = isYes(bc.params[1], true);
  const above = isYes(bc.params[2], false);
  const res = kind === 'B8' ? encodeEan8(data, module) : encodeEan13(data, module, kind === 'BU');
  if (res.warning) warnings.push({ from: f.from, to: f.to, message: res.warning });
  const total = res.widths.reduce((a, b) => a + b, 0);
  const guardExtra = showText && !above ? Math.round(6.5 * module) : 0;
  const fontPx = 10 * module;
  const adv = fontPx * MONO_ADVANCE;
  const textBlock = showText ? Math.round(12.5 * module) : 0;
  const barsTop = above ? textBlock : 0;
  // Pozycje x początków cyfr (w modułach od lewej krawędzi kodu).
  return {
    w: total,
    h: height + (above ? textBlock : Math.max(guardExtra, textBlock)),
    ax: 0,
    ay: barsTop + height,
    rotates: true,
    draw: (c) => {
      let x = 0;
      res.widths.forEach((wd, i) => {
        if (i % 2 === 0) c.fillRect(x, barsTop, wd, height + (res.guard[i] ? guardExtra : 0));
        x += wd;
      });
      if (!showText) return;
      c.font = `${fontPx}px "${MONO_FAMILY}"`;
      const by = above ? Math.round(9 * module) : height + 9 * module;
      const m = module;
      const d = res.digits;
      // Każda cyfra na środku swojego znaku (7 modułów), jak w Labelary.
      const digitAt = (ch: string, centerModules: number) => {
        c.fillText(ch, centerModules * m - adv / 2, by);
      };
      if (kind === 'B8') {
        for (let i = 0; i < 4; i++) digitAt(d[i], 3 + 7 * i + 3.5);
        for (let i = 0; i < 4; i++) digitAt(d[4 + i], 3 + 28 + 5 + 7 * i + 3.5);
      } else if (kind === 'BE') {
        digitAt(d[0], -8.75);
        for (let i = 0; i < 6; i++) digitAt(d[1 + i], 3 + 7 * i + 3.5);
        for (let i = 0; i < 6; i++) digitAt(d[7 + i], 3 + 42 + 5 + 7 * i + 3.5);
      } else {
        // UPC-A: pierwsza i ostatnia cyfra poza kodem, mniejsze grupy po 5 cyfr.
        digitAt(d[0], -8.75);
        for (let i = 1; i < 6; i++) digitAt(d[i], 3 + 7 * i + 3.5);
        for (let i = 0; i < 5; i++) digitAt(d[6 + i], 3 + 42 + 5 + 7 * i + 3.5);
        digitAt(d[11], 95 + 8.75);
      }
    },
  };
}

function matrixElement(mx: Matrix, cell: number, rowH: number, foDy = 0, rotates = true): Element {
  return {
    w: mx.cols * cell,
    h: mx.rows * rowH,
    ax: 0,
    ay: mx.rows * rowH,
    foDy,
    rotates,
    draw: (c) => {
      for (let y = 0; y < mx.rows; y++) {
        let run = -1;
        for (let x = 0; x <= mx.cols; x++) {
          const on = x < mx.cols && mx.bits[y * mx.cols + x] === 1;
          if (on && run < 0) run = x;
          if (!on && run >= 0) {
            c.fillRect(run * cell, y * rowH, (x - run) * cell, rowH);
            run = -1;
          }
        }
      }
    },
  };
}

function barcodeElement(ctx: Ctx, f: Field, data: string, dpmm: number, warnings: RenderWarning[]): Element | null {
  void ctx;
  const bc = f.barcode!;
  const p = bc.params;
  const module = bc.module;
  const wide = Math.max(module + 1, Math.floor(module * bc.ratio + 1e-9));
  const warn = (msg?: string) => {
    if (msg) warnings.push({ from: f.from, to: f.to, message: msg });
  };
  if (['BQ', 'BX', 'B7', 'BO', 'BA'].includes(bc.type) && !barcodeLibraryReady()) {
    return placeholderBox(120, 120, 'Wczytuję kod…');
  }
  switch (bc.type) {
    case 'BC': {
      // ^BCo,h,f,g,e,m
      const res = encodeCode128(data, p[4] ?? 'N', module);
      warn(res.warning);
      return linearElement(res, Math.round(pnum(p[0], bc.height)), module, isYes(p[1], true), isYes(p[2], false));
    }
    case 'B3': {
      // ^B3o,e,h,f,g
      const res = encodeCode39(data, isYes(p[0], false), module, wide);
      warn(res.warning);
      return linearElement(res, Math.round(pnum(p[1], bc.height)), module, isYes(p[2], true), isYes(p[3], false));
    }
    case 'B2': {
      // ^B2o,h,f,g,e
      const res = encodeI2of5(data, isYes(p[3], false), module, wide);
      warn(res.warning);
      return linearElement(res, Math.round(pnum(p[0], bc.height)), module, isYes(p[1], true), isYes(p[2], false));
    }
    case 'BA': {
      // ^BAo,h,f,g,e
      const mods = code93Modules(data);
      const res: LinearResult = { widths: mods.map((m) => m * module), text: data };
      return linearElement(res, Math.round(pnum(p[0], bc.height)), module, isYes(p[1], true), isYes(p[2], false));
    }
    case 'BE':
    case 'B8':
    case 'BU':
      return eanElement(bc.type, data, f, warnings);
    case 'BQ': {
      // ^BQa,b,c,d,e  +  ^FD<ecc><tryb>,<dane>
      const mag = Math.min(10, Math.max(1, Math.round(pnum(p[1], defaultQrMag(dpmm)))));
      let ecc: 'L' | 'M' | 'Q' | 'H' = 'Q';
      let payload = data;
      const m = /^([HQML])([AM]),/i.exec(data);
      if (m) {
        ecc = m[1].toUpperCase() as typeof ecc;
        payload = data.slice(3);
        if (m[2].toUpperCase() === 'M') {
          // tryb ręczny: N/A/K + dane albo B + 4 cyfry długości + dane
          const kind = payload[0]?.toUpperCase();
          if (kind === 'B') payload = payload.slice(5);
          else payload = payload.slice(1);
        }
      } else if (/^[HQML],/i.test(data)) {
        ecc = data[0].toUpperCase() as typeof ecc;
        payload = data.slice(2);
      } else {
        warn('Dane QR zaczynają się od poziomu korekcji i trybu, na przykład ^FDQA,tekst.');
      }
      if (payload === '') return null;
      const mx = qrMatrix(payload, ecc);
      return matrixElement(mx, mag, mag, 10, false);
    }
    case 'BX': {
      // ^BXo,h,s,c,r,f,g,a
      const quality = pnum(p[1], 200);
      if (quality !== 200 && quality !== 0) warn(`DataMatrix ECC ${quality} to stary standard, podgląd rysuje ECC 200.`);
      const cols = pnum(p[2], 0);
      const rows = pnum(p[3], 0);
      const mx = dataMatrix(data, { cols: cols || undefined, rows: rows || undefined, rectangular: pnum(p[6], 1) === 2 });
      let cell = Math.round(pnum(p[0], 0));
      if (cell <= 0) cell = Math.max(1, Math.floor(bc.height / mx.rows));
      return matrixElement(mx, cell, cell);
    }
    case 'B7': {
      // ^B7o,h,s,c,r,t
      const security = pnum(p[1], 0);
      const cols = pnum(p[2], 0);
      const rows = pnum(p[3], 0);
      const mx = pdf417Matrix(data, {
        columns: cols || undefined,
        rows: rows || undefined,
        security,
        compact: isYes(p[4], false),
      });
      const hParam = pnum(p[0], 0);
      const rowH = hParam > 0 ? Math.round(hParam * module) : Math.max(1, Math.floor(bc.height / mx.rows));
      if (hParam === 0 && bc.height / mx.rows < 2 * module) {
        warn('PDF417 ma bardzo niskie wiersze, bo wysokość wzięła się z ^BY. Podaj wysokość wiersza w ^B7 (drugi parametr).');
      }
      return matrixElement(mx, module, rowH);
    }
    case 'BO': {
      // ^BOo,m,c,d,...
      const mag = Math.max(1, Math.round(pnum(p[0], defaultQrMag(dpmm))));
      const d = pnum(p[2], 0);
      const mx = aztecMatrix(data, d >= 1 && d <= 99 ? d : undefined);
      return matrixElement(mx, mag, mag);
    }
  }
  return placeholderElement('^' + bc.type, f);
}

export function emptyResult(): RenderResult {
  return { warnings: [] };
}

/** Diagnostyki renderu → format edytora. */
export function warningsToDiagnostics(ws: RenderWarning[], lineOf: (offset: number) => number): Diagnostic[] {
  return ws.map((w) => ({ from: w.from, to: w.to, line: lineOf(w.from), severity: 'warning', rule: 'render', message: w.message }));
}

export type { FormatResult };
