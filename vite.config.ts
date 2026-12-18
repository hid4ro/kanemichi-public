import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';

export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const supabase = env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY
    ? new URL(env.VITE_SUPABASE_URL) : undefined;
  if (supabase && !['https:', 'http:'].includes(supabase.protocol)) {
    throw new Error('VITE_SUPABASE_URL must use HTTPS or HTTP');
  }

  return {
    // Shown in the menu so a check can tell which commit is live.
    define: { __APP_COMMIT__: JSON.stringify((process.env.VERCEL_GIT_COMMIT_SHA || 'local').slice(0, 7)) },
    base: './', publicDir: false, plugins: [react(), tailwind(), {
      name: 'kanemichi-api',
      async configureServer(server) {
        if (server.config.server.middlewareMode) return;
        const { default: app } = await import('./api/index');
        server.middlewares.use((req, res, next) => {
          if (req.url?.startsWith('/api/')) app(req, res);
          else next();
        });
      },
    }, {
      name: 'kanemichi-app-shell',
      generateBundle(_options, bundle) {
        const files = ['manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable.png'];
        const worker = readFileSync('public/sw.js', 'utf8');
        const hash = createHash('sha256').update(worker).update(readFileSync('index.html'));
        for (const file of files) {
          const source = readFileSync('public/' + file);
          hash.update(source);
          this.emitFile({ type: 'asset', fileName: file, source });
        }
        const assets = [...Object.keys(bundle).filter(file => file.startsWith('assets/')), ...files];
        const version = hash.update(assets.join('|')).digest('hex').slice(0, 16);
        this.emitFile({ type: 'asset', fileName: 'sw.js', source: worker
          .replace('__BUILD__', version).replace("'__ASSETS__'", JSON.stringify(assets.map(file => './' + file))) });
      },
      transformIndexHtml(html) {
        if (command === 'serve') return html.replace(/    <meta http-equiv="Content-Security-Policy"[^\n]*\n/, '');
        return supabase ? html.replace("connect-src 'self';", `connect-src 'self' ${supabase.origin};`) : html;
      },
    }],
    esbuild: { legalComments: 'none' },
    build: { modulePreload: false, sourcemap: false, chunkSizeWarningLimit: 1500 },
  };
});
