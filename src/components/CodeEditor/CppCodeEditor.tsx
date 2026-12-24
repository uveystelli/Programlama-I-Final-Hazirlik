import { useEffect, useRef } from 'react';
import { EditorState, Compartment, StateEffect, StateField } from '@codemirror/state';
import {
  Decoration,
  type DecorationSet,
  EditorView,
  keymap,
  lineNumbers,
  highlightActiveLine,
  highlightActiveLineGutter,
  drawSelection,
  rectangularSelection,
} from '@codemirror/view';
import {
  defaultKeymap,
  history,
  historyKeymap,
  indentWithTab,
} from '@codemirror/commands';
import {
  bracketMatching,
  defaultHighlightStyle,
  indentOnInput,
  indentUnit,
  syntaxHighlighting,
  HighlightStyle,
} from '@codemirror/language';
import { searchKeymap, highlightSelectionMatches } from '@codemirror/search';
import { cpp } from '@codemirror/lang-cpp';
import { oneDark } from '@codemirror/theme-one-dark';
import { tags } from '@lezer/highlight';
import type { ThemeMode } from '@/src/hooks/useTheme';

interface CppCodeEditorProps {
  /** Dosya değiştiğinde geri alma geçmişini temizlemek için benzersiz anahtar */
  documentKey: string;
  value: string;
  theme: ThemeMode;
  fontSize: number;
  errorLines: number[];
  jumpToLineRequest: { line: number; token: number } | null;
  onChange: (nextCode: string) => void;
  onRunShortcut: () => void;
}

const setErrorLinesEffect = StateEffect.define<{ lines: number[]; dark: boolean }>();

const errorLineField = StateField.define<DecorationSet>({
  create() {
    return Decoration.none;
  },
  update(decorations, tr) {
    let next = decorations.map(tr.changes);
    for (const effect of tr.effects) {
      if (effect.is(setErrorLinesEffect)) {
        const { lines, dark } = effect.value;
        const marks = [];
        const uniqueSorted = Array.from(new Set(lines))
          .filter((n) => n >= 1 && n <= tr.state.doc.lines)
          .sort((a, b) => a - b);
        for (const lineNum of uniqueSorted) {
          const line = tr.state.doc.line(lineNum);
          marks.push(
            Decoration.line({
              class: dark ? 'cm-error-line-dark' : 'cm-error-line-light',
            }).range(line.from)
          );
        }
        next = Decoration.set(marks);
      }
    }
    return next;
  },
  provide: (field) => EditorView.decorations.from(field),
});

const academicLightHighlight = HighlightStyle.define([
  { tag: tags.keyword, color: '#1d4ed8', fontWeight: '500' },
  { tag: [tags.typeName, tags.className], color: '#0369a1' },
  { tag: [tags.string, tags.special(tags.string)], color: '#047857' },
  { tag: [tags.number, tags.bool], color: '#b45309' },
  { tag: [tags.comment, tags.lineComment, tags.blockComment], color: '#64748b', fontStyle: 'italic' },
  { tag: [tags.function(tags.variableName), tags.labelName], color: '#0f172a', fontWeight: '500' },
  { tag: tags.processingInstruction, color: '#6d28d9' },
  { tag: tags.operator, color: '#334155' },
]);

function buildLightTheme() {
  return [
    EditorView.theme(
      {
        '&': {
          backgroundColor: '#ffffff',
          color: '#0f172a',
        },
        '.cm-content': {
          caretColor: '#2563eb',
          paddingTop: '12px',
          paddingBottom: '24px',
        },
        '.cm-gutters': {
          backgroundColor: '#f8fafc',
          color: '#94a3b8',
          borderRight: '1px solid #e2e8f0',
          minWidth: '48px',
        },
        '.cm-activeLineGutter': {
          backgroundColor: '#eff6ff',
          color: '#1e40af',
        },
        '.cm-activeLine': {
          backgroundColor: 'rgba(239, 246, 255, 0.55)',
        },
        '&.cm-focused .cm-selectionBackground, ::selection': {
          backgroundColor: '#bfdbfe',
        },
      },
      { dark: false }
    ),
    syntaxHighlighting(academicLightHighlight),
    syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
  ];
}

function buildDarkTheme() {
  return [
    oneDark,
    EditorView.theme(
      {
        '&': {
          backgroundColor: '#0f172a',
        },
        '.cm-content': {
          paddingTop: '12px',
          paddingBottom: '24px',
        },
        '.cm-gutters': {
          backgroundColor: '#0b1220',
          borderRight: '1px solid #1e293b',
          minWidth: '48px',
        },
      },
      { dark: true }
    ),
  ];
}

