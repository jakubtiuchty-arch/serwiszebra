/** Edytor kodu ZPL: CodeMirror 6 z podświetlaniem składni, podpowiedziami i ostrzeżeniami. */
import { EditorState } from '@codemirror/state';
import {
  EditorView,
  keymap,
  lineNumbers,
  highlightActiveLine,
  highlightActiveLineGutter,
  drawSelection,
  hoverTooltip,
  placeholder,
} from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { StreamLanguage, HighlightStyle, syntaxHighlighting, type StringStream } from '@codemirror/language';
import { tags as t } from '@lezer/highlight';
import { lintGutter, setDiagnostics, type Diagnostic as CmDiagnostic } from '@codemirror/lint';
import { autocompletion, type CompletionContext, type CompletionResult } from '@codemirror/autocomplete';
import { COMMANDS, commandInfo } from '@/lib/zpl/commands';
import type { Diagnostic } from '@/lib/zpl/types';

interface ZplState {
  mode: 'params' | 'data' | 'comment';
}

const DATA = new Set(['FD', 'FV', 'GF', 'DG']);

const zplLanguage = StreamLanguage.define<ZplState>({
  name: 'zpl',
  startState: () => ({ mode: 'params' }),
  token(stream: StringStream, state: ZplState): string | null {
    const ch = stream.peek();
    if (ch === '^' || ch === '~') {
      stream.next();
      const code = (stream.next() ?? '') + '';
      let full = code.toUpperCase();
      if (full === 'A') {
        // ^A0, ^AD… – litera czcionki należy do polecenia
        if (stream.peek() && stream.peek() !== '^' && stream.peek() !== '~') stream.next();
      } else {
        const second = stream.peek();
        if (second && second !== '^' && second !== '~' && second !== '\n') {
          stream.next();
          full += second.toUpperCase();
        }
      }
      state.mode = full === 'FX' ? 'comment' : DATA.has(full) ? 'data' : 'params';
      return full === 'XA' || full === 'XZ' ? 'keyword strong' : 'keyword';
    }
    if (state.mode === 'comment') {
      stream.eatWhile((c) => c !== '^' && c !== '~');
      return 'comment';
    }
    if (state.mode === 'data') {
      stream.eatWhile((c) => c !== '^' && c !== '~');
      return 'string';
    }
    if (stream.eatSpace()) return null;
    if (stream.match(/^-?\d+(\.\d+)?/)) return 'number';
    if (stream.eat(',')) return 'punctuation';
    stream.eatWhile((c) => c !== '^' && c !== '~' && c !== ',' && !/\s/.test(c) && !/\d/.test(c));
    return 'atom';
  },
  languageData: { commentTokens: {} },
});

// Kolory marki przyciemnione tak, żeby były czytelne na białym tle.
const zplHighlight = HighlightStyle.define([
  { tag: t.keyword, color: '#0e7490', fontWeight: '600' },
  { tag: t.strong, color: '#0a1228', fontWeight: '700' },
  { tag: t.number, color: '#3f6212' },
  { tag: t.string, color: '#8a4b00' },
  { tag: t.comment, color: '#6b7280', fontStyle: 'italic' },
  { tag: t.atom, color: '#0a1228' },
  { tag: t.punctuation, color: '#9ca3af' },
]);

const theme = EditorView.theme({
  '&': { height: '100%', backgroundColor: '#fff', color: '#0a1228', fontSize: '14px' },
  '.cm-scroller': { fontFamily: '"DejaVu Sans Mono ZPL", ui-monospace, SFMono-Regular, Menlo, monospace', lineHeight: '1.6' },
  '.cm-content': { caretColor: '#0a1228', padding: '8px 0' },
  '.cm-cursor': { borderLeftColor: '#0a1228', borderLeftWidth: '2px' },
  '&.cm-focused': { outline: 'none' },
  '.cm-gutters': { backgroundColor: '#fafaf8', color: '#9a9a92', borderRight: '1px solid #ecece6' },
  '.cm-activeLine': { backgroundColor: '#f6f6f2' },
  '.cm-activeLineGutter': { backgroundColor: '#efefea', color: '#586174' },
  '.cm-selectionBackground, &.cm-focused .cm-selectionBackground, ::selection': { backgroundColor: '#cfe8ee !important' },
  '.cm-tooltip': { backgroundColor: '#fff', border: '1px solid #b9b9b1', color: '#0a1228', borderRadius: '4px' },
  '.cm-tooltip-autocomplete ul li[aria-selected]': { backgroundColor: '#0a1228', color: '#fff' },
  '.cm-completionDetail': { color: '#586174', fontStyle: 'normal', marginLeft: '8px' },
  '.cm-completionInfo': { maxWidth: '320px' },
  '.cm-diagnostic': { padding: '4px 8px' },
  '.cm-diagnostic-error': { borderLeftColor: '#b42318' },
  '.cm-diagnostic-warning': { borderLeftColor: '#9a6700' },
  '.cm-diagnostic-info': { borderLeftColor: '#0e7490' },
  '.cm-lintRange-error': { backgroundImage: 'none', textDecoration: 'underline wavy #b42318' },
  '.cm-lintRange-warning': { backgroundImage: 'none', textDecoration: 'underline wavy #c99700' },
  '.cm-lintRange-info': { backgroundImage: 'none', textDecoration: 'underline dotted #0e7490' },
  '.cm-placeholder': { color: '#9a9a92' },
});

