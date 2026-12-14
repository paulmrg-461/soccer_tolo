# Third-party notices

## meSpeak / eSpeak

The internal fallback voice included in `game.bundle.js` uses **meSpeak** (based on eSpeak) with the `es-la` Spanish voice module.

- Project: https://github.com/mikolalysenko/mespeak
- Original meSpeak: http://www.masswerk.at/mespeak/
- License: GNU GPL (eSpeak and meSpeak code are distributed under the GPL).

Source files used: `mespeak/src/ESpeak.js`, `mespeak/src/index.js`, `mespeak/src/mespeak_config.json`, `mespeak/voices/es-la.json`.

The rest of TOLO CALLEJERO 3D remains under the MIT license in `LICENSE`.


## Personajes 3D y animaciones — Quaternius

Los personajes humanoides y las animaciones incluidos en `game.bundle.js` provienen de:

- **Universal Base Characters (Standard)** — https://quaternius.com/packs/universalbasecharacters.html
- **Universal Animation Library (Standard)** — https://quaternius.com/packs/universalanimationlibrary.html
- **Ultimate Animated Animal Pack** (perro Shiba Inu) — https://quaternius.com/packs/ultimateanimatedanimals.html
- **Bird** (pájaro jay, vía Poly Pizza) — https://poly.pizza/m/gYYC0gYMnw

Autor: **Quaternius** (https://quaternius.com)

Licencia: **CC0 1.0 Universal (Public Domain Dedication)**
https://creativecommons.org/publicdomain/zero/1.0/

Archivos fuente optimizados incluidos en `assets/models/`:
`player_male.glb`, `player_female.glb`, `player_anims.glb`, `dog_shiba.glb`, `bird_jay.glb`.
Las licencias originales están en `assets/models/LICENSE_Universal_Base_Characters.txt`, `assets/models/LICENSE_Universal_Animation_Library.txt`, `assets/models/LICENSE_Quaternius_Ultimate_Animated_Animals.txt` y `assets/models/LICENSE_Quaternius_Bird.txt`.

Cambios realizados para el juego: texturas reducidas y convertidas, mapas normales/roughness eliminados, animaciones recortadas a las usadas en partida, y ropa de equipo, peinados, números, nombres y escudos agregados por código sobre el esqueleto original.


## Electron (apps nativas de Windows y Linux)

Las aplicaciones instalables de Windows y Linux empaquetan **Electron 32.3.3** (MIT) con su runtime de Chromium.
El instalador de Windows se genera con **NSIS 3.13** (zlib/libpng). Las licencias de Electron/Chromium quedan incluidas dentro de cada app instalada (`LICENSES.chromium.html`).

## Herramientas de desarrollo (no se distribuyen)

- **puppeteer-core** (Apache-2.0) se usa únicamente en `tests/smoke.mjs` para las pruebas de humo con Chromium headless; no forma parte del bundle ni de las apps empaquetadas.
- **AppImageKit / appimagetool** se usa para empaquetar el AppImage portable de Linux; el runtime AppImage queda incluido en ese artefacto bajo su licencia MIT.
