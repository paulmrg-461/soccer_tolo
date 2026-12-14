// ============================================================
//  Build de TOLO CALLEJERO 3D
//  Embebe los modelos .glb (personajes y animaciones) en game.bundle.js
// ============================================================
import esbuild from 'esbuild';

const debug = process.argv.includes('--debug');
await esbuild.build({
  entryPoints: ['src/main.js'],
  bundle: true,
  format: 'iife',
  minify: !debug,
  outfile: 'game.bundle.js',
  logLimit: 0,
  loader: { '.glb': 'binary' },
});
console.log(debug ? 'Bundle debug listo: game.bundle.js' : 'Bundle listo: game.bundle.js');
