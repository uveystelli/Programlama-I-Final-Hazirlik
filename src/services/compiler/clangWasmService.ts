import { resolvePublicUrl } from '@/src/services/sourceLoader';
import { parseCompilerDiagnostics } from './diagnostics';
import {
  COMPILER_LIMITS,
  type CompilerInfo,
  type CompilerPhase,
  type CompilerProvider,
  type ExecutionHooks,
  type ExecutionRequest,
  type ExecutionResult,
} from './types';

interface WorkerResultPayload {
  stdout: string;
  stderr: string;
  errors: string[];
  exitCode: number | null;
  compileMs?: number;
  runMs?: number;
  outputTruncated: boolean;
}

type WorkerOutgoingMessage =
  | { type: 'phase'; requestId: string; phase: CompilerPhase; progress?: number }
  | { type: 'compiler_ready'; requestId: string }
  | { type: 'result'; requestId: string; payload: WorkerResultPayload }
  | {
      type: 'error';
      requestId: string;
      isCompilerLoadError: boolean;
      errorMessage: string;
    };

interface ActiveExecution {
  requestId: string;
  resolve: (result: ExecutionResult) => void;
  hooks?: ExecutionHooks;
  timeoutHandle: ReturnType<typeof setTimeout> | null;
  executionTimeoutMs: number;
  compilerReady: boolean;
}

const COMPILER_INFO: CompilerInfo = {
  id: 'clang-wasm-22',
  name: 'Clang 22 (WebAssembly · Tarayıcı İçi)',
  standard: 'C++17',
  executionMode: 'browser_wasm',
  supportsInteractiveStdin: false,
  supportsPredefinedStdin: true,
  supportsHardCancel: true,
};

function byteLength(str: string): number {
  return new TextEncoder().encode(str).length;
}

/**
 * WebAssembly tabanlı gerçek Clang 22 C++17 derleyici servisi.
 * Tüm derleme ve çalıştırma işlemleri ayrı bir Web Worker üzerinde yürütülür;
 * sonsuz döngü veya kullanıcı iptali durumunda worker anında sonlandırılır.
 */
export class ClangWasmCompilerService implements CompilerProvider {
  private worker: Worker | null = null;
  private active: ActiveExecution | null = null;
  private sequence = 0;
  private lastRequestAt = 0;

  getInfo(): CompilerInfo {
    return COMPILER_INFO;
  }

  isBusy(): boolean {
    return this.active !== null;
  }

  private createWorker(): Worker {
    const worker = new Worker(new URL('./clangWorker.ts', import.meta.url), {
      type: 'module',
    });

    worker.onmessage = (event: MessageEvent<WorkerOutgoingMessage>) => {
      this.handleWorkerMessage(event.data);
    };

    worker.onerror = (event: ErrorEvent) => {
      const current = this.active;
      if (!current) {
        this.terminateWorker();
        return;
      }
      const message = event.message || 'Derleyici çalışma iş parçacığında beklenmeyen hata oluştu.';
      this.terminateWorker();
      this.finishActive({
        requestId: current.requestId,
        stdout: '',
        stderr: '',
        compileOutput: message,
        diagnostics: [],
        exitCode: null,
        outputTruncated: false,
        status: 'service_error',
        userMessage:
          'Tarayıcı içi C++ derleyicisi beklenmeyen bir hata nedeniyle durdu. Sayfayı yenilemeden tekrar deneyebilirsiniz.',
      });
    };

    return worker;
  }

  private ensureWorker(): Worker {
    if (!this.worker) {
      this.worker = this.createWorker();
    }
    return this.worker;
  }

  private terminateWorker(): void {
    if (this.worker) {
      try {
        this.worker.terminate();
      } catch {
        // ignore
      }
      this.worker = null;
    }
  }

  private clearActiveTimer(): void {
    if (this.active?.timeoutHandle) {
      clearTimeout(this.active.timeoutHandle);
      this.active.timeoutHandle = null;
    }
  }

  private finishActive(result: ExecutionResult): void {
    const current = this.active;
    if (!current || current.requestId !== result.requestId) {
      return;
    }
    this.clearActiveTimer();
    this.active = null;
    current.hooks?.onPhaseChange?.('idle');
    current.resolve(result);
  }

  private armTimeout(execution: ActiveExecution, durationMs: number, isLoadPhase: boolean): void {
    if (execution.timeoutHandle) {
      clearTimeout(execution.timeoutHandle);
    }

    execution.timeoutHandle = setTimeout(() => {
      if (this.active?.requestId !== execution.requestId) {
        return;
      }

      // Sonsuz döngü veya yanıt vermeyen WebAssembly işlemini kesin olarak sonlandır.
      this.terminateWorker();

      if (isLoadPhase) {
        this.finishActive({
          requestId: execution.requestId,
          stdout: '',
          stderr: '',
          compileOutput: '',
          diagnostics: [],
          exitCode: null,
          outputTruncated: false,
          status: 'service_error',
          userMessage:
            'C++ derleyici dosyaları zaman aşımına uğradı. İnternet bağlantınızı kontrol edip tekrar deneyin.',
        });
      } else {
        const seconds = Math.round(durationMs / 1000);
        this.finishActive({
          requestId: execution.requestId,
          stdout: '',
          stderr: '',
          compileOutput: '',
          diagnostics: [],
          exitCode: null,
          outputTruncated: false,
          status: 'timeout',
          userMessage: `Program ${seconds} saniye içinde tamamlanmadığı için otomatik olarak durduruldu. Sonsuz döngü veya eksik standart girdi (cin) olup olmadığını kontrol edin.`,
        });
      }
    }, durationMs);
  }

