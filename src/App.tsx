import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { Header } from '@/src/components/Header/Header';
import { FileExplorer } from '@/src/components/FileExplorer/FileExplorer';
import { EditorToolbar } from '@/src/components/Toolbar/EditorToolbar';
import { ConsolePanel } from '@/src/components/Console/ConsolePanel';
import { useTheme } from '@/src/hooks/useTheme';
import { useHashSelection } from '@/src/hooks/useHashSelection';
import {
  clearDraft,
  examplesManifest,
  findExampleById,
  getSavedDraft,
  hasSavedDraft,
  loadOriginalExampleSource,
  saveDraft,
  SourceLoadError,
} from '@/src/services/sourceLoader';
import {
  compilerService,
  type CompilerPhase,
  type ExecutionResult,
} from '@/src/services/compiler';
import type { ExampleEntry } from '@/src/types/examples';

// Kod editörünü gerektiğinde yükleyerek ilk açılış performansını koru
const CppCodeEditor = lazy(() => import('@/src/components/CodeEditor/CppCodeEditor'));

const FONT_SIZE_STORAGE_KEY = 'prog1-editor-font-size';

function getInitialFontSize(): number {
  if (typeof window === 'undefined') return 14;
  try {
    const raw = Number(window.localStorage.getItem(FONT_SIZE_STORAGE_KEY));
    if (Number.isFinite(raw) && raw >= 12 && raw <= 22) {
      return raw;
    }
  } catch {
    // ignore
  }
  return 14;
}

