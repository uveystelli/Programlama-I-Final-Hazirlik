import { ClangWasmCompilerService } from './clangWasmService';
import type { CompilerProvider } from './types';

export * from './types';
export * from './diagnostics';
export { ClangWasmCompilerService } from './clangWasmService';

/**
 * Uygulama genelinde kullanılan aktif C++ derleyici servisi.
 * İleride farklı bir derleme altyapısına geçilmek istenirse yalnızca bu satırın
 * değiştirilmesi yeterlidir; kullanıcı arayüzü bağımsızdır.
 */
export const compilerService: CompilerProvider = new ClangWasmCompilerService();