/** Podpowiedzi poleceń po wpisaniu ^ lub ~. */
function completeCommands(ctx: CompletionContext): CompletionResult | null {
  const word = ctx.matchBefore(/[\^~][A-Za-z0-9@]{0,2}/);
  if (!word) return null;
  const prefix = word.text[0];
  const options = COMMANDS.filter((c) => c.prefix === prefix && c.obsluga !== 'pomijam').map((c) => ({
    label: prefix + c.code,
    detail: c.skladnia ? c.skladnia.slice(c.code.length + 1) : '',
    info: c.opis + (c.obsluga === 'nie' ? ' (bez podglądu)' : ''),
    type: 'keyword',
    boost: c.obsluga === 'tak' ? 1 : -1,
  }));
  return { from: word.from, options, validFor: /^[\^~][A-Za-z0-9@]{0,2}$/ };
}

/** Opis polecenia po najechaniu kursorem. */
const commandHover = hoverTooltip((view, pos) => {
  const line = view.state.doc.lineAt(pos);
  const text = line.text;
  let i = pos - line.from;
  // znajdź najbliższy prefiks na lewo
  while (i > 0 && text[i] !== '^' && text[i] !== '~') i--;
  if (text[i] !== '^' && text[i] !== '~') return null;
  if (pos - line.from - i > 2) return null;
  const prefix = text[i] as '^' | '~';
  let code = text.slice(i + 1, i + 3).toUpperCase();
  if (prefix === '^' && code[0] === 'A' && code !== 'A@') code = 'A';
  const info = commandInfo(prefix, code);
  if (!info) return null;
  return {
    pos: line.from + i,
    end: line.from + i + 1 + code.length,
    above: true,
    create() {
      const dom = document.createElement('div');
      dom.className = 'cmd-tip';
      const title = document.createElement('strong');
      title.textContent = prefix + code + ': ' + info.opis;
      dom.appendChild(title);
      if (info.skladnia) {
        const syn = document.createElement('code');
        syn.textContent = info.skladnia;
        dom.appendChild(syn);
      }
      if (info.obsluga !== 'tak') {
        const note = document.createElement('span');
        note.textContent = info.obsluga === 'pomijam' ? 'Ustawienie drukarki, na podgląd nie wpływa.' : 'Tego polecenia podgląd jeszcze nie rysuje.';
        dom.appendChild(note);
      }
      return { dom };
    },
  };
});

export interface ZplEditor {
  view: EditorView;
  getText(): string;
  setText(text: string): void;
  setDiagnostics(diags: Diagnostic[]): void;
  focusLine(line: number, from?: number): void;
}

export function createEditor(parent: HTMLElement, initial: string, onChange: (text: string) => void): ZplEditor {
  const view = new EditorView({
    parent,
    state: EditorState.create({
      doc: initial,
      extensions: [
        lineNumbers(),
        highlightActiveLineGutter(),
        history(),
        drawSelection(),
        highlightActiveLine(),
        EditorView.lineWrapping,
        zplLanguage,
        syntaxHighlighting(zplHighlight),
        lintGutter(),
        autocompletion({ override: [completeCommands], icons: false }),
        commandHover,
        placeholder('Wklej tu kod ZPL, na przykład ^XA^FO50,50^A0N,40,40^FDHello World^FS^XZ'),
        keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]),
        theme,
        EditorView.updateListener.of((u) => {
          if (u.docChanged) onChange(u.state.doc.toString());
        }),
        EditorView.contentAttributes.of({ 'aria-label': 'Kod ZPL', spellcheck: 'false', autocorrect: 'off', autocapitalize: 'off' }),
      ],
    }),
  });

  return {
    view,
    getText: () => view.state.doc.toString(),
    setText(text: string) {
      view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: text } });
    },
    setDiagnostics(diags: Diagnostic[]) {
      const len = view.state.doc.length;
      const cm: CmDiagnostic[] = diags
        .filter((d) => d.from <= len)
        .map((d) => ({
          from: Math.min(d.from, len),
          to: Math.min(Math.max(d.to, d.from), len),
          severity: d.severity,
          message: d.message,
        }));
      view.dispatch(setDiagnostics(view.state, cm));
    },
    focusLine(line: number, from?: number) {
      const l = view.state.doc.line(Math.min(Math.max(1, line), view.state.doc.lines));
      const anchor = from !== undefined ? Math.min(from, view.state.doc.length) : l.from;
      view.dispatch({ selection: { anchor }, effects: EditorView.scrollIntoView(anchor, { y: 'center' }) });
      view.focus();
    },
  };
}
