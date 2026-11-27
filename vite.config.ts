import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig, Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const ROOT_DIR = path.dirname(fileURLToPath(import.meta.url));

function collectSourceFiles(rootDir: string): Array<{ path: string; content: string; isBase64: boolean }> {
  const entries: Array<{ path: string; content: string; isBase64: boolean }> = [];

  const exactFiles = [
    'package.json',
    'index.html',
    'tsconfig.json',
    'vite.config.ts',
    'README.md',
    '.github/workflows/deploy.yml',
  ];

  for (const rel of exactFiles) {
    const full = path.join(rootDir, rel);
    if (fs.existsSync(full)) {
      entries.push({
        path: rel,
        content: fs.readFileSync(full, 'utf-8'),
        isBase64: false,
      });
    }
  }

  const walk = (relDir: string, allowedExts: string[]) => {
    const absDir = path.join(rootDir, relDir);
    if (!fs.existsSync(absDir)) return;
    for (const item of fs.readdirSync(absDir, { withFileTypes: true })) {
      const relPath = path.posix.join(relDir, item.name);
      const absPath = path.join(rootDir, relPath);
      if (item.isDirectory()) {
        walk(relPath, allowedExts);
      } else {
        const ext = path.extname(item.name).toLowerCase();
        if (allowedExts.includes(ext)) {
          const isBinary = ext === '.png' || ext === '.ico';
          entries.push({
            path: relPath,
            content: fs.readFileSync(absPath).toString(isBinary ? 'base64' : 'utf-8'),
            isBase64: isBinary,
          });
        }
      }
    }
  };

  walk('public', ['.svg', '.png', '.ico', '.json', '.html']);
  walk('src/types', ['.ts']);
  walk('src/services', ['.ts']);
  walk('src/hooks', ['.ts']);
  walk('src/components/recipes', ['.tsx', '.ts']);

  for (const rootSrc of ['src/main.tsx', 'src/index.css', 'src/App.tsx', 'src/vite-env.d.ts']) {
    const absPath = path.join(rootDir, rootSrc);
    if (fs.existsSync(absPath)) {
      entries.push({
        path: rootSrc,
        content: fs.readFileSync(absPath, 'utf-8'),
        isBase64: false,
      });
    }
  }

  return entries;
}

function mrTerapiasSourceBundlePlugin(): Plugin {
  const virtualId = 'virtual:mr-terapias-source';
  const resolvedId = '\0' + virtualId;

  return {
    name: 'mr-terapias-source-bundle',
    resolveId(id) {
      if (id === virtualId) return resolvedId;
      return null;
    },
    load(id) {
      if (id === resolvedId) {
        const files = collectSourceFiles(ROOT_DIR);
        return `export const sourceFiles = ${JSON.stringify(files)};`;
      }
      return null;
    },
  };
}

export default defineConfig(() => {
  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      mrTerapiasSourceBundlePlugin(),
      VitePWA({
        registerType: 'autoUpdate',
        manifestFilename: 'manifest.json',
        includeAssets: [
          'icon.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
        ],
        manifest: {
          id: './',
          name: 'MR Terapias',
          short_name: 'MR Terapias',
          description: 'Cadastro, organização, cálculo proporcional e consulta offline de receitas da MR Terapias.',
          theme_color: '#FFF5F8',
          background_color: '#FFF5F8',
          display: 'standalone',
          start_url: './',
          scope: './',
          lang: 'pt-BR',
          icons: [
            {
              src: './pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: './pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: './pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(ROOT_DIR, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