function buildFontSizeTheme(fontSize: number) {
  return EditorView.theme({
    '&': {
      fontSize: `${fontSize}px`,
    },
  });
}

export default function CppCodeEditor({
  documentKey,
  value,
  theme,
  fontSize,
  errorLines,
  jumpToLineRequest,
  onChange,
  onRunShortcut,
}: CppCodeEditorProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const themeCompartmentRef = useRef(new Compartment());
  const fontCompartmentRef = useRef(new Compartment());
  const onChangeRef = useRef(onChange);
  const onRunShortcutRef = useRef(onRunShortcut);
  const lastDocKeyRef = useRef(documentKey);

  onChangeRef.current = onChange;
  onRunShortcutRef.current = onRunShortcut;

  // Editör örneğini bir kez oluştur
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const runShortcutKeymap = keymap.of([
      {
        key: 'Mod-Enter',
        run: () => {
          onRunShortcutRef.current();
          return true;
        },
      },
    ]);

    const state = EditorState.create({
      doc: value,
      extensions: [
        lineNumbers(),
        highlightActiveLineGutter(),
        highlightActiveLine(),
        history(),
        drawSelection(),
        rectangularSelection(),
        indentOnInput(),
        indentUnit.of('    '),
        bracketMatching(),
        highlightSelectionMatches(),
        cpp(),
        errorLineField,
        runShortcutKeymap,
        keymap.of([indentWithTab, ...defaultKeymap, ...historyKeymap, ...searchKeymap]),
        themeCompartmentRef.current.of(theme === 'dark' ? buildDarkTheme() : buildLightTheme()),
        fontCompartmentRef.current.of(buildFontSizeTheme(fontSize)),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            onChangeRef.current(update.state.doc.toString());
          }
        }),
      ],
    });

    const view = new EditorView({
      state,
      parent: container,
    });
    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Dosya değişiminde veya "Orijinal Koda Dön" işleminde belgeyi senkronize et
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;

    const currentText = view.state.doc.toString();
    const isFileChanged = lastDocKeyRef.current !== documentKey;
    lastDocKeyRef.current = documentKey;

    if (isFileChanged) {
      // Farklı dosyaya geçerken geri alma geçmişini temizlemek için yeni state kur
      const freshState = EditorState.create({
        doc: value,
        extensions: [
          lineNumbers(),
          highlightActiveLineGutter(),
          highlightActiveLine(),
          history(),
          drawSelection(),
          rectangularSelection(),
          indentOnInput(),
          indentUnit.of('    '),
          bracketMatching(),
          highlightSelectionMatches(),
          cpp(),
          errorLineField,
          keymap.of([
            {
              key: 'Mod-Enter',
              run: () => {
                onRunShortcutRef.current();
                return true;
              },
            },
            indentWithTab,
            ...defaultKeymap,
            ...historyKeymap,
            ...searchKeymap,
          ]),
          themeCompartmentRef.current.of(theme === 'dark' ? buildDarkTheme() : buildLightTheme()),
          fontCompartmentRef.current.of(buildFontSizeTheme(fontSize)),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) {
              onChangeRef.current(update.state.doc.toString());
            }
          }),
        ],
      });
      view.setState(freshState);
      return;
    }

    if (currentText !== value) {
      view.dispatch({
        changes: { from: 0, to: currentText.length, insert: value },
      });
    }
  }, [documentKey, value, theme, fontSize]);

  // Tema değişimini canlı uygula
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: [
        themeCompartmentRef.current.reconfigure(
          theme === 'dark' ? buildDarkTheme() : buildLightTheme()
        ),
        setErrorLinesEffect.of({ lines: errorLines, dark: theme === 'dark' }),
      ],
    });
  }, [theme, errorLines]);

  // Yazı boyutunu canlı uygula
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: fontCompartmentRef.current.reconfigure(buildFontSizeTheme(fontSize)),
    });
  }, [fontSize]);

  // Derleme hatasından tıklanan satıra odaklan
  useEffect(() => {
    const view = viewRef.current;
    if (!view || !jumpToLineRequest) return;
    const targetLine = Math.max(1, Math.min(jumpToLineRequest.line, view.state.doc.lines));
    const lineInfo = view.state.doc.line(targetLine);
    view.dispatch({
      selection: { anchor: lineInfo.from },
      effects: EditorView.scrollIntoView(lineInfo.from, { y: 'center' }),
    });
    view.focus();
  }, [jumpToLineRequest]);

  return (
    <div
      ref={containerRef}
      aria-label="C++ kaynak kod editörü"
      className="h-full w-full overflow-hidden bg-white dark:bg-slate-900"
    />
  );
}
