import type { CompilerDiagnostic } from './types';

const DIAGNOSTIC_REGEX =
  /^([^:\s][^:]*):(\d+):(\d+):\s*(fatal error|error|warning|note):\s*(.+)$/i;

/**
 * Clang derleyici hata/uyarı satırlarından dosya, satır, sütun ve mesaj bilgilerini ayrıştırır.
 */
export function parseCompilerDiagnostics(lines: string[]): CompilerDiagnostic[] {
  const parsed: CompilerDiagnostic[] = [];

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    const match = trimmed.match(DIAGNOSTIC_REGEX);
    if (match) {
      const [, file, lineStr, colStr, rawSeverity, message] = match;
      const sevLower = rawSeverity.toLowerCase();
      const severity: CompilerDiagnostic['severity'] =
        sevLower === 'warning'
          ? 'warning'
          : sevLower === 'note'
            ? 'note'
            : 'error';

      parsed.push({
        file,
        line: Number.parseInt(lineStr, 10),
        column: Number.parseInt(colStr, 10),
        severity,
        message: message.trim(),
        raw: rawLine,
      });
    }
  }

  return parsed;
}

/**
 * Aşırı uzun program çıktısını güvenli karakter sınırında keser.
 */
export function truncateOutput(
  text: string,
  maxChars: number
): { value: string; truncated: boolean } {
  if (text.length <= maxChars) {
    return { value: text, truncated: false };
  }
  return {
    value: text.slice(0, maxChars),
    truncated: true,
  };
}
