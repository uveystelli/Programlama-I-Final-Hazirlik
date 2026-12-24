export interface CoursePresentation {
  id: 'ana-ders' | 'ek-sorular';
  label: string;
  shortLabel: string;
  url: string;
}

export interface CourseConfig {
  courseTitle: string;
  subtitle: string;
  author: string;
  githubUsername: string;
  githubRepoName: string;
  presentations: CoursePresentation[];
}

export const GITHUB_USERNAME_PLACEHOLDER = 'GITHUB-KULLANICI-ADI';

export const courseConfig: CourseConfig = {
  courseTitle: 'Programlama I',
  subtitle: 'Finale Hazırlık Dersi',
  author: 'Uveys Telli',
  githubUsername: 'uveystelli',
  githubRepoName: 'Programlama-I-Final-Hazirlik',

  presentations: [
    {
      id: 'ana-ders',
      label: 'Ana Ders Sunumu',
      shortLabel: 'Ana Ders Sunumu',
      url: 'https://docs.google.com/presentation/d/13f8oR3Nl1mEmrWtFCsuD5nmZzF86nY73/edit',
    },
    {
      id: 'ek-sorular',
      label: 'Ek Sorular Sunumu',
      shortLabel: 'Ek Sorular Sunumu',
      url: 'https://docs.google.com/presentation/d/1tOXE9pXBrMaymoMACKIGF15sVVWZ0sMH/edit',
    },
  ],
};

export function isGitHubConfigured(config: CourseConfig = courseConfig): boolean {
  return (
    Boolean(config.githubUsername.trim()) &&
    config.githubUsername.trim() !== GITHUB_USERNAME_PLACEHOLDER
  );
}

export function getGitHubRepoUrl(config: CourseConfig = courseConfig): string | null {
  if (!isGitHubConfigured(config)) {
    return null;
  }

  return `https://github.com/${encodeURIComponent(config.githubUsername.trim())}/${encodeURIComponent(config.githubRepoName)}`;
}

export function getGitHubPagesUrl(config: CourseConfig = courseConfig): string {
  const user = config.githubUsername.trim() || GITHUB_USERNAME_PLACEHOLDER;
  return `https://${user}.github.io/${config.githubRepoName}/`;
}
