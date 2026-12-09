// Empacota a função web num único arquivo (api/rodar.js) para a Vercel.
import { build } from 'esbuild';

await build({
  entryPoints: ['src/web/handler.ts'],
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  outfile: 'api/rodar.js',
  banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
  logLevel: 'info',
});
