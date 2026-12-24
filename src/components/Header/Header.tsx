import { useEffect, useRef, useState } from 'react';
import {
  ExternalLink,
  Menu,
  Moon,
  Presentation,
  Sun,
  X,
} from 'lucide-react';
import {
  courseConfig,
  getGitHubRepoUrl,
  type CoursePresentation,
} from '@/src/data/courseConfig';
import type { ThemeMode } from '@/src/hooks/useTheme';

interface HeaderProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onToggleMobileMenu: () => void;
  isMobileMenuOpen: boolean;
}

interface ConfigNotice {
  title: string;
  description: string;
}

export function Header({
  theme,
  onToggleTheme,
  onToggleMobileMenu,
  isMobileMenuOpen,
}: HeaderProps) {
  const [notice, setNotice] = useState<ConfigNotice | null>(null);
  const noticeRef = useRef<HTMLDivElement | null>(null);
  const githubRepoUrl = getGitHubRepoUrl(courseConfig);

  useEffect(() => {
    if (!notice) return;
    const handleOutside = (event: MouseEvent) => {
      if (noticeRef.current && !noticeRef.current.contains(event.target as Node)) {
        setNotice(null);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setNotice(null);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [notice]);

  const handleUnconfiguredPresentation = (item: CoursePresentation) => {
    setNotice({
      title: `${item.label} bağlantısı henüz eklenmedi`,
      description: `Google Slides bağlantısını src/data/courseConfig.ts dosyasındaki "${item.id}" alanına eklediğinizde bu bağlantı yeni sekmede açılacaktır.`,
    });
  };

  const handleUnconfiguredGitHub = () => {
    setNotice({
      title: 'GitHub kullanıcı adı henüz tanımlanmadı',
      description: `src/data/courseConfig.ts dosyasındaki githubUsername alanını kendi GitHub kullanıcı adınızla güncelleyin (Depo: ${courseConfig.githubRepoName}).`,
    });
  };

  return (
    <header className="relative z-30 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 dark:border-slate-800 dark:bg-slate-900">
      {/* Sol alan: Mobil menü + Ders ve hazırlayan bilgisi */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onToggleMobileMenu}
          aria-label={isMobileMenuOpen ? 'Dosya listesini kapat' : 'Dosya listesini aç'}
          aria-expanded={isMobileMenuOpen}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-600 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100 lg:hidden"
        >
          {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>

        <div className="flex min-w-0 items-baseline gap-2 truncate">
          <h1 className="truncate text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-base">
            {courseConfig.courseTitle}
          </h1>
          <span
            aria-hidden="true"
            className="hidden text-slate-300 dark:text-slate-700 sm:inline"
          >
            /
          </span>
          <span className="hidden truncate text-sm font-medium text-slate-600 dark:text-slate-300 sm:inline">
            {courseConfig.subtitle}
          </span>
          <span
            aria-hidden="true"
            className="hidden text-slate-300 dark:text-slate-700 md:inline"
          >
            ·
          </span>
          <span className="hidden whitespace-nowrap text-xs text-slate-500 dark:text-slate-400 md:inline">
            Hazırlayan: <strong className="font-semibold text-slate-700 dark:text-slate-200">{courseConfig.author}</strong>
          </span>
        </div>
      </div>

      {/* Orta/Sağ alan: Sunum bağlantıları, GitHub deposu ve tema düğmesi */}
      <div className="flex shrink-0 items-center gap-2 sm:gap-5">
        <nav
          aria-label="Ders bağlantıları"
          className="hidden items-center gap-5 text-xs font-medium text-slate-600 dark:text-slate-300 md:flex"
        >
          {courseConfig.presentations.map((item) =>
            item.url.trim() ? (
              <a
                key={item.id}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 whitespace-nowrap underline-offset-4 transition-colors hover:text-slate-900 hover:underline focus-visible:outline-2 focus-visible:outline-blue-600 dark:hover:text-white"
              >
                <Presentation className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
                <span>{item.shortLabel}</span>
                <ExternalLink className="h-3 w-3 opacity-60" />
              </a>
            ) : (
              <button
                key={item.id}
                type="button"
                onClick={() => handleUnconfiguredPresentation(item)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap underline-offset-4 transition-colors hover:text-slate-900 hover:underline focus-visible:outline-2 focus-visible:outline-blue-600 dark:hover:text-white"
              >
                <Presentation className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
                <span>{item.shortLabel}</span>
              </button>
            )
          )}

          {githubRepoUrl ? (
            <a
              href={githubRepoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 whitespace-nowrap underline-offset-4 transition-colors hover:text-slate-900 hover:underline focus-visible:outline-2 focus-visible:outline-blue-600 dark:hover:text-white"
            >
              <span>GitHub Deposu</span>
              <ExternalLink className="h-3 w-3 opacity-60" />
            </a>
          ) : (
            <button
              type="button"
              onClick={handleUnconfiguredGitHub}
              className="inline-flex items-center gap-1.5 whitespace-nowrap underline-offset-4 transition-colors hover:text-slate-900 hover:underline focus-visible:outline-2 focus-visible:outline-blue-600 dark:hover:text-white"
            >
              <span>GitHub Deposu</span>
            </button>
          )}
        </nav>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Açık temaya geç' : 'Koyu temaya geç'}
          title={theme === 'dark' ? 'Açık tema' : 'Koyu tema'}
          className="inline-flex h-9 items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 dark:hover:text-white"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="h-3.5 w-3.5" />
              <span className="hidden whitespace-nowrap sm:inline">Açık Tema</span>
            </>
          ) : (
            <>
              <Moon className="h-3.5 w-3.5" />
              <span className="hidden whitespace-nowrap sm:inline">Koyu Tema</span>
            </>
          )}
        </button>
      </div>

      {/* Henüz yapılandırılmamış bağlantı bilgilendirmesi */}
      {notice && (
        <div
          ref={noticeRef}
          role="dialog"
          aria-label={notice.title}
          className="absolute right-4 top-16 z-50 w-80 max-w-[calc(100vw-2rem)] rounded-lg border border-slate-200 bg-white p-4 shadow-lg dark:border-slate-700 dark:bg-slate-900"
        >
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {notice.title}
            </h2>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="Kapat"
              className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            {notice.description}
          </p>
        </div>
      )}
    </header>
  );
}
