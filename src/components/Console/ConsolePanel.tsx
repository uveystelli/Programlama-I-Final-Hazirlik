import { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Loader2,
  Terminal,
  Trash2,
  XCircle,
} from 'lucide-react';
import type { CompilerPhase, ExecutionResult } from '@/src/services/compiler';

interface ConsolePanelProps {
  stdin: string;
  onChangeStdin: (next: string) => void;
  usesStdinHint: boolean;
  phase: CompilerPhase;
  loadProgress?: number;
  result: ExecutionResult | null;
  onClearOutput: () => void;
  onJumpToLine: (line: number) => void;
}

interface StatusPresentation {
  label: string;
  toneClass: string;
  icon: 'idle' | 'loading' | 'success' | 'error' | 'warning' | 'cancelled';
}

function getStatusPresentation(
  phase: CompilerPhase,
  loadProgress: number | undefined,
  result: ExecutionResult | null
): StatusPresentation {
  if (phase === 'loading_compiler') {
    const pct =
      typeof loadProgress === 'number' && loadProgress > 0 ? ` (%${loadProgress})` : '';
    return {
      label: `Derleyici hazırlanıyor${pct}`,
      toneClass: 'text-blue-700 dark:text-blue-300',
      icon: 'loading',
    };
  }
  if (phase === 'compiling') {
    return {
      label: 'Derleniyor ve çalıştırılıyor...',
      toneClass: 'text-blue-700 dark:text-blue-300',
      icon: 'loading',
    };
  }
  if (phase === 'running') {
    return {
      label: 'Çalıştırılıyor...',
      toneClass: 'text-blue-700 dark:text-blue-300',
      icon: 'loading',
    };
  }

  if (!result) {
    return {
      label: 'Çalıştırmaya hazır',
      toneClass: 'text-slate-500 dark:text-slate-400',
      icon: 'idle',
    };
  }

  switch (result.status) {
    case 'success':
      return {
        label: 'Başarıyla tamamlandı',
        toneClass: 'text-emerald-700 dark:text-emerald-400',
        icon: 'success',
      };
    case 'compile_error':
      return {
        label: 'Derleme hatası',
        toneClass: 'text-red-700 dark:text-red-400',
        icon: 'error',
      };
    case 'runtime_error':
      return {
        label: 'Çalışma zamanı hatası',
        toneClass: 'text-red-700 dark:text-red-400',
        icon: 'error',
      };
    case 'timeout':
      return {
        label: 'Zaman aşımı',
        toneClass: 'text-amber-700 dark:text-amber-400',
        icon: 'warning',
      };
    case 'cancelled':
      return {
        label: 'İşlem iptal edildi',
        toneClass: 'text-slate-600 dark:text-slate-300',
        icon: 'cancelled',
      };
    case 'service_error':
      return {
        label: 'Derleme servisine ulaşılamıyor',
        toneClass: 'text-red-700 dark:text-red-400',
        icon: 'error',
      };
  }
}

function StatusIcon({ kind }: { kind: StatusPresentation['icon'] }) {
  switch (kind) {
    case 'loading':
      return <Loader2 className="h-3.5 w-3.5 animate-spin" />;
    case 'success':
      return <CheckCircle2 className="h-3.5 w-3.5" />;
    case 'error':
      return <XCircle className="h-3.5 w-3.5" />;
    case 'warning':
      return <Clock className="h-3.5 w-3.5" />;
    case 'cancelled':
      return <AlertTriangle className="h-3.5 w-3.5" />;
    default:
      return <Terminal className="h-3.5 w-3.5" />;
  }
}

