import { useCallback, useEffect, useState } from 'react';
import { examplesManifest, findExampleById } from '@/src/services/sourceLoader';

const HASH_PREFIX = '#ornek=';

function readExampleIdFromHash(): string {
  const fallback = examplesManifest.examples[0]?.id ?? '';
  if (typeof window === 'undefined') return fallback;

  const rawHash = window.location.hash || '';
  if (rawHash.startsWith(HASH_PREFIX)) {
    const decoded = decodeURIComponent(rawHash.slice(HASH_PREFIX.length));
    if (findExampleById(decoded)) {
      return decoded;
    }
  }
  return fallback;
}

/**
 * GitHub Pages uyumlu hash tabanlı örnek seçimi.
 * Sayfa yenilendiğinde veya bağlantı paylaşıldığında 404 hatası oluşmaz.
 */
export function useHashSelection() {
  const [selectedId, setSelectedIdState] = useState<string>(readExampleIdFromHash);

  useEffect(() => {
    const onHashChange = () => {
      const next = readExampleIdFromHash();
      setSelectedIdState(next);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const selectExample = useCallback((exampleId: string) => {
    if (!findExampleById(exampleId)) return;
    setSelectedIdState(exampleId);
    const targetHash = `${HASH_PREFIX}${encodeURIComponent(exampleId)}`;
    if (window.location.hash !== targetHash) {
      window.history.replaceState(null, '', targetHash);
    }
  }, []);

  return { selectedId, selectExample };
}
