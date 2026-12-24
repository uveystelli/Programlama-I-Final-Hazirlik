import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  Square,
} from 'lucide-react';
import type { ExampleEntry } from '@/src/types/examples';

interface EditorToolbarProps {
  example: ExampleEntry;
  isModified: boolean;
  isBusy: boolean;
  isLoadingFile: boolean;
  fontSize: number;
  isFullscreen: boolean;
  onRun: () => void;
  onStop: () => void;
  onResetOriginal: () => void;
  onCopyCode: () => Promise<boolean>;
  onDownloadCpp: () => void;
  onChangeFontSize: (delta: number) => void;
  onToggleFullscreen: () => void;
}

export function EditorToolbar({
  example,
  isModified,
  isBusy,
  isLoadingFile,
  fontSize,
  isFullscreen,
  onRun,
  onStop,
  onResetOriginal,
  onCopyCode,
  onDownloadCpp,
  onChangeFontSize,
  onToggleFullscreen,
}: EditorToolbarProps) {
  const [copied, setCopied] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleCopy = async () => {
    const ok = await onCopyCode();
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleResetClick = () => {
    if (!isModified) return;
    setConfirmReset(true);
  };

  const handleConfirmReset = () => {
    setConfirmReset(false);
    onResetOriginal();
  };

  return (
    <div className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
        {/* Seçili dosya bilgisi */}
        <div className="flex min-w-0 items-center gap-2">
          <span
            className="truncate font-mono text-xs font-semibold text-slate-900 dark:text-slate-100"
            title={example.fileName}
          >
            {example.fileName}
          </span>
          <span
            aria-hidden="true"
            className="hidden text-slate-300 dark:text-slate-700 sm:inline"
          >
            ·
          </span>
          <span className="hidden whitespace-nowrap text-xs text-slate-500 dark:text-slate-400 sm:inline">
            {example.categoryLabel}
          </span>
          {isModified && (
            <>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                ·
              </span>
              <span className="whitespace-nowrap text-xs font-medium text-amber-700 dark:text-amber-400">
                Değiştirildi
              </span>
            </>
          )}
        </div>

        {/* İşlem düğmeleri */}
        <div className="flex flex-wrap items-center gap-1.5">
          {!isBusy ? (
            <button
              type="button"
              onClick={onRun}
              disabled={isLoadingFile}
              title="Kodu derle ve çalıştır (Ctrl + Enter)"
              className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-md bg-blue-600 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>Çalıştır</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onStop}
              title="Çalışan programı durdur"
              className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-md bg-red-600 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-red-600"
            >
              <Square className="h-3 w-3 fill-current" />
              <span>Durdur</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleResetClick}
            disabled={!isModified || isLoadingFile}
            title="Öğrenci değişikliklerini silip orijinal kaynak koda dön"
            className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-700 dark:hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Orijinal Koda Dön</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            disabled={isLoadingFile}
            title="Editördeki kodu panoya kopyala"
            className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-700 dark:hover:text-white"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span className="hidden sm:inline">Kopyalandı</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Kopyala</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onDownloadCpp}
            disabled={isLoadingFile}
            title="Mevcut kodu .cpp dosyası olarak indir"
            className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-700 dark:hover:text-white"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden md:inline">.cpp İndir</span>
          </button>

          {/* Yazı boyutu kontrolleri */}
          <div
            role="group"
            aria-label="Editör yazı boyutu"
            className="hidden items-center rounded-md border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/80 sm:inline-flex"
          >
            <button
              type="button"
              onClick={() => onChangeFontSize(-1)}
              disabled={fontSize <= 12}
              aria-label="Yazı boyutunu küçült"
              title="Yazı boyutunu küçült"
              className="inline-flex h-8 w-7 items-center justify-center text-xs font-medium text-slate-700 transition-colors hover:bg-slate-200/70 disabled:opacity-35 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              A-
            </button>
            <span className="w-7 text-center font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
              {fontSize}
            </span>
            <button
              type="button"
              onClick={() => onChangeFontSize(1)}
              disabled={fontSize >= 22}
              aria-label="Yazı boyutunu büyüt"
              title="Yazı boyutunu büyüt"
              className="inline-flex h-8 w-7 items-center justify-center text-xs font-medium text-slate-700 transition-colors hover:bg-slate-200/70 disabled:opacity-35 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              A+
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleFullscreen}
            aria-label={isFullscreen ? 'Tam ekrandan çık' : 'Editörü tam ekran yap'}
            title={isFullscreen ? 'Tam ekrandan çık (Esc)' : 'Tam ekran editör'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-blue-600 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-700 dark:hover:text-white"
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Orijinal koda dönme onay şeridi */}
      {confirmReset && (
        <div
          role="alertdialog"
          aria-label="Orijinal koda dönme onayı"
          className="flex flex-wrap items-center justify-between gap-2 border-t border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-100"
        >
          <span>
            <strong>{example.fileName}</strong> üzerinde yaptığınız değişiklikler silinip orijinal ders koduna dönülecek. Onaylıyor musunuz?
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleConfirmReset}
              className="rounded-md bg-amber-700 px-3 py-1 font-medium text-white hover:bg-amber-800 dark:bg-amber-600 dark:hover:bg-amber-500"
            >
              Evet, Sıfırla
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="rounded-md border border-amber-300 bg-white px-3 py-1 font-medium text-amber-950 hover:bg-amber-100 dark:border-amber-800 dark:bg-slate-900 dark:text-amber-100 dark:hover:bg-slate-800"
            >
              Vazgeç
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