  private handleWorkerMessage(msg: WorkerOutgoingMessage): void {
    const current = this.active;
    if (!current || current.requestId !== msg.requestId) {
      // İptal edilmiş veya eski bir isteğin geç gelen yanıtını yoksay (yarış durumu koruması).
      return;
    }

    if (msg.type === 'phase') {
      current.hooks?.onPhaseChange?.(msg.phase, { progress: msg.progress });
      return;
    }

    if (msg.type === 'compiler_ready') {
      current.compilerReady = true;
      // Derleyici belleğe yüklendikten sonra kesin derleme+çalıştırma zaman sınırını başlat.
      this.armTimeout(current, current.executionTimeoutMs, false);
      return;
    }

    if (msg.type === 'error') {
      if (msg.isCompilerLoadError) {
        const offline = typeof navigator !== 'undefined' && !navigator.onLine;
        this.terminateWorker();
        this.finishActive({
          requestId: current.requestId,
          stdout: '',
          stderr: '',
          compileOutput: msg.errorMessage,
          diagnostics: [],
          exitCode: null,
          outputTruncated: false,
          status: 'service_error',
          userMessage: offline
            ? 'İnternet bağlantısı kesildiği için C++ derleyici dosyaları indirilemedi. Bağlantı sağlandığında tekrar deneyin.'
            : 'Tarayıcı içi C++ derleyicisi yüklenemedi. Derleyici varlık dosyaları eksik veya erişilemiyor olabilir.',
        });
        return;
      }

      // WebAssembly runtime trap (ör. sıfıra bölme, bellek taşması, abort)
      const isTrap =
        /unreachable|memory access out of bounds|divide by zero|integer overflow|abort|trap|stack overflow|call stack/i.test(
          msg.errorMessage
        );

      if (isTrap) {
        // Trap sonrası temiz WASI durumu için worker'ı yenilemeye hazır bırak
        this.terminateWorker();
        this.finishActive({
          requestId: current.requestId,
          stdout: '',
          stderr: msg.errorMessage,
          compileOutput: '',
          diagnostics: [],
          exitCode: -1,
          outputTruncated: false,
          status: 'runtime_error',
          userMessage:
            'Program çalışma sırasında kritik bir hata ile sonlandı (ör. bellek taşması, sıfıra bölme veya aşırı özyineleme).',
        });
        return;
      }

      this.finishActive({
        requestId: current.requestId,
        stdout: '',
        stderr: msg.errorMessage,
        compileOutput: '',
        diagnostics: [],
        exitCode: null,
        outputTruncated: false,
        status: 'service_error',
        userMessage: 'Kod çalıştırılırken beklenmeyen bir derleyici hatası oluştu.',
      });
      return;
    }

    if (msg.type === 'result') {
      const { stdout, stderr, errors, exitCode, compileMs, runMs, outputTruncated } = msg.payload;

      if (errors.length > 0 && exitCode === null) {
        const cleanedLines = errors.filter(
          (line) => !/^Error:\s*process exited with code \d+\.?$/i.test(line.trim())
        );
        const compileOutput = cleanedLines.join('\n') || errors.join('\n');
        const diagnostics = parseCompilerDiagnostics(cleanedLines);
        const firstError = diagnostics.find((d) => d.severity === 'error');
        const locationNote =
          firstError?.line !== undefined
            ? ` (Satır ${firstError.line}${firstError.column ? `, Sütun ${firstError.column}` : ''})`
            : '';

        this.finishActive({
          requestId: current.requestId,
          stdout: '',
          stderr: '',
          compileOutput,
          diagnostics,
          exitCode: null,
          compileTimeMs: compileMs,
          executionTimeMs: undefined,
          outputTruncated: false,
          status: 'compile_error',
          userMessage: `C++ derleme hatası oluştu${locationNote}. Hata ayrıntılarını aşağıdan inceleyebilirsiniz.`,
        });
        return;
      }

      if (exitCode !== 0 && exitCode !== null) {
        this.finishActive({
          requestId: current.requestId,
          stdout,
          stderr,
          compileOutput: '',
          diagnostics: [],
          exitCode,
          compileTimeMs: compileMs,
          executionTimeMs: runMs,
          outputTruncated,
          status: 'runtime_error',
          userMessage: `Program sıfır olmayan çıkış kodu (${exitCode}) ile sonlandı.`,
        });
        return;
      }

      this.finishActive({
        requestId: current.requestId,
        stdout,
        stderr,
        compileOutput: '',
        diagnostics: [],
        exitCode: exitCode ?? 0,
        compileTimeMs: compileMs,
        executionTimeMs: runMs,
        outputTruncated,
        status: 'success',
        userMessage: outputTruncated
          ? 'Program başarıyla tamamlandı ancak konsol çıktısı güvenlik sınırı nedeniyle kısaltıldı.'
          : 'Program başarıyla derlendi ve çalıştırıldı.',
      });
    }
  }

