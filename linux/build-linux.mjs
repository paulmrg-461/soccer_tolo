// ============================================================
//  TOLO CALLEJERO 3D — Build de app nativa para Linux x64
//  Empaqueta Electron, arma un lanzador con --no-sandbox y crea
//  un tar.xz portable con instalador para usuario (sin root).
// ============================================================
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { packager } from '@electron/packager';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const LINUX = __dirname;
const STAGE = path.join(LINUX, '.stage');
const APP_STAGE = path.join(STAGE, 'app');
const OUT = path.join(STAGE, 'out');
const DIST = path.join(STAGE, 'dist', 'TOLO-CALLEJERO-3D-linux-x64');
const ARCHIVE = path.join(LINUX, 'TOLO-CALLEJERO-3D-linux-x64.tar.xz');
const APP_NAME = 'TOLO CALLEJERO 3D';
const APP_VERSION = '1.0.0';
const ELECTRON_VERSION = '32.3.3';

function copyFile(src, dst) {
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(src, dst);
}

async function main() {
  const bundle = path.join(ROOT, 'game.bundle.js');
  if (!fs.existsSync(bundle)) throw new Error('Falta game.bundle.js. Ejecutá primero: npm run build');

  fs.rmSync(STAGE, { recursive: true, force: true });
  fs.mkdirSync(path.join(APP_STAGE, 'www', 'css'), { recursive: true });
  copyFile(path.join(ROOT, 'windows', 'main.cjs'), path.join(APP_STAGE, 'main.cjs'));
  copyFile(path.join(ROOT, 'windows', 'icon.png'), path.join(APP_STAGE, 'icon.png'));
  copyFile(path.join(ROOT, 'index.html'), path.join(APP_STAGE, 'www', 'index.html'));
  copyFile(path.join(ROOT, 'game.bundle.js'), path.join(APP_STAGE, 'www', 'game.bundle.js'));
  copyFile(path.join(ROOT, 'css', 'estilo.css'), path.join(APP_STAGE, 'www', 'css', 'estilo.css'));
  copyFile(path.join(ROOT, 'LICENSE'), path.join(APP_STAGE, 'LICENSE'));
  copyFile(path.join(ROOT, 'THIRD_PARTY_NOTICES.md'), path.join(APP_STAGE, 'THIRD_PARTY_NOTICES.md'));
  fs.writeFileSync(path.join(APP_STAGE, 'package.json'), JSON.stringify({
    name: 'tolo-callejero-3d',
    productName: APP_NAME,
    version: APP_VERSION,
    description: 'TOLO CALLEJERO 3D — fútbol callejero sin reglas para 1 a 4 jugadores. Creado por DevPaul.',
    main: 'main.cjs',
    author: 'DevPaul',
    license: 'MIT',
  }, null, 2));

  console.log('Empaquetando Electron linux-x64...');
  const appPaths = await packager({
    dir: APP_STAGE,
    out: OUT,
    name: APP_NAME,
    executableName: 'tolo-callejero-3d',
    platform: 'linux',
    arch: 'x64',
    electronVersion: ELECTRON_VERSION,
    overwrite: true,
    asar: true,
    prune: true,
    icon: path.join(ROOT, 'windows', 'icon.png'),
    appVersion: APP_VERSION,
    appCopyright: 'Creado por DevPaul',
  });
  const pkgDir = appPaths[0];
  console.log('App empaquetada en:', pkgDir);

  // Recortar locales para achicar el paquete
  const localesDir = path.join(pkgDir, 'locales');
  const keepLocales = new Set(['en-US.pak', 'es.pak', 'es-419.pak']);
  if (fs.existsSync(localesDir)) {
    for (const f of fs.readdirSync(localesDir)) {
      if (!keepLocales.has(f)) fs.rmSync(path.join(localesDir, f), { force: true });
    }
  }
  for (const f of ['resources/default_app.asar']) {
    const p = path.join(pkgDir, f);
    if (fs.existsSync(p)) fs.rmSync(p, { force: true });
  }

  // Lanzador con --no-sandbox para funcionar en cualquier distro sin configurar SUID
  const bin = path.join(pkgDir, 'tolo-callejero-3d');
  const binReal = path.join(pkgDir, 'tolo-callejero-3d-bin');
  if (fs.existsSync(bin)) fs.renameSync(bin, binReal);
  fs.writeFileSync(bin, `#!/usr/bin/env bash
set -e
DIR="$(cd "$(dirname "$(readlink -f "$0")")" && pwd)"
exec "$DIR/tolo-callejero-3d-bin" --no-sandbox "$@"
`);
  fs.chmodSync(bin, 0o755);
  fs.chmodSync(binReal, 0o755);
  copyFile(path.join(ROOT, 'LEEME.txt'), path.join(pkgDir, 'LEEME.txt'));
  copyFile(path.join(ROOT, 'LICENSE'), path.join(pkgDir, 'LICENSE'));
  copyFile(path.join(ROOT, 'THIRD_PARTY_NOTICES.md'), path.join(pkgDir, 'THIRD_PARTY_NOTICES.md'));

  // Estructura portable con instalador
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(DIST, { recursive: true });
  fs.cpSync(pkgDir, path.join(DIST, 'app'), { recursive: true });
  copyFile(path.join(ROOT, 'windows', 'icon.png'), path.join(DIST, 'icon.png'));
  copyFile(path.join(ROOT, 'LEEME.txt'), path.join(DIST, 'LEEME.txt'));
  copyFile(path.join(ROOT, 'LICENSE'), path.join(DIST, 'LICENSE'));
  copyFile(path.join(ROOT, 'THIRD_PARTY_NOTICES.md'), path.join(DIST, 'THIRD_PARTY_NOTICES.md'));
  copyFile(path.join(LINUX, 'install.sh'), path.join(DIST, 'install.sh'));
  copyFile(path.join(LINUX, 'uninstall.sh'), path.join(DIST, 'uninstall.sh'));
  fs.chmodSync(path.join(DIST, 'install.sh'), 0o755);
  fs.chmodSync(path.join(DIST, 'uninstall.sh'), 0o755);

  console.log('Comprimiendo tar.xz...');
  fs.rmSync(ARCHIVE, { force: true });
  execFileSync('tar', ['-cJf', ARCHIVE, '-C', path.join(STAGE, 'dist'), 'TOLO-CALLEJERO-3D-linux-x64'], { stdio: 'inherit' });
  const sizeMb = (fs.statSync(ARCHIVE).size / 1048576).toFixed(1);
  console.log(`Paquete Linux listo: ${ARCHIVE} (${sizeMb} MB)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
