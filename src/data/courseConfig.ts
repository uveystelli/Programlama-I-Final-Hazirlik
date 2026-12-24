/**
 * Ders ve yayın yapılandırması.
 * GitHub kullanıcı adınızı ve Google Slides sunum bağlantılarınızı yalnızca
 * bu dosyada güncelleyerek tüm sitedeki bağlantıları etkinleştirebilirsiniz.
 */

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
  // GitHub kullanıcı adınızı buraya yazın (ör. 'uveystelli')
  githubUsername: GITHUB_USERNAME_PLACEHOLDER,
  githubRepoName: 'Programlama-I-Final-Hazirlik',
  presentations: [
    {
      id: 'ana-ders',
      label: 'Ana Ders Sunumu',
      shortLabel: 'Ana Ders Sunumu',
      // Google Slides paylaşım bağlantınızı buraya ekleyin
      url: '',
    },
    {
      id: 'ek-sorular',
      label: 'Ek Sorular Sunumu',
      shortLabel: 'Ek Sorular Sunumu',
      // Google Slides paylaşım bağlantınızı buraya ekleyin
      url: '',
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
