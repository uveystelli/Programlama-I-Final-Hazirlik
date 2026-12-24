declare module '@live-codes/clang-wasm' {
  export type ClangLanguage = 'c' | 'cpp' | 'c++' | 'cc' | 'cxx' | 'objc' | 'objective-c' | 'objcpp' | 'objc++' | 'objective-c++';

  export interface ClangCompilerOptions {
    baseUrl?: string | URL;
    objectiveCBaseUrl?: string | URL;
    std?: string | null;
    compileArgs?: string[];
    args?: string[];
    fileName?: string;
    onProgress?: (value: number) => void;
    maxAssetBytes?: number;
  }

  export interface ClangRunOptions {
    std?: string | null;
    args?: string[];
    compileArgs?: string[];
    fileName?: string;
  }

  export interface ClangRunResult {
    stdout: string;
    stderr: string;
    output: string;
    errors: string[];
    exitCode: number | null;
    compileMs?: number;
    runMs?: number | null;
  }

  export interface ClangCompiler {
    readonly std: string | null;
    readonly standards: string[];
    run(
      code: string,
      input?: string | Uint8Array,
      runOptions?: ClangRunOptions
    ): Promise<ClangRunResult>;
    dispose(): void;
  }

  export function createCompiler(
    language: ClangLanguage,
    options?: ClangCompilerOptions
  ): Promise<ClangCompiler>;

  export function standardsFor(language: ClangLanguage): string[];
}
