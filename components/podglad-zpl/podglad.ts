/**
 * Logika narzędzia „Podgląd etykiet ZPL” (/podglad-zpl).
 * Silnik renderowania: lib/zpl (źródło i testy: ~/projects/zpl-podglad).
 * Wszystko działa w przeglądarce, kod ZPL nie jest nigdzie wysyłany.
 */
import { createEditor } from './editor';
import { EXAMPLES } from './examples';
import { buildPdf, downloadBytes, pngWithDpi, type PdfPage } from './export';
import {
  interpret,
  labelAt,
  renderLabel,
  inchesToDots,
  mmToDots,
  lineStarts,
  lineAt,
  loadBarcodeLibrary,
  FONT0_FAMILY,
  MONO_FAMILY,
} from '@/lib/zpl';
import type { Diagnostic, Interpretation, RenderWarning } from '@/lib/zpl';

type Unit = 'in' | 'mm';
type Zoom = 'fit' | '1' | '2';

interface Settings {
  dpmm: number;
  width: number;
  height: number;
  unit: Unit;
  rotation: number;
  zoom: Zoom;
}

const STORAGE_KEY = 'podglad-zpl:v1';
const MAX_LABELS = 500;
const MAX_PDF_PAGES = 200;

export const PRESETS: Array<{ id: string; label: string; w: number; h: number; unit: Unit }> = [
  { id: '4x6', label: '4 × 6″', w: 4, h: 6, unit: 'in' },
  { id: '4x4', label: '4 × 4″', w: 4, h: 4, unit: 'in' },
  { id: '4x3', label: '4 × 3″', w: 4, h: 3, unit: 'in' },
  { id: '4x2', label: '4 × 2″', w: 4, h: 2, unit: 'in' },
  { id: '4x1', label: '4 × 1″', w: 4, h: 1, unit: 'in' },
  { id: '3x2', label: '3 × 2″', w: 3, h: 2, unit: 'in' },
  { id: '3x1', label: '3 × 1″', w: 3, h: 1, unit: 'in' },
  { id: '2.25x1.25', label: '2,25 × 1,25″', w: 2.25, h: 1.25, unit: 'in' },
  { id: '2.25x0.75', label: '2,25 × 0,75″', w: 2.25, h: 0.75, unit: 'in' },
  { id: '2x1', label: '2 × 1″', w: 2, h: 1, unit: 'in' },
  { id: '100x150', label: '100 × 150 mm', w: 100, h: 150, unit: 'mm' },
  { id: '100x100', label: '100 × 100 mm', w: 100, h: 100, unit: 'mm' },
  { id: '100x50', label: '100 × 50 mm', w: 100, h: 50, unit: 'mm' },
  { id: '80x50', label: '80 × 50 mm', w: 80, h: 50, unit: 'mm' },
  { id: '58x40', label: '58 × 40 mm', w: 58, h: 40, unit: 'mm' },
  { id: '50x25', label: '50 × 25 mm', w: 50, h: 25, unit: 'mm' },
  { id: '40x20', label: '40 × 20 mm', w: 40, h: 20, unit: 'mm' },
];

const SEVERITY_ORDER = { error: 0, warning: 1, info: 2 } as const;
const KIND: Record<Diagnostic['severity'], string> = { error: 'Błąd', warning: 'Uwaga', info: 'Info' };

function plural(n: number, one: string, few: string, many: string): string {
  if (n === 1) return one;
  const d = n % 10;
  const t = n % 100;
  return d >= 2 && d <= 4 && (t < 12 || t > 14) ? few : many;
}

const fmtNum = (v: number, digits = 2) => v.toLocaleString('pl-PL', { maximumFractionDigits: digits });