export function ConsolePanel({
  stdin,
  onChangeStdin,
  usesStdinHint,
  phase,
  loadProgress,
  result,
  onClearOutput,
  onJumpToLine,
}: ConsolePanelProps) {
  const [copiedOutput, setCopiedOutput] = useState(false);

  const status = getStatusPresentation(phase, loadProgress, result);

  const combinedCopyText = result
    ? [
        result.compileOutput && `[Derleme Çıktısı]\n${result.compileOutput}`,
        result.stdout && result.stdout,
        result.stderr && `[Hata Çıktısı]\n${result.stderr}`,
      ]
        .filter(Boolean)
        .join('\n')
    : '';

  const handleCopyOutput = async () => {
    if (!combinedCopyText) return;
    try {
      await navigator.clipboard.writeText(combinedCopyText);
      setCopiedOutput(true);
      window.setTimeout(() => setCopiedOutput(false), 1800);
    } catch {
      // Clipboard API erişilemiyorsa sessiz geç
    }
  };

  return (
    <section
      aria-label="Standart girdi ve konsol paneli"
      className="flex h-full min-h-0 flex-col bg-slate-50 dark:bg-slate-950"
    >
      {/* Standart Girdi (stdin) Bölümü */}
      <div className="flex shrink-0 flex-col border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-3 py-2 dark:border-slate-800/80">
          <div className="flex min-w-0 items-center gap-2">
            <label
              htmlFor="cpp-stdin-input"
              className="text-xs font-semibold text-slate-800 dark:text-slate-200"
            >
              Standart Girdi (stdin)
            </label>
            {usesStdinHint && (
              <span className="truncate text-[11px] font-medium text-blue-700 dark:text-blue-400">
                Bu örnek cin ile girdi okuyor
              </span>
            )}
          </div>
          {stdin.length > 0 && (
            <button
              type="button"
              onClick={() => onChangeStdin('')}
              className="text-[11px] font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            >
              Temizle
            </button>
          )}
        </div>

        <div className="p-2.5">
          <textarea
            id="cpp-stdin-input"
            value={stdin}
            onChange={(e) => onChangeStdin(e.target.value)}
            rows={3}
            spellCheck={false}
            placeholder={'Program cin ile veri okuyorsa değerleri çalıştırmadan önce buraya yazın.\nÖrnek:\n10\n20\n30'}
            className="w-full resize-y rounded-md border border-slate-200 bg-slate-50 px-2.5 py-2 font-mono text-xs leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500"
          />
          <p className="mt-1.5 text-[11px] leading-normal text-slate-500 dark:text-slate-400">
            Not: Tarayıcı derleyicisi etkileşimli terminal yerine çalıştırmadan önce bu alana girilen verileri <code className="font-mono text-slate-700 dark:text-slate-300">cin</code> akışına aktarır.
          </p>
        </div>
      </div>

      {/* Konsol Çıktısı Bölümü */}
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900">
          <div className={`flex min-w-0 items-center gap-1.5 text-xs font-semibold ${status.toneClass}`}>
            <StatusIcon kind={status.icon} />
            <span className="truncate">{status.label}</span>
          </div>

          <div className="flex items-center gap-2">
            {result && phase === 'idle' && (
              <div className="hidden items-center gap-2 font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400 sm:flex">
                {typeof result.compileTimeMs === 'number' && (
                  <span>Derleme: {result.compileTimeMs} ms</span>
                )}
                {typeof result.executionTimeMs === 'number' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Çalışma: {result.executionTimeMs} ms</span>
                  </>
                )}
                {result.exitCode !== null && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Çıkış: {result.exitCode}</span>
                  </>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={handleCopyOutput}
              disabled={!combinedCopyText}
              title="Konsol çıktısını kopyala"
              className="inline-flex h-7 items-center gap-1 rounded border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
            >
              {copiedOutput ? (
                <>
                  <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                  <span>Kopyalandı</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  <span>Kopyala</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClearOutput}
              disabled={!result && phase === 'idle'}
              title="Konsol çıktısını temizle"
              className="inline-flex h-7 items-center gap-1 rounded border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
            >
              <Trash2 className="h-3 w-3" />
              <span>Temizle</span>
            </button>
          </div>
        </div>

        {/* Çıktı gövdesi (Düz metin; HTML olarak asla yorumlanmaz) */}
        <div
          role="region"
          aria-live="polite"
          aria-label="Program çıktısı"
          className="min-h-0 flex-1 overflow-y-auto p-3"
        >
          {phase === 'loading_compiler' && (
            <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
              <p>
                Clang 22 WebAssembly C++17 derleyicisi tarayıcınıza indiriliyor. İlk çalıştırmada ~28 MB derleyici dosyası önbelleğe alınır; sonraki çalıştırmalar çok daha hızlı tamamlanır.
              </p>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="h-full bg-blue-600 transition-all duration-150 dark:bg-blue-500"
                  style={{ width: `${Math.max(4, loadProgress ?? 4)}%` }}
                />
              </div>
            </div>
          )}

          {phase === 'compiling' && (
            <p className="text-xs text-slate-600 dark:text-slate-300">
              C++17 kaynak kodu gerçek Clang derleyicisiyle derleniyor ve çalıştırılıyor...
            </p>
          )}

          {phase === 'idle' && !result && (
            <div className="space-y-1.5 text-xs text-slate-500 dark:text-slate-400">
              <p>
                Programı derleyip çalıştırmak için yukarıdaki <strong className="font-semibold text-slate-700 dark:text-slate-200">Çalıştır</strong> düğmesine basın veya editörde <kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[11px] text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">Ctrl+Enter</kbd> kısayolunu kullanın.
              </p>
              <p>
                Derleme ve çalıştırma işlemleri doğrudan tarayıcınızda (Clang 22 WebAssembly, C++17) gerçekleştirilir.
              </p>
            </div>
          )}

          {phase === 'idle' && result && (
            <div className="space-y-3">
              {/* Durum özeti (başarı dışındaki durumlarda veya çıktı kırpıldığında açıklayıcı mesaj) */}
              {(result.status !== 'success' || result.outputTruncated) && (
                <div
                  className={`flex items-start gap-2 rounded-md border p-2.5 text-xs leading-relaxed ${
                    result.status === 'timeout' || result.outputTruncated
                      ? 'border-amber-200 bg-amber-50 text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-100'
                      : result.status === 'cancelled'
                        ? 'border-slate-200 bg-slate-100 text-slate-800 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200'
                        : 'border-red-200 bg-red-50 text-red-950 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-100'
                  }`}
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{result.userMessage}</span>
                </div>
              )}

              {/* Ayrıştırılmış derleme hata satır bağlantıları */}
              {result.diagnostics.length > 0 && (
                <div className="space-y-1">
                  <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                    Hata Konumları
                  </div>
                  <ul className="space-y-1">
                    {result.diagnostics
                      .filter((d) => d.severity === 'error' || d.severity === 'warning')
                      .map((diag, idx) => (
                        <li key={`${diag.line ?? 'x'}-${idx}`} className="text-xs">
                          {typeof diag.line === 'number' ? (
                            <button
                              type="button"
                              onClick={() => onJumpToLine(diag.line!)}
                              className="inline-flex items-baseline gap-2 text-left hover:underline"
                            >
                              <span className="shrink-0 font-mono text-[11px] font-semibold text-red-700 dark:text-red-400">
                                Satır {diag.line}
                                {diag.column ? `:${diag.column}` : ''}
                              </span>
                              <span className="text-slate-800 dark:text-slate-200">
                                {diag.message}
                              </span>
                            </button>
                          ) : (
                            <span className="text-slate-800 dark:text-slate-200">
                              {diag.message}
                            </span>
                          )}
                        </li>
                      ))}
                  </ul>
                </div>
              )}

              {/* Ham derleyici çıktısı */}
              {result.compileOutput && (
                <div className="space-y-1">
                  <div className="text-[11px] font-semibold text-red-700 dark:text-red-400">
                    Derleyici Çıktısı
                  </div>
                  <pre className="overflow-x-auto whitespace-pre-wrap break-words rounded-md border border-red-200 bg-white p-2.5 font-mono text-xs leading-relaxed text-red-900 dark:border-red-900/60 dark:bg-slate-900 dark:text-red-200">
                    {result.compileOutput}
                  </pre>
                </div>
              )}

              {/* Standart Çıktı (stdout) */}
              {(result.status === 'success' || result.stdout.length > 0) && (
                <div className="space-y-1">
                  <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                    Standart Çıktı (stdout)
                  </div>
                  {result.stdout.length > 0 ? (
                    <pre className="overflow-x-auto whitespace-pre rounded-md border border-slate-200 bg-white p-2.5 font-mono text-xs leading-relaxed text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100">
                      {result.stdout}
                    </pre>
                  ) : (
                    <p className="rounded-md border border-slate-200 bg-white px-2.5 py-2 text-xs italic text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                      Program standart çıktı üretmeden sonlandı.
                    </p>
                  )}
                </div>
              )}

              {/* Hata Çıktısı (stderr) */}
              {result.stderr.length > 0 && (
                <div className="space-y-1">
                  <div className="text-[11px] font-semibold text-red-700 dark:text-red-400">
                    Hata Çıktısı (stderr)
                  </div>
                  <pre className="overflow-x-auto whitespace-pre-wrap break-words rounded-md border border-red-200 bg-white p-2.5 font-mono text-xs leading-relaxed text-red-900 dark:border-red-900/60 dark:bg-slate-900 dark:text-red-200">
                    {result.stderr}
                  </pre>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
