import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');

async function build() {
  await rm(distDir, { recursive: true, force: true });
  await mkdir(distDir, { recursive: true });
  await mkdir(path.join(distDir, 'vendor'), { recursive: true });

  // Copy modular ES6+ source, CSS, and vector assets
  await cp(path.join(rootDir, 'src'), path.join(distDir, 'src'), { recursive: true });
  await cp(path.join(rootDir, 'assets'), path.join(distDir, 'assets'), { recursive: true });

  // Copy browser-ready Socket.IO ESM bundle
  const socketEsmSrc = path.join(
    rootDir,
    'node_modules',
    'socket.io-client',
    'dist',
    'socket.io.esm.min.js'
  );
  await cp(socketEsmSrc, path.join(distDir, 'vendor', 'socket.io.esm.min.js'));

  // Inject importmap into dist/index.html for native browser module resolution
  const html = await readFile(path.join(rootDir, 'index.html'), 'utf8');
  const importMap = `<script type="importmap">
      {
        "imports": {
          "socket.io-client": "./vendor/socket.io.esm.min.js"
        }
      }
    </script>`;
  const builtHtml = html.replace('</head>', `  ${importMap}\n  </head>`);
  await writeFile(path.join(distDir, 'index.html'), builtHtml, 'utf8');

  console.log('[build] Production static bundle written to frontend/dist');
}

build().catch((err) => {
  console.error('[build] Failed:', err);
  process.exit(1);
});
