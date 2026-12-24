export type ExecutionStatus =
  | 'success'
  | 'compile_error'
  | 'runtime_error'
  | 'timeout'
  | 'cancelled'
  | 'service_error';

export type CompilerPhase =
  | 'idle'
  | 'loading_compiler'
  | 'compiling'
  | 'running';

export interface CompilerDiagnostic {
  file?: string;
  line?: number;
  column?: number;
  severity: 'error' | 'warning' | 'note';
  message: string;
  raw: string;
}

export interface ExecutionRequest {
  sourceCode: string;
  stdin: string;
  language: 'cpp';
  standard: 'c++17';
  fileName?: string;
  timeoutMs?: number;
}

export interface ExecutionResult {
  requestId: string;
  stdout: string;
  stderr: string;
  compileOutput: string;
  diagnostics: CompilerDiagnostic[];
  exitCode: number | null;
  compileTimeMs?: number;
  executionTimeMs?: number;
  outputTruncated: boolean;
  status: ExecutionStatus;
  userMessage: string;
}

export interface ExecutionHooks {
  onPhaseChange?: (phase: CompilerPhase, detail?: { progress?: number }) => void;
}

export interface CompilerInfo {
  id: string;
  name: string;
  standard: string;
  executionMode: 'browser_wasm';
  supportsInteractiveStdin: false;
  supportsPredefinedStdin: true;
  supportsHardCancel: true;
}

export interface CompilerProvider {
  getInfo(): CompilerInfo;
  isBusy(): boolean;
  execute(request: ExecutionRequest, hooks?: ExecutionHooks): Promise<ExecutionResult>;
  cancel(requestId?: string): void;
  dispose(): void;
}

export const COMPILER_LIMITS = {
  MAX_SOURCE_BYTES: 128 * 1024, // 128 KB
  MAX_STDIN_BYTES: 64 * 1024, // 64 KB
  MAX_OUTPUT_CHARS: 65_536, // 64 KB güvenli konsol çıktısı sınırı
  DEFAULT_EXECUTION_TIMEOUT_MS: 12_000, // Derleme + çalışma zaman aşımı (derleyici hazır olduktan sonra)
  COMPILER_LOAD_TIMEOUT_MS: 60_000, // İlk WebAssembly varlık indirme zaman aşımı
  MIN_REQUEST_INTERVAL_MS: 250, // Hızlı art arda tetikleme koruması
} as const;
