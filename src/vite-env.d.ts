/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

declare module 'virtual:mr-terapias-source' {
  export interface SourceBundleFile {
    path: string;
    content: string;
    isBase64: boolean;
  }
  export const sourceFiles: SourceBundleFile[];
}