  async execute(request: ExecutionRequest, hooks?: ExecutionHooks): Promise<ExecutionResult> {
    const requestId = `run-${++this.sequence}`;

    if (this.active) {
      return {
        requestId,
        stdout: '',
        stderr: '',
        compileOutput: '',
        diagnostics: [],
        exitCode: null,
        outputTruncated: false,
        status: 'service_error',
        userMessage:
          'Zaten devam eden bir derleme/çalıştırma işlemi var. Önce mevcut işlemin bitmesini bekleyin veya durdurun.',
      };
    }

    const now = Date.now();
    if (now - this.lastRequestAt < COMPILER_LIMITS.MIN_REQUEST_INTERVAL_MS) {
      return {
        requestId,
        stdout: '',
        stderr: '',
        compileOutput: '',
        diagnostics: [],
        exitCode: null,
        outputTruncated: false,
        status: 'service_error',
        userMessage: 'Lütfen yeni bir çalıştırma başlatmadan önce kısa bir an bekleyin.',
      };
    }
    this.lastRequestAt = now;

    if (!request.sourceCode.trim()) {
      return {
        requestId,
        stdout: '',
        stderr: '',
        compileOutput: '',
        diagnostics: [],
        exitCode: null,
        outputTruncated: false,
        status: 'compile_error',
        userMessage: 'Derlenecek C++ kaynak kodu boş.',
      };
    }

    if (byteLength(request.sourceCode) > COMPILER_LIMITS.MAX_SOURCE_BYTES) {
      return {
        requestId,
        stdout: '',
        stderr: '',
        compileOutput: '',
        diagnostics: [],
        exitCode: null,
        outputTruncated: false,
        status: 'service_error',
        userMessage: `Kaynak kod boyutu izin verilen sınırı (${Math.round(
          COMPILER_LIMITS.MAX_SOURCE_BYTES / 1024
        )} KB) aşıyor.`,
      };
    }

    if (byteLength(request.stdin) > COMPILER_LIMITS.MAX_STDIN_BYTES) {
      return {
        requestId,
        stdout: '',
        stderr: '',
        compileOutput: '',
        diagnostics: [],
        exitCode: null,
        outputTruncated: false,
        status: 'service_error',
        userMessage: `Standart girdi boyutu izin verilen sınırı (${Math.round(
          COMPILER_LIMITS.MAX_STDIN_BYTES / 1024
        )} KB) aşıyor.`,
      };
    }

    if (typeof Worker === 'undefined' || typeof WebAssembly === 'undefined') {
      return {
        requestId,
        stdout: '',
        stderr: '',
        compileOutput: '',
        diagnostics: [],
        exitCode: null,
        outputTruncated: false,
        status: 'service_error',
        userMessage:
          'Tarayıcınız WebAssembly veya Web Worker desteklemiyor. Güncel bir tarayıcı (Chrome, Firefox, Edge veya Safari) kullanın.',
      };
    }

    const executionTimeoutMs = request.timeoutMs ?? COMPILER_LIMITS.DEFAULT_EXECUTION_TIMEOUT_MS;
    const baseUrl = resolvePublicUrl('clang/');

    return new Promise<ExecutionResult>((resolve) => {
      const execution: ActiveExecution = {
        requestId,
        resolve,
        hooks,
        timeoutHandle: null,
        executionTimeoutMs,
        compilerReady: false,
      };
      this.active = execution;

      const worker = this.ensureWorker();
      this.armTimeout(execution, COMPILER_LIMITS.COMPILER_LOAD_TIMEOUT_MS, true);

      worker.postMessage({
        type: 'execute',
        requestId,
        baseUrl,
        sourceCode: request.sourceCode,
        stdin: request.stdin,
        fileName: request.fileName || 'main.cpp',
      });
    });
  }

  cancel(requestId?: string): void {
    const current = this.active;
    if (!current) {
      return;
    }
    if (requestId && current.requestId !== requestId) {
      return;
    }

    // Çalışan WebAssembly işlemini anında ve güvenle sonlandır.
    this.terminateWorker();

    this.finishActive({
      requestId: current.requestId,
      stdout: '',
      stderr: '',
      compileOutput: '',
      diagnostics: [],
      exitCode: null,
      outputTruncated: false,
      status: 'cancelled',
      userMessage: 'Çalıştırma işlemi kullanıcı tarafından durduruldu.',
    });
  }

  dispose(): void {
    if (this.active) {
      this.cancel();
    }
    if (this.worker) {
      try {
        this.worker.postMessage({ type: 'dispose' });
      } catch {
        // ignore
      }
      this.terminateWorker();
    }
  }
}