function collectInitialModifiedIds(): Set<string> {
  const set = new Set<string>();
  if (typeof window === 'undefined') return set;
  for (const ex of examplesManifest.examples) {
    if (hasSavedDraft(ex.id)) {
      set.add(ex.id);
    }
  }
  return set;
}

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const { selectedId, selectExample } = useHashSelection();

  const selectedExample: ExampleEntry = useMemo(
    () => findExampleById(selectedId) ?? examplesManifest.examples[0],
    [selectedId]
  );

  const [originalCode, setOriginalCode] = useState<string>('');
  const [editorCode, setEditorCode] = useState<string>('');
  const [isLoadingFile, setIsLoadingFile] = useState<boolean>(true);
  const [fileLoadError, setFileLoadError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState<number>(0);

  const [stdinByExample, setStdinByExample] = useState<Record<string, string>>({});
  const [modifiedIds, setModifiedIds] = useState<Set<string>>(collectInitialModifiedIds);

  const [compilerPhase, setCompilerPhase] = useState<CompilerPhase>('idle');
  const [compilerProgress, setCompilerProgress] = useState<number | undefined>(undefined);
  const [executionResult, setExecutionResult] = useState<ExecutionResult | null>(null);

  const [fontSize, setFontSize] = useState<number>(getInitialFontSize);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
  const [jumpToLineRequest, setJumpToLineRequest] = useState<{
    line: number;
    token: number;
  } | null>(null);

  // Yarış durumu koruması: başka örneğe geçildiğinde eski çalıştırma sonucu ekrana yansımaz
  const activeExampleIdRef = useRef<string>(selectedExample.id);
  const runTokenRef = useRef<number>(0);
  const latestCodeRef = useRef<string>(editorCode);
  const latestStdinRef = useRef<string>('');

  activeExampleIdRef.current = selectedExample.id;
  latestCodeRef.current = editorCode;
  const currentStdin = stdinByExample[selectedExample.id] ?? '';
  latestStdinRef.current = currentStdin;

  // Seçilen örneğin .cpp kaynak dosyasını dinamik olarak yükle
  useEffect(() => {
    const controller = new AbortController();
    const targetExample = selectedExample;

    // Yeni örneğe geçilirken devam eden önceki çalıştırmayı durdur ve konsolu temizle
    if (compilerService.isBusy()) {
      compilerService.cancel();
    }
    runTokenRef.current += 1;
    setCompilerPhase('idle');
    setCompilerProgress(undefined);
    setExecutionResult(null);
    setIsLoadingFile(true);
    setFileLoadError(null);

    loadOriginalExampleSource(targetExample, controller.signal)
      .then((source) => {
        if (controller.signal.aborted || activeExampleIdRef.current !== targetExample.id) {
          return;
        }
        const savedDraft = getSavedDraft(targetExample.id);
        setOriginalCode(source);
        setEditorCode(savedDraft !== null ? savedDraft : source);
        setIsLoadingFile(false);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        const message =
          err instanceof SourceLoadError
            ? err.message
            : `"${targetExample.fileName}" kaynak dosyası yüklenemedi.`;
        setFileLoadError(message);
        setOriginalCode('');
        setEditorCode('');
        setIsLoadingFile(false);
      });

    return () => {
      controller.abort();
    };
  }, [selectedExample, reloadTick]);

  // Esc ile tam ekrandan veya mobil menüden çık
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (isFullscreen) setIsFullscreen(false);
        if (isMobileMenuOpen) setIsMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreen, isMobileMenuOpen]);

  // Sayfa kapatılırken derleyici worker kaynağını serbest bırak
  useEffect(() => {
    return () => {
      compilerService.dispose();
    };
  }, []);

  const isModified = !isLoadingFile && !fileLoadError && editorCode !== originalCode;
  const isBusy = compilerPhase !== 'idle';

  const errorLines = useMemo(() => {
    if (!executionResult || executionResult.status !== 'compile_error') return [];
    return executionResult.diagnostics
      .filter((d) => d.severity === 'error' && typeof d.line === 'number')
      .map((d) => d.line as number);
  }, [executionResult]);

  const handleSelectExample = useCallback(
    (example: ExampleEntry) => {
      if (example.id === selectedExample.id) return;
      selectExample(example.id);
    },
    [selectedExample.id, selectExample]
  );

  const handleCodeChange = useCallback(
    (nextCode: string) => {
      setEditorCode(nextCode);
      const id = activeExampleIdRef.current;
      saveDraft(id, nextCode, originalCode);
      setModifiedIds((prev) => {
        const next = new Set(prev);
        if (nextCode === originalCode) {
          next.delete(id);
        } else {
          next.add(id);
        }
        return next;
      });
    },
    [originalCode]
  );

  const handleResetOriginal = useCallback(() => {
    const id = selectedExample.id;
    clearDraft(id);
    setEditorCode(originalCode);
    setModifiedIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }, [originalCode, selectedExample.id]);

  const handleCopyCode = useCallback(async (): Promise<boolean> => {
    try {
      await navigator.clipboard.writeText(latestCodeRef.current);
      return true;
    } catch {
      return false;
    }
  }, []);

  const handleDownloadCpp = useCallback(() => {
    const blob = new Blob([latestCodeRef.current], {
      type: 'text/x-c++src;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = selectedExample.fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [selectedExample.fileName]);

  const handleChangeFontSize = useCallback((delta: number) => {
    setFontSize((prev) => {
      const next = Math.max(12, Math.min(22, prev + delta));
      try {
        window.localStorage.setItem(FONT_SIZE_STORAGE_KEY, String(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const handleRun = useCallback(async () => {
    if (isLoadingFile || fileLoadError || compilerService.isBusy()) {
      return;
    }

    const exampleIdAtStart = activeExampleIdRef.current;
    const token = ++runTokenRef.current;

    setExecutionResult(null);
    setCompilerPhase('compiling');
    setCompilerProgress(undefined);

    const result = await compilerService.execute(
      {
        sourceCode: latestCodeRef.current,
        stdin: latestStdinRef.current,
        language: 'cpp',
        standard: 'c++17',
        fileName: selectedExample.fileName,
      },
      {
        onPhaseChange: (phase, detail) => {
          if (
            runTokenRef.current !== token ||
            activeExampleIdRef.current !== exampleIdAtStart
          ) {
            return;
          }
          setCompilerPhase(phase);
          setCompilerProgress(detail?.progress);
        },
      }
    );

    // Farklı örneğe geçildiyse veya yeni istek başladıysa eski sonucu gösterme
    if (
      runTokenRef.current !== token ||
      activeExampleIdRef.current !== exampleIdAtStart
    ) {
      return;
    }

    setCompilerPhase('idle');
    setCompilerProgress(undefined);
    setExecutionResult(result);
  }, [fileLoadError, isLoadingFile, selectedExample.fileName]);

  const handleStop = useCallback(() => {
    compilerService.cancel();
  }, []);

  const handleChangeStdin = useCallback(
    (next: string) => {
      setStdinByExample((prev) => ({ ...prev, [selectedExample.id]: next }));
    },
    [selectedExample.id]
  );

  const handleJumpToLine = useCallback((line: number) => {
    setJumpToLineRequest((prev) => ({ line, token: (prev?.token ?? 0) + 1 }));
  }, []);

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {!isFullscreen && (
        <Header
          theme={theme}
          onToggleTheme={toggleTheme}
          onToggleMobileMenu={() => setIsMobileMenuOpen((prev) => !prev)}
          isMobileMenuOpen={isMobileMenuOpen}
        />
      )}

      <div className="flex min-h-0 flex-1 overflow-hidden">
        {!isFullscreen && (
          <FileExplorer
            categories={examplesManifest.categories}
            examples={examplesManifest.examples}
            selectedId={selectedExample.id}
            modifiedIds={modifiedIds}
            onSelect={handleSelectExample}
            isOpenMobile={isMobileMenuOpen}
            onCloseMobile={() => setIsMobileMenuOpen(false)}
          />
        )}

        {/* Ana çalışma alanı: Editör + Konsol */}
        <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <EditorToolbar
            example={selectedExample}
            isModified={isModified}
            isBusy={isBusy}
            isLoadingFile={isLoadingFile}
            fontSize={fontSize}
            isFullscreen={isFullscreen}
            onRun={handleRun}
            onStop={handleStop}
            onResetOriginal={handleResetOriginal}
            onCopyCode={handleCopyCode}
            onDownloadCpp={handleDownloadCpp}
            onChangeFontSize={handleChangeFontSize}
            onToggleFullscreen={() => setIsFullscreen((prev) => !prev)}
          />

          <div className="flex min-h-0 flex-1 flex-col overflow-hidden xl:flex-row">
            {/* Kod Editörü Paneli */}
            <div className="relative flex min-h-[280px] min-w-0 flex-1 flex-col border-b border-slate-200 dark:border-slate-800 xl:border-b-0 xl:border-r">
              {isLoadingFile ? (
                <div className="flex h-full items-center justify-center bg-white p-6 text-xs text-slate-500 dark:bg-slate-900 dark:text-slate-400">
                  <span>{selectedExample.fileName} yükleniyor...</span>
                </div>
              ) : fileLoadError ? (
                <div className="flex h-full flex-col items-center justify-center bg-white p-6 text-center dark:bg-slate-900">
                  <AlertCircle className="h-7 w-7 text-red-600 dark:text-red-400" />
                  <p className="mt-3 max-w-md text-sm font-medium text-slate-900 dark:text-slate-100">
                    Kaynak kod yüklenemedi
                  </p>
                  <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {fileLoadError}
                  </p>
                  <button
                    type="button"
                    onClick={() => setReloadTick((t) => t + 1)}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Tekrar Dene</span>
                  </button>
                </div>
              ) : (
                <Suspense
                  fallback={
                    <div className="flex h-full items-center justify-center bg-white p-6 text-xs text-slate-500 dark:bg-slate-900 dark:text-slate-400">
                      Kod editörü hazırlanıyor...
                    </div>
                  }
                >
                  <CppCodeEditor
                    documentKey={selectedExample.id}
                    value={editorCode}
                    theme={theme}
                    fontSize={fontSize}
                    errorLines={errorLines}
                    jumpToLineRequest={jumpToLineRequest}
                    onChange={handleCodeChange}
                    onRunShortcut={handleRun}
                  />
                </Suspense>
              )}
            </div>

            {/* Konsol & Standart Girdi Paneli */}
            {!isFullscreen && (
              <div className="h-[42%] min-h-[240px] shrink-0 overflow-hidden xl:h-full xl:w-[420px] 2xl:w-[460px]">
                <ConsolePanel
                  stdin={currentStdin}
                  onChangeStdin={handleChangeStdin}
                  usesStdinHint={selectedExample.usesStdin}
                  phase={compilerPhase}
                  loadProgress={compilerProgress}
                  result={executionResult}
                  onClearOutput={() => setExecutionResult(null)}
                  onJumpToLine={handleJumpToLine}
                />
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
