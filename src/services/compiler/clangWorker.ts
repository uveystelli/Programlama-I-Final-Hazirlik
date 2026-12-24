/// <reference lib="webworker" />
import { createCompiler } from '@live-codes/clang-wasm';
import { COMPILER_LIMITS } from './types';
import { truncateOutput } from './diagnostics';

interface WorkerExecuteMessage {
  type: 'execute';
  requestId: string;
  baseUrl: string;
  sourceCode: string;
  stdin: string;
  fileName: string;
}

interface WorkerDisposeMessage {
  type: 'dispose';
}

type IncomingMessage = WorkerExecuteMessage | WorkerDisposeMessage;

type ClangCompilerInstance = Awaited<ReturnType<typeof createCompiler>>;

let cachedCompiler: ClangCompilerInstance | null = null;
let cachedBaseUrl: string | null = null;

function sanitizeFileName(raw: string): string {
  const base = raw.split(/[\\/]/).pop() || 'main.cpp';
  const cleaned = base.replace(/[^A-Za-z0-9._-]/g, '_');
  return cleaned.endsWith('.cpp') ? cleaned : 'main.cpp';
}

function postPhase(
  requestId: string,
  phase: 'loading_compiler' | 'compiling' | 'running',
  progress?: number
) {
  self.postMessage({ type: 'phase', requestId, phase, progress });
}

async function ensureCompiler(requestId: string, baseUrl: string): Promise<ClangCompilerInstance> {
  if (cachedCompiler && cachedBaseUrl === baseUrl) {
    return cachedCompiler;
  }

  if (cachedCompiler) {
    try {
      cachedCompiler.dispose();
    } catch {
      // ignore dispose errors on reload
    }
    cachedCompiler = null;
    cachedBaseUrl = null;
  }

  postPhase(requestId, 'loading_compiler', 0);

  const compiler = await createCompiler('cpp', {
    baseUrl,
    std: 'gnu++17',
    onProgress: (value: number) => {
      const pct = Math.max(0, Math.min(100, Math.round(value * 100)));
      postPhase(requestId, 'loading_compiler', pct);
    },
  });

  cachedCompiler = compiler;
  cachedBaseUrl = baseUrl;
  return compiler;
}

self.onmessage = async (event: MessageEvent<IncomingMessage>) => {
  const msg = event.data;

  if (msg.type === 'dispose') {
    if (cachedCompiler) {
      try {
        cachedCompiler.dispose();
      } catch {
        // ignore
      }
      cachedCompiler = null;
      cachedBaseUrl = null;
    }
    return;
  }

  if (msg.type !== 'execute') {
    return;
  }

  const { requestId, baseUrl, sourceCode, stdin, fileName } = msg;

  try {
    const compiler = await ensureCompiler(requestId, baseUrl);

    // Derleyici bellekte hazır; derleme ve çalıştırma zamanlayıcısını başlatmak üzere bildir.
    self.postMessage({ type: 'compiler_ready', requestId });
    postPhase(requestId, 'compiling');

    const safeFileName = sanitizeFileName(fileName);
    const result = await compiler.run(sourceCode, stdin, {
      fileName: safeFileName,
      compileArgs: ['-std=c++17'],
    });

    const stdoutRes = truncateOutput(result.stdout ?? '', COMPILER_LIMITS.MAX_OUTPUT_CHARS);
    const stderrRes = truncateOutput(result.stderr ?? '', COMPILER_LIMITS.MAX_OUTPUT_CHARS);
    const errorLines = Array.isArray(result.errors) ? result.errors : [];

    self.postMessage({
      type: 'result',
      requestId,
      payload: {
        stdout: stdoutRes.value,
        stderr: stderrRes.value,
        errors: errorLines,
        exitCode: typeof result.exitCode === 'number' ? result.exitCode : null,
        compileMs: typeof result.compileMs === 'number' ? result.compileMs : undefined,
        runMs: typeof result.runMs === 'number' ? result.runMs : undefined,
        outputTruncated: stdoutRes.truncated || stderrRes.truncated,
      },
    });
  } catch (err) {
    const rawMessage = err instanceof Error ? err.message : String(err);
    const isCompilerLoadError = !cachedCompiler;

    self.postMessage({
      type: 'error',
      requestId,
      isCompilerLoadError,
      errorMessage: rawMessage,
    });
  }
};
