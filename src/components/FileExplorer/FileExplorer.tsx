import { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Search,
  X,
} from 'lucide-react';
import { courseConfig, getGitHubRepoUrl } from '@/src/data/courseConfig';
import type { ExampleCategory, ExampleEntry } from '@/src/types/examples';

interface FileExplorerProps {
  categories: ExampleCategory[];
  examples: ExampleEntry[];
  selectedId: string;
  modifiedIds: Set<string>;
  onSelect: (example: ExampleEntry) => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

function normalizeTurkishSearch(text: string): string {
  return text.toLocaleLowerCase('tr-TR').trim();
}

export function FileExplorer({
  categories,
  examples,
  selectedId,
  modifiedIds,
  onSelect,
  isOpenMobile,
  onCloseMobile,
}: FileExplorerProps) {
  const [query, setQuery] = useState('');
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const githubRepoUrl = getGitHubRepoUrl(courseConfig);

  const grouped = useMemo(() => {
    const q = normalizeTurkishSearch(query);
    return categories.map((category) => {
      const items = examples.filter((ex) => {
        if (ex.category !== category.id) return false;
        if (!q) return true;
        return (
          normalizeTurkishSearch(ex.fileName).includes(q) ||
          normalizeTurkishSearch(ex.title).includes(q) ||
          normalizeTurkishSearch(ex.number).includes(q)
        );
      });
      return { category, items };
    });
  }, [categories, examples, query]);

  const totalVisible = useMemo(
    () => grouped.reduce((sum, g) => sum + g.items.length, 0),
    [grouped]
  );

  const toggleCategory = (id: string) => {
    setCollapsed((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSelectItem = (example: ExampleEntry) => {
    onSelect(example);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white dark:bg-slate-900">
      {/* Başlık ve arama kutusu */}
      <div className="border-b border-slate-200 p-3 dark:border-slate-800">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
            Kaynak Dosyalar
          </span>
          <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {query ? `${totalVisible} / ${examples.length}` : `${examples.length} dosya`}
          </span>
        </div>

        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Dosya adı veya numara ara..."
            aria-label="Kaynak dosyalarda ara"
            className="h-9 w-full rounded-md border border-slate-200 bg-slate-50 pl-8 pr-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-blue-500 dark:focus:bg-slate-900"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Aramayı temizle"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Kategori listesi */}
      <nav
        aria-label="C++ örnek dosyaları"
        className="flex-1 overflow-y-auto px-2 py-2"
      >
        {totalVisible === 0 ? (
          <div className="px-3 py-8 text-center">
            <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Aramanızla eşleşen dosya bulunamadı.
            </p>
            <button
              type="button"
              onClick={() => setQuery('')}
              className="mt-2 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
            >
              Aramayı temizle
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {grouped.map(({ category, items }) => {
              if (query && items.length === 0) return null;
              const isCollapsed = !query && Boolean(collapsed[category.id]);

              return (
                <section key={category.id} aria-label={category.label}>
                  <button
                    type="button"
                    onClick={() => toggleCategory(category.id)}
                    aria-expanded={!isCollapsed}
                    className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-blue-600 dark:hover:bg-slate-800/70"
                  >
                    <span className="flex min-w-0 items-center gap-1.5">
                      {isCollapsed ? (
                        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      )}
                      <span className="truncate text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {category.label}
                      </span>
                    </span>
                    <span className="ml-2 shrink-0 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      {query ? `${items.length}/${category.count}` : category.count}
                    </span>
                  </button>

                  {!isCollapsed && (
                    <ul className="mt-1 space-y-0.5">
                      {items.map((example) => {
                        const isSelected = example.id === selectedId;
                        const isModified = modifiedIds.has(example.id);

                        return (
                          <li key={example.id}>
                            <button
                              type="button"
                              onClick={() => handleSelectItem(example)}
                              aria-current={isSelected ? 'page' : undefined}
                              title={example.fileName}
                              className={`group flex w-full items-baseline gap-2.5 rounded-md px-2.5 py-2 text-left text-xs transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 ${
                                isSelected
                                  ? 'bg-blue-50 font-medium text-blue-900 dark:bg-blue-950/60 dark:text-blue-100'
                                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white'
                              }`}
                            >
                              <span
                                className={`w-8 shrink-0 font-mono text-[11px] tabular-nums ${
                                  isSelected
                                    ? 'font-semibold text-blue-700 dark:text-blue-300'
                                    : 'text-slate-400 group-hover:text-slate-600 dark:text-slate-500 dark:group-hover:text-slate-300'
                                }`}
                              >
                                {example.number}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate leading-snug">
                                  {example.title}
                                </span>
                                {(isModified || example.usesStdin) && (
                                  <span className="mt-0.5 flex items-center gap-1.5 text-[11px] font-normal text-slate-500 dark:text-slate-400">
                                    {example.usesStdin && <span>cin girdisi</span>}
                                    {example.usesStdin && isModified && (
                                      <span aria-hidden="true">·</span>
                                    )}
                                    {isModified && (
                                      <span className="text-amber-700 dark:text-amber-400">
                                        düzenlendi
                                      </span>
                                    )}
                                  </span>
                                )}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </nav>

      {/* Mobil görünümde ders materyalleri ve hazırlayan bilgisi */}
      <div className="border-t border-slate-200 p-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400 md:hidden">
        <div className="mb-2 font-medium text-slate-800 dark:text-slate-200">
          {courseConfig.subtitle} · Hazırlayan: {courseConfig.author}
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1.5">
          {courseConfig.presentations.map((item) =>
            item.url.trim() ? (
              <a
                key={item.id}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-blue-600 hover:underline dark:text-blue-400"
              >
                <span>{item.shortLabel}</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            ) : (
              <span key={item.id} className="text-slate-400 dark:text-slate-500">
                {item.shortLabel} (bağlantı bekleniyor)
              </span>
            )
          )}
          {githubRepoUrl && (
            <a
              href={githubRepoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-blue-600 hover:underline dark:text-blue-400"
            >
              <span>GitHub</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Masaüstü sabit sol panel */}
      <aside className="hidden w-72 shrink-0 border-r border-slate-200 dark:border-slate-800 lg:block">
        {sidebarContent}
      </aside>

      {/* Mobil açılır çekmece */}
      {isOpenMobile && (
        <div className="fixed inset-0 z-40 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Kaynak dosyalar">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col border-r border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex h-12 items-center justify-between border-b border-slate-200 px-3 dark:border-slate-800">
              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {courseConfig.courseTitle}
              </span>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Menüyü kapat"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="min-h-0 flex-1">{sidebarContent}</div>
          </aside>
        </div>
      )}
    </>
  );
}
