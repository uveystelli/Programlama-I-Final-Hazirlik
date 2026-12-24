export type ExampleCategoryId = 'ana-ders' | 'ek-sorular' | string;

export interface ExampleCategory {
  id: ExampleCategoryId;
  label: string;
  description: string;
  count: number;
}

export interface ExampleEntry {
  id: string;
  fileName: string;
  number: string;
  title: string;
  category: ExampleCategoryId;
  categoryLabel: string;
  path: string;
  usesStdin: boolean;
  bytes: number;
  lines: number;
  sha256: string;
}

export interface ExamplesManifest {
  schemaVersion: number;
  totalCount: number;
  categories: ExampleCategory[];
  examples: ExampleEntry[];
}
