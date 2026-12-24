import manifestRaw from '@/src/data/examples-manifest.json';
import type { ExampleEntry, ExamplesManifest } from '@/src/types/examples';

export const examplesManifest: ExamplesManifest = manifestRaw as ExamplesManifest;

const DRAFT_STORAGE_PREFIX = 'prog1-cpp-draft-v1:';
const originalSourceCache = new Map<string, string>();

/**
 * GitHub Pages alt dizinini (import.meta.env.BASE_URL) dikkate alarak
 * statik dosya URL'sini güvenli biçimde üretir.
 */
export function resolvePublicUrl(relativePath: string): string {
  const cleanRel = relativePath.replace(/^\/+/, '');
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return new URL(`${normalizedBase}${cleanRel}`, window.location.href).toString();
}

export class SourceLoadError extends Error {
  readonly code: 'not_found' | 'offline' | 'network_error' | 'invalid_content';

  constructor(
    message: string,
    code: 'not_found' | 'offline' | 'network_error' | 'invalid_content'
  ) {
    super(message);
    this.name = 'SourceLoadError';
    this.code = code;
  }
}

/**
 * Seçilen C++ örneğinin orijinal kaynak kodunu ayrı .cpp dosyasından yükler.
 * Orijinal kod bellek önbelleğinde salt-okunur olarak saklanır.
 */
export async function loadOriginalExampleSource(
  example: ExampleEntry,
  signal?: AbortSignal
): Promise<string> {
  const cached = originalSourceCache.get(example.id);
  if (cached !== undefined) {
    return cached;
  }

  const url = resolvePublicUrl(example.path);

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'GET',
      cache: 'no-cache',
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      throw new SourceLoadError(
        `İnternet bağlantısı kesildi. "${example.fileName}" kaynak dosyası yüklenemedi.`,
        'offline'
      );
    }
    throw new SourceLoadError(
      `"${example.fileName}" kaynak dosyası sunucudan alınamadı. Bağlantınızı kontrol edip tekrar deneyin.`,
      'network_error'
    );
  }

  if (!response.ok) {
    if (response.status === 404) {
      throw new SourceLoadError(
        `Kaynak dosya bulunamadı (${example.path}). Dosya depodan taşınmış veya silinmiş olabilir.`,
        'not_found'
      );
    }
    throw new SourceLoadError(
      `"${example.fileName}" dosyası yüklenirken hata oluştu (HTTP ${response.status}).`,
      'network_error'
    );
  }

  const text = await response.text();
  // GitHub Pages veya SPA fallback yanlışlıkla HTML döndürürse bunu yakala
  if (/^\s*<!doctype\s+html|^\s*<html[\s>]/i.test(text)) {
    throw new SourceLoadError(
      `Kaynak dosya bulunamadı (${example.path}). Beklenen C++ dosyası yerine HTML yanıtı alındı.`,
      'invalid_content'
    );
  }

  originalSourceCache.set(example.id, text);
  return text;
}

/**
 * Öğrencinin yaptığı düzenlemeleri orijinal dosyadan ayrı olarak tarayıcıda saklar.
 */
export function getSavedDraft(exampleId: string): string | null {
  try {
    return window.localStorage.getItem(`${DRAFT_STORAGE_PREFIX}${exampleId}`);
  } catch {
    return null;
  }
}

export function saveDraft(exampleId: string, code: string, originalCode: string): void {
  try {
    const key = `${DRAFT_STORAGE_PREFIX}${exampleId}`;
    if (code === originalCode) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, code);
    }
  } catch {
    // localStorage doluysa veya gizli sekmede kısıtlıysa sessizce devam et
  }
}

export function clearDraft(exampleId: string): void {
  try {
    window.localStorage.removeItem(`${DRAFT_STORAGE_PREFIX}${exampleId}`);
  } catch {
    // ignore
  }
}

export function hasSavedDraft(exampleId: string): boolean {
  return getSavedDraft(exampleId) !== null;
}

export function findExampleById(id: string | null | undefined): ExampleEntry | undefined {
  if (!id) return undefined;
  return examplesManifest.examples.find((ex) => ex.id === id);
}