function loadState(): { settings: Settings; code: string } {
  const def = EXAMPLES[0];
  const fallback = {
    settings: { dpmm: 8, width: def.szer, height: def.wys, unit: 'in' as Unit, rotation: 0, zoom: 'fit' as Zoom },
    code: def.zpl,
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const s = JSON.parse(raw);
    return { settings: { ...fallback.settings, ...s.settings }, code: typeof s.code === 'string' ? s.code : def.zpl };
  } catch {
    return fallback;
  }
}

/** Uruchamia narzędzie w podanym elemencie. Zwraca funkcję sprzątającą (odmontowanie komponentu). */
export function mountPodglad(root: HTMLElement): () => void {
  const ac = new AbortController();
  const signal = ac.signal;
  const q = <T extends HTMLElement>(name: string) => root.querySelector(`[data-el="${name}"]`) as T;
  const els = {
    example: q<HTMLSelectElement>('example'),
    file: q<HTMLInputElement>('file'),
    open: q<HTMLButtonElement>('open'),
    clear: q<HTMLButtonElement>('clear'),
    editor: q<HTMLDivElement>('editor'),
    lintSummary: q<HTMLSpanElement>('lint-summary'),
    lintList: q<HTMLUListElement>('lint-list'),
    dpmm: q<HTMLSelectElement>('dpmm'),
    preset: q<HTMLSelectElement>('preset'),
    width: q<HTMLInputElement>('width'),
    height: q<HTMLInputElement>('height'),
    unit: q<HTMLSelectElement>('unit'),
    customSize: q<HTMLSpanElement>('custom-size'),
    rotate: q<HTMLButtonElement>('rotate'),
    rotationLabel: q<HTMLSpanElement>('rotation-label'),
    prev: q<HTMLButtonElement>('prev'),
    next: q<HTMLButtonElement>('next'),
    pageInfo: q<HTMLSpanElement>('page-info'),
    pager: q<HTMLSpanElement>('pager'),
    stage: q<HTMLDivElement>('stage'),
    canvas: q<HTMLCanvasElement>('label'),
    png: q<HTMLButtonElement>('png'),
    pdf: q<HTMLButtonElement>('pdf'),
    status: q<HTMLParagraphElement>('status'),
  };
  const zoomButtons = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-zoom]'));
  const on = <K extends keyof HTMLElementEventMap>(el: HTMLElement, type: K, fn: (e: HTMLElementEventMap[K]) => void) =>
    el.addEventListener(type, fn as EventListener, { signal });

  const state = loadState();
  const settings = state.settings;
  let labelIndex = 0;
  let interp: Interpretation | null = null;
  let renderTimer = 0;
  let saveTimer = 0;
  let customMode = false;
  let alive = true;

  const saveState = () => {
    clearTimeout(saveTimer);
    saveTimer = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ settings, code: editor.getText() }));
      } catch {
        /* brak miejsca lub tryb prywatny */
      }
    }, 300);
  };

  const editor = createEditor(els.editor, state.code, () => {
    scheduleRender();
    saveState();
  });

  const labelDots = () => {
    const conv = settings.unit === 'in' ? inchesToDots : mmToDots;
    const clamp = (v: number) => Math.min(8000, Math.max(1, v));
    return { width: clamp(conv(settings.width, settings.dpmm)), height: clamp(conv(settings.height, settings.dpmm)) };
  };
  const sizeInches = () =>
    settings.unit === 'in' ? { w: settings.width, h: settings.height } : { w: settings.width / 25.4, h: settings.height / 25.4 };

  const labelCanvas = document.createElement('canvas');

  const renderInto = (canvas: HTMLCanvasElement, index: number): RenderWarning[] => {
    const { width, height } = labelDots();
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d')!;
    const ref = interp ? labelAt(interp, index) : null;
    if (!ref) {
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, width, height);
      return [];
    }
    return renderLabel(ctx, ref, { width, height, dpmm: settings.dpmm }).warnings;
  };

  const rotateInto = (src: HTMLCanvasElement, dst: HTMLCanvasElement, rotation: number) => {
    const swap = rotation === 90 || rotation === 270;
    dst.width = swap ? src.height : src.width;
    dst.height = swap ? src.width : src.height;
    const ctx = dst.getContext('2d')!;
    ctx.save();
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, dst.width, dst.height);
    ctx.translate(dst.width / 2, dst.height / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.drawImage(src, -src.width / 2, -src.height / 2);
    ctx.restore();
  };

  const scheduleRender = (delay = 120) => {
    clearTimeout(renderTimer);
    renderTimer = window.setTimeout(renderNow, delay);
  };

  function renderNow() {
    if (!alive) return;
    const code = editor.getText();
    interp = interpret(code, { dpmm: settings.dpmm, maxLabels: MAX_LABELS });
    const count = interp.labelCount;
    labelIndex = Math.min(Math.max(0, labelIndex), Math.max(0, count - 1));
    const warnings = renderInto(labelCanvas, labelIndex);
    rotateInto(labelCanvas, els.canvas, settings.rotation);
    applyZoom();

    const starts = lineStarts(code);
    const diags: Diagnostic[] = [...interp.diagnostics];
    for (const w of warnings) {
      diags.push({ from: w.from, to: w.to, line: lineAt(starts, w.from), severity: 'warning', rule: 'render', message: w.message });
    }
    if (interp.truncated) {
      diags.push({ from: 0, to: 1, line: 1, severity: 'info', rule: 'limit', message: `Podgląd pokazuje pierwsze ${MAX_LABELS} etykiet.` });
    }
    const seen = new Set<string>();
    const unique = diags
      .filter((d) => {
        const key = d.from + '|' + d.message;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .sort((a, b) => a.from - b.from);
    editor.setDiagnostics(unique);
    showLint(unique);
    updatePager(count);

    const { width, height } = labelDots();
    const inch = sizeInches();
    els.status.textContent =
      count === 0
        ? 'Nie ma czego pokazać: kod etykiety zaczyna się od ^XA i kończy na ^XZ.'
        : `${width} × ${height} punktów, ${fmtNum(inch.w * 25.4, 1)} × ${fmtNum(inch.h * 25.4, 1)} mm`;
  }

  function showLint(diags: Diagnostic[]) {
    const counts = { error: 0, warning: 0, info: 0 };
    for (const d of diags) counts[d.severity]++;
    const parts: string[] = [];
    if (counts.error) parts.push(`${counts.error} ${plural(counts.error, 'błąd', 'błędy', 'błędów')}`);
    if (counts.warning) parts.push(`${counts.warning} ${plural(counts.warning, 'uwaga', 'uwagi', 'uwag')}`);
    if (counts.info) parts.push(`${counts.info} ${plural(counts.info, 'informacja', 'informacje', 'informacji')}`);
    els.lintSummary.textContent = parts.length ? `(${parts.join(', ')})` : '';

    els.lintList.innerHTML = '';
    if (!diags.length) {
      const li = document.createElement('li');
      li.className = 'empty';
      li.textContent = 'Brak uwag do kodu.';
      els.lintList.appendChild(li);
      return;
    }
    const sorted = [...diags].sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity] || a.from - b.from);
    for (const d of sorted) {
      const li = document.createElement('li');
      li.className = d.severity;
      const go = document.createElement('button');
      go.type = 'button';
      go.textContent = `linia ${d.line}`;
      go.title = 'Pokaż w kodzie';
      go.addEventListener('click', () => editor.focusLine(d.line, d.from));
      const msg = document.createElement('span');
      const kind = document.createElement('span');
      kind.className = 'kind';
      kind.textContent = KIND[d.severity] + ': ';
      msg.append(kind, d.message);
      li.append(go, msg);
      els.lintList.appendChild(li);
    }
  }

  function updatePager(count: number) {
    els.pageInfo.textContent = `Etykieta ${labelIndex + 1} z ${count}`;
    els.pager.hidden = count <= 1;
    els.prev.disabled = labelIndex <= 0;
    els.next.disabled = labelIndex >= count - 1;
    els.png.disabled = count === 0;
    els.pdf.disabled = count === 0;
  }

  function applyZoom() {
    const c = els.canvas;
    els.stage.classList.toggle('zoomed', settings.zoom !== 'fit');
    if (settings.zoom === 'fit') {
      const pad = 42;
      const availW = Math.max(50, els.stage.clientWidth - pad);
      const availH = Math.max(50, els.stage.clientHeight - pad);
      const scale = Math.min(availW / c.width, availH / c.height, 3);
      c.style.width = Math.max(1, Math.floor(c.width * scale)) + 'px';
      c.style.height = Math.max(1, Math.floor(c.height * scale)) + 'px';
    } else {
      const z = Number(settings.zoom);
      c.style.width = c.width * z + 'px';
      c.style.height = c.height * z + 'px';
    }
    zoomButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.zoom === settings.zoom)));
  }

  function syncControls() {
    els.dpmm.value = String(settings.dpmm);
    els.width.value = String(settings.width);
    els.height.value = String(settings.height);
    els.unit.value = settings.unit;
    els.rotationLabel.textContent = settings.rotation ? `(${settings.rotation}°)` : '';
    els.rotate.setAttribute('aria-pressed', String(settings.rotation !== 0));
    els.example.value = '';
    const p = PRESETS.find((p) => p.unit === settings.unit && p.w === settings.width && p.h === settings.height);
    if (!customMode) els.preset.value = p ? p.id : 'custom';
    els.customSize.hidden = els.preset.value !== 'custom';
  }

  // ---------- zdarzenia ----------

  on(els.prev, 'click', () => {
    labelIndex--;
    renderNow();
  });
  on(els.next, 'click', () => {
    labelIndex++;
    renderNow();
  });
  zoomButtons.forEach((b) =>
    on(b, 'click', () => {
      settings.zoom = b.dataset.zoom as Zoom;
      applyZoom();
      saveState();
    }),
  );
  const ro = new ResizeObserver(() => {
    if (settings.zoom === 'fit') applyZoom();
  });
  ro.observe(els.stage);

  on(els.dpmm, 'change', () => {
    settings.dpmm = Number(els.dpmm.value);
    saveState();
    renderNow();
  });
  on(els.preset, 'change', () => {
    customMode = els.preset.value === 'custom';
    els.customSize.hidden = !customMode;
    const p = PRESETS.find((p) => p.id === els.preset.value);
    if (!p) {
      els.width.focus();
      return;
    }
    settings.width = p.w;
    settings.height = p.h;
    settings.unit = p.unit;
    syncControls();
    saveState();
    renderNow();
  });
  const onSize = () => {
    const w = parseFloat(els.width.value.replace(',', '.'));
    const h = parseFloat(els.height.value.replace(',', '.'));
    if (!(w > 0) || !(h > 0)) return;
    settings.width = w;
    settings.height = h;
    saveState();
    scheduleRender(200);
  };
  on(els.width, 'input', onSize);
  on(els.height, 'input', onSize);
  on(els.unit, 'change', () => {
    const next = els.unit.value as Unit;
    if (next === settings.unit) return;
    const f = next === 'mm' ? 25.4 : 1 / 25.4;
    settings.width = Math.round(settings.width * f * 100) / 100;
    settings.height = Math.round(settings.height * f * 100) / 100;
    settings.unit = next;
    syncControls();
    saveState();
    renderNow();
  });
  on(els.rotate, 'click', () => {
    settings.rotation = (settings.rotation + 90) % 360;
    els.rotationLabel.textContent = settings.rotation ? `(${settings.rotation}°)` : '';
    els.rotate.setAttribute('aria-pressed', String(settings.rotation !== 0));
    saveState();
    renderNow();
  });
  on(els.example, 'change', () => {
    const ex = EXAMPLES.find((e) => e.id === els.example.value);
    if (!ex) return;
    const current = editor.getText().trim();
    const isExample = EXAMPLES.some((e) => e.zpl.trim() === current);
    if (current && !isExample && !confirm('Wstawić przykład w miejsce Twojego kodu? Obecny kod zniknie z edytora.')) {
      els.example.value = '';
      return;
    }
    settings.width = ex.szer;
    settings.height = ex.wys;
    settings.unit = 'in';
    labelIndex = 0;
    customMode = false;
    syncControls();
    editor.setText(ex.zpl);
    saveState();
    renderNow();
  });
  on(els.clear, 'click', () => {
    editor.setText('');
    labelIndex = 0;
    editor.view.focus();
  });
  on(els.open, 'click', () => els.file.click());
  on(els.file, 'change', async () => {
    const f = els.file.files?.[0];
    if (!f) return;
    const text = await f.text();
    editor.setText(text);
    labelIndex = 0;
    els.file.value = '';
    renderNow();
  });

  on(els.png, 'click', () => {
    els.canvas.toBlob(async (blob) => {
      if (!blob) return;
      const bytes = new Uint8Array(await blob.arrayBuffer());
      downloadBytes(pngWithDpi(bytes, settings.dpmm), `etykieta-${labelIndex + 1}.png`, 'image/png');
    }, 'image/png');
  });
  on(els.pdf, 'click', () => {
    if (!interp) return;
    const total = Math.min(interp.labelCount, MAX_PDF_PAGES);
    const inch = sizeInches();
    const swap = settings.rotation === 90 || settings.rotation === 270;
    const pages: PdfPage[] = [];
    const tmp = document.createElement('canvas');
    const out = document.createElement('canvas');
    for (let i = 0; i < total; i++) {
      renderInto(tmp, i);
      rotateInto(tmp, out, settings.rotation);
      const data = out.getContext('2d')!.getImageData(0, 0, out.width, out.height).data;
      const gray = new Uint8Array(out.width * out.height);
      for (let k = 0; k < gray.length; k++) gray[k] = data[k * 4];
      pages.push({
        gray,
        width: out.width,
        height: out.height,
        widthPt: (swap ? inch.h : inch.w) * 72,
        heightPt: (swap ? inch.w : inch.h) * 72,
      });
    }
    downloadBytes(buildPdf(pages), total > 1 ? `etykiety-${total}.pdf` : 'etykieta.pdf', 'application/pdf');
    if (interp.labelCount > MAX_PDF_PAGES) els.status.textContent = `PDF zawiera pierwsze ${MAX_PDF_PAGES} etykiet.`;
  });

  // ---------- start ----------

  const exampleOptions = [new Option('Wstaw przykład…', ''), ...EXAMPLES.map((ex) => new Option(ex.nazwa, ex.id))];
  els.example.replaceChildren(...exampleOptions);
  els.preset.replaceChildren(...PRESETS.map((p) => new Option(p.label, p.id)), new Option('Własny rozmiar', 'custom'));
  syncControls();
  renderNow();
  loadBarcodeLibrary().then(() => renderNow());
  Promise.all([
    document.fonts.load(`700 40px "${FONT0_FAMILY}"`, 'AaĄą0'),
    document.fonts.load(`20px "${MONO_FAMILY}"`, '0A'),
  ])
    .then(() => renderNow())
    .catch(() => renderNow());
  const onFonts = () => scheduleRender(30);
  document.fonts.addEventListener('loadingdone', onFonts);

  return () => {
    alive = false;
    ac.abort();
    ro.disconnect();
    document.fonts.removeEventListener('loadingdone', onFonts);
    clearTimeout(renderTimer);
    clearTimeout(saveTimer);
    editor.view.destroy();
    els.lintList.replaceChildren();
  };
}
