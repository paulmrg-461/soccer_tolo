# TOLO CALLEJERO 3D — versión Unity 6 / C#

Migración nativa a **Unity 6.3 LTS (`6000.3.29f1`)** con **C#** de TOLO CALLEJERO 3D
(`soccer_tolo`), el juego de fútbol callejero 5 vs 5 para 1–4 jugadores locales.
La versión web/Electron original de `soccer_tolo/` queda intacta.

> **Estado:** compilado y verificado con **Unity 6.3 LTS (`6000.3.29f1`)** en Linux.
> Artefactos ya generados en `Builds/`:
> - **Windows x64:** `Builds/Windows/ToloCallejero3D.exe` (+ su carpeta `ToloCallejero3D_Data/`).
> - **Android:** `Builds/Android/ToloCallejero3D.apk` (IL2CPP, `arm64-v8a` + `armeabi-v7a`,
>   minSdk 25 / Android 7.1, targetSdk 36, firma debug de Unity).
> - **Linux x64:** `Builds/Linux/ToloCallejero3D.x86_64` (extra, usado para probar el arranque).
>
> Se corrigieron errores de compilación C# del port inicial (`streaker`, `fx`,
> `Emit` de efectos, `forceShot`) y se agregaron los targets/módulos que faltaban.

---

## Cómo abrirlo y jugarlo

1. Instalar **Unity 6.3 LTS (`6000.3.29f1`)** con los módulos
   **Windows Build Support (Mono)** y **Android Build Support** (con OpenJDK,
   Android SDK & NDK Tools). No hacen falta paquetes externos:
   `Packages/manifest.json` sólo usa módulos integrados de Unity (`androidjni`,
   `audio`, `imageconversion`, `imgui`, `jsonserialize`, `particlesystem`, `physics`).
2. En Unity Hub: **Add → Add project from disk** y elegir esta carpeta
   (`soccer_tolo/unity/TOLO-CALLEJERO-3D`).
3. Esperar el primer import (Unity genera `Library/` y los `.csproj`).
4. Abrir `Assets/Scenes/Main.unity` y pulsar **Play**.
   - La escena es mínima (sólo una cámara). `GameBootstrap` usa
     `[RuntimeInitializeOnLoadMethod]` y crea el mundo, los jugadores, la pelota,
     Trosky, la enfermera, la cámara, el audio procedural y la UI al cargar.
   - Alternativa: abrir directamente `Assets/Scenes/Main.unity` y reproducir; no
     hay que arrastrar prefabs ni configurar referencias.

## Cómo compilar el ejecutable de Windows

Desde Unity: **menú `TOLO CALLEJERO → Compilar Windows x64`**.
Genera `Builds/Windows/ToloCallejero3D.exe` usando `BuildPipeline.BuildPlayer`
(`Assets/Scripts/Editor/ToloBuild.cs`).

Desde linea de comandos (con Unity 6.3 instalado):

```bash
UNITY="/ruta/a/Unity/6000.3.29f1/Editor/Unity"
"$UNITY" -batchmode -quit -projectPath "$(pwd)" \
  -executeMethod Tolo.ToloBuild.BuildWindowsFromCommandLine \
  -logFile build-windows.log
```

## Cómo compilar el APK de Android

Desde Unity: **menú `TOLO CALLEJERO → Compilar Android APK`**.
Genera `Builds/Android/ToloCallejero3D.apk` con paquete
`com.devpaul.tolocallejero3d`, orientación horizontal, IL2CPP y arquitecturas
ARMv7 + ARM64 (Mono en Unity 6.3 sólo compila ARMv7).

Desde linea de comandos:

```bash
UNITY="/ruta/a/Unity/6000.3.29f1/Editor/Unity"
"$UNITY" -batchmode -quit -projectPath "$(pwd)" -buildTarget Android \
  -executeMethod Tolo.ToloBuild.BuildAndroidFromCommandLine \
  -logFile build-android.log
```

El APK sale firmado con la clave debug de Unity; para distribuir en Play Store
hay que configurar un keystore release en Player Settings (o en `ToloBuild.cs`).

También existe `Tolo.ToloBuild.BuildLinuxFromCommandLine` y los menús equivalentes
para Linux x64. El método lanza una excepción si `BuildPipeline.BuildPlayer` no
termina en `BuildResult.Succeeded` (útil para CI).

## Controles

Cada jugador local se une en el menú con su tecla de **tiro** o **centro**, o
haciendo clic en su tarjeta.

| | P1 | P2 | P3 | P4 |
|---|---|---|---|---|
| Mover | `W A S D` | Flechas | `I J K L` | Numpad `8 4 5 6` |
| Tiro (mantener = cargar) / cabezazo | `Espacio` | `.` | `U` | Numpad `0` |
| Pase corto | `E` | `,` | `O` | Numpad `1` |
| Pase largo | `R` | `Shift der.` | `Y` | Numpad `2` |
| Centro (con pelota) / objeto / plancha | `Q` | `/` | `P` | Numpad `3` |
| Sprint | `Shift izq.` | `Ctrl der.` | `H` | Numpad `7` |
| Cambiar de jugador | `F` | `\` | `N` | Numpad `+` |
| Pedo | `G` (sólo P1) | — | — | — |

Globales: `Enter` jugar / revancha, `Esc` pausa, `C` cambia cámara, `H` ayuda en el menú.
El HUD, el menú y la ayuda también se manejan con el mouse (IMGUI).

Reglas: 5 vs 5 sin reglas; gana el que más goles meta al terminar el tiempo. Si
hay empate se define por penales (5 tiros por equipo y muerte súbita). Se puede
elegir modo **Amistoso**, **Práctica** o **Penales** directo, duración 2/3/5 min,
dificultad Fácil/Normal/Duro, 8 equipos con plantillas, 8 estadios y cámara.

## Qué está migrado a C#

- **Datos** (`Assets/Scripts/Core/ToloData.cs`): cancha (`HalfL=17`, `HalfW=11.5`,
  `GoalW=2.75`, `GoalH=2.35`, `WallX=18.9`, `WallZ=12.25`), 3 perfiles de tamaño,
  **8 equipos con 5 plantillas cada uno**, **8 estadios**, **22 objetos** con stats,
  pool de objetos, teclas de los 4 jugadores, frases de gol, bajas, golpes, pedo,
  patrocinadores y 11 logros.
- **Tiro cargado, físico de pelota y arquero**: X sostenido carga hasta **BOMBAZO** (≥90%: más velocidad, tiro más plano, más comba, chispas y sacudida); el arquero tiene menos alcance y reacción ante disparos rápidos y **despeja hacia la cancha** al atajar; rebotes en postes/travesaño, Magnus dependiente de la velocidad, arrastre/rodadura, inercia vectorial al correr/girar con sprint progresivo, planta el pie con polvo al girar brusco, frenada con peso desde sprint, giro más pesado a sprint (recupera agilidad plantando el pie), freno extra al revertir 180° que también gasta stamina, giro plantado al cargar el disparo, fatiga que frena el arranque y el giro bajo 24 de stamina, llevar la pelota pegada resta velocidad y hace girar más pesado, cancha mojada con LLUVIA (menos arranque y agarre, derrape antes, frenada más larga, pisadas que salpican agua y plancha que desliza más lejos y tarda más en recuperarse), cojera al estar malherido (≤30% de vida: menos arranque y giro, torso balanceándose), complexión física (gordito más pesado, lento y con menos aguante; flaco más liviano, rápido, ágil y con más aguante, también en choques de hombro), resortes subamortiguados de balanceo y cabeceo del torso (entra, se pasa y se asienta; al parar frena hacia atrás), inclinación/agachado del cuerpo (curva, aceleración/frenado, planta), choque hombro a hombro según peso corporal con desbalanceo e inclinación temporal del torso (arranque y giro más lentos al recomponerse), stamina con fatiga/recuperación según movimiento, plancha con desaceleración final y toques rítmicos al llevar la pelota.
- **Partido** (`Core/ToloGame.cs`): estados menú/previo/ juego/gol/pausa/penales/fin,
  reloj, marcador, saques, goles con asistencia, festejo, frustración, estadísticas,
  récords guardados con `PlayerPrefs` + `JsonUtility`, logros y visitas a estadios.
- **Jugador** (`Gameplay/ToloPlayer.cs`): vida, stamina, sprint, cubrirse, tiro
  cargado con mira y efecto Magnus, cabezazo/chilena, pase corto/largo, centro,
  despeje, gambeta, plancha cargada con aturdimiento y knockback, aturdimiento,
  casco, objetos, muerte, reanimación, estadísticas.
- **Pelota** (`Gameplay/ToloBall.cs`): gravedad, rebotes en piso/rejas/postes/arcos,
  boca del arco, efecto de curva, techo y límites de seguridad, sombra.
- **IA** (`Gameplay/ToloAI.cs`): arqueros con predicción del cruce y salida, campos
  con persecución, presión, desmarque, marcas, pase/pared, centros, disparos,
  cobertura, objetos y planchas, y evasión de pedo/cáscaras/perro. Dificultad afecta
  reflejos y decisiones.
- **Objetos** (`Gameplay/ToloPickup.cs` + `UseItem` en `ToloGame`): los 22 objetos
  con efectos propios — martillo, cadena, extintor, silla, casco, palo, pavo,
  bolillo, pepino, mortadela (proyectil), taser (hasta 2 rivales), chancla,
  ladrillo, pescado, sartén, manguera, rastrillo, globo de agua, bomba de humo,
  bocina, **cruceta** (llave de cruz de 3 usos con planazo que empuja pelota y
  rivales, sonido metálico `wrench` y frases propias al recogerla) y cáscara de
  plátano (zona que hace resbalar). Aparición periódica, regalos de la tribuna
  y drops al ser golpeado.
- **Trosky el perro** (`Gameplay/ToloDog.cs`): usa el GLB original
  `dog_shiba.glb` con skin y animaciones Gallop/Idle/Death cargado por
  `Utilities/GlbModel.cs` (sin glTFast); si el asset falta cae al modelo
  procedural. Entra desde afuera, persigue la pelota, la roba, corre al borde y
  escapa; se asusta con el pedo, muerde a los jugadores, recibe objetos/planchas,
  suelta la pelota y tiene vida propia.
- **Comentarios de golpe**: al pegarle a un jugador se muestran banners y frases de impacto propias, incluida **“La hermana Zulay se fue de culo padre”**.
- **Golpes y caídas físicas** (`Gameplay/ToloPlayer.cs` + `Core/ToloGame.cs`): el aturdimiento guarda la dirección del impacto, lanza al jugador con una pequeña elevación y gravedad, inclina/rota el modelo según hacia dónde cae, rebota con polvo sobre el pasto, frena con fricción y se recupera suavemente; los muertos conservan el impulso del golpe antes de quedar tendidos.
- **Enfermera** (`Gameplay/ToloNurse.cs`): llega al caído después de unos segundos,
  lo revive al 65 % y se retira; si la golpean o hacen una plancha cerca, se asusta
  y se va sin curar.
- **Zonas**: pedo (nube que aturde, empuja y frena rivales; P1 con `G`), cáscara
  de plátano (resbala y tira al que la pise; el dueño tiene inmunidad breve).
- **Cámara** (`Gameplay/ToloCameraRig.cs`): 4 modos (automática, cerca, aérea,
  lateral), seguimiento suave, cámara de menú orbital, cámara de gol orbital,
  cámara de penales, trauma/shake y punch de FOV.
- **Arena procedural** (`Gameplay/ArenaBuilder.cs`): cancha, líneas, círculo,
  áreas, puntos de penal, arcos con red, muros, rejas, paneles, tribunas con
  hinchada, skyline con ventanas, luces y detalles por estadio (palo gigante,
  banderines, iglesia, letrero neón, montañas/nevado, palmas, etc.). Sin texturas
  externas: todo con primitivas y materiales del shader propio `Tolo/Lit`
  (`Assets/Resources/ToloLit.shader`).
- **Personajes** (`Gameplay/ToloVisuals.cs` + `ToloPlayer.UpdateVisual`): modelos
  procedurales con colores de equipo, piel, pelo, accesorios, gorra/casco, objeto
  en la mano y animación de correr, patear, cubrirse, plancha, festejo, aturdido y
  caído. (Los personajes GLB de `ModelosGLB/` no se usan porque los equipos se
  personalizan en runtime; el cargador soporta skins si se activan.)
- **Audio** (`Audio/ToloAudio.cs`): todos los sonidos sintetizados en runtime con
  `AudioClip.Create` (patadas, golpes, rebote, poste, silbato, bocina, pedo, perro,
  curación, pickup, gol, jingle de logro, ambiente de tribuna y música suave).
  Cada objeto tiene sonido propio (`ToloData.ItemSound`: martillo, cadena, spray,
  silla, casco, palo, bolillo, pepino, taser, chancla/slap, ladrillo, pescado,
  sartén, manguera, rastrillo, globo/splash, bomba/humo, etc.).
  `SetVenueAmbience`/`UpdateVenueAmbience` añaden un sonido de ambiente procedural
  por estadio (tráfico y bocinas en MercaYork, campanas en PopaYork, viento y
  pájaros en Caucanistan/Pichinguillo, fiesta en Guatarilla, viento frío en
  Tuquerres, granja en El Chochal y brisa del palo en Palo Grande).
  `Audio/ToloVoice.cs` muestra los comentarios como subtítulos/banners y
  `Audio/ToloNativeTts.cs` usa voz TTS nativa en Windows/Android.
- **GLB originales y red** (`Utilities/GlbModel.cs`, `Gameplay/ToloBirds.cs`,
  `Core/ToloNet.cs`): cargador GLB 2.0 propio (mallas, texturas, skin y clips);
  Trosky usa `dog_shiba.glb`, las bandadas ambientales usan `bird_jay.glb` y el
  multijugador LAN/WiFi UDP (puerto 45874) permite anfitrión + hasta 3 invitados
  con el panel `EN RED (LAN / WIFI)` del menú. Shader `Tolo/Lit` con `_MainTex`
  y `_Cull` para modelos double-sided.
- **Medallas por reto e historial de partidos**: los 7 retos de práctica guardan
  su mejor medalla (bronce/plata/oro) y los últimos 8 partidos se registran con
  equipos, marcador, resultado, modo y penales; el menú muestra `x/7 MEDALLAS`,
  `x/11 LOGROS`, rango de carrera y la línea `ÚLTIMOS` con los 3 más recientes.
- **11 logros desbloqueables** (`Core/ToloGame.cs`): PRIMER GOL, HAT-TRICK,
  MATÓN (3 bajas), CAMPEÓN (solo al ganar la Copa), PENALERO, MURO (victoria
  sin goles), RENACIDO (revivir con la enfermera), VIAJERO (8 estadios),
  RESBALÓN (cáscara de plátano), PLANCHERO (3 planchas acertadas) y ASISTIDOR
  (3 asistencias), con notificación y guardado. El panel **LOGROS** muestra
  progreso `x/11`, estado bloqueado/obtenido, icono y descripción de cada logro,
  además del contador de estadios visitados `ESTADIOS x/8`.
- **UI** (`UI/ToloUI.cs`): menú completo (equipos con plantillas, unirse P1–P4,
  modo, duración, dificultad, estadio, cámara, clima, ayuda, logros, tutorial y ajustes),
  HUD con marcador, reloj/modo, etiqueta de cámara, radar 2D de cancha con
  10 jugadores/pelota y colores de control, tarjetas de humanos con
  vida/stamina/objeto, banners y subtítulos, cuenta regresiva, cartel de gol,
  pausa con posesión/tiros/atajadas de ambos equipos y figura del partido en vivo, HUD de penales (puntería, fuerza, historial de tiros, resultado) y
  pantalla final con tabla de estadísticas, posesión, logros, **Figura del
  partido** (`BuildEndCache`: 4×goles + 3×asistencias + 3×atajadas + 2×bajas +
  0,35×golpes − 0,5×muertes) y botones Revancha / Menú. Escala a 1920×1080 virtuales con `GUI.matrix`.
- **Selector de retos de práctica** (`ToloGame.ChangePracticeChallenge`): el HUD
  de práctica suma `‹ RETO ANTERIOR` y `SIGUIENTE RETO ›` para cambiar entre los 7
  desafíos sin reiniciar la carrera, con el índice activo persistido en
  `ToloSettings.challengeIndex` (0..6).
- **Editor de nombres de equipo** (`ToloUI.DrawTeamNames`, botón `NOMBRES` del
  panel de equipos): sigla (hasta 6 caracteres) y nombre (hasta 22) para los lados
  A y B, con vista previa, aplicar, restablecer y persistencia en `ToloSettings`;
  se conservan al cambiar color/escudo y vuelven al preset al cambiar de equipo.
- **Clima visual** (`ToloGame.ApplyWeather` + botón `CLIMA` junto a CÁMARA):
  cicla AUTO / NOCHE / LLUVIA / ATARDECER (paridad web) y aplica ambiente,
  niebla, densidad y fondo de cámara sobre la paleta del estadio (persistido en
  `ToloSettings.weather`, settings v10 con migración de índices antiguos). El
  modo LLUVIA agrega 140 gotas en `LineRenderer` (`EnsureRain`/`UpdateRain`) y
  tormenta con rayos que impactan a un jugador; AUTO conserva la paleta del
  estadio y los estadios nocturnos mantienen los relámpagos.
- **Panel de Ajustes** (menú y pausa, `ToloSettings`, dos páginas): música,
  efectos y voz; subtítulos, sacudida de cámara, vibración, cambio automático de
  jugador, alto contraste (daltonismo), partículas/efectos, reducir movimiento,
  mostrar FPS, carteles y avisos de eventos, sangre, ayuda de puntería, zoom de
  cámara, límite 30/60/120 FPS, **calidad gráfica AUTO/ALTO/MEDIO/BAJO**
  (sombras, MSAA, distancia de sombras y luces por píxel), **ahorro de batería**
  (30 FPS máx., sin sombras/MSAA, pantalla despierta solo en uso),
  botones **PROBAR SONIDO** / **PROBAR VOZ** en la sección AUDIO,
  modo zurdo, tamaño (75–135%) y opacidad
  (35–100%) de botones táctiles y remapeo de teclas P1–P4; restablecer ajustes
  y borrar récords/logros con confirmación en dos toques.
  El panel muestra además **diagnóstico en vivo** (`GPU`, RAM del sistema, memoria
  GC, FPS y calidad/ahorro activos, actualizado a 2 Hz).
  El botón **⌨ REMAPEAR TECLAS** abre una grilla P1–P4 con las 10 acciones por
  jugador (mover, tiro, pases, centro, sprint, cambio): tocás una acción y se
  captura la próxima tecla pulsada, se aplica al instante en `ToloInput.ActiveMaps`
  y se guarda en `ToloSettings.keyRemap` (40 KeyCodes, settings v8 con migración);
  también se restablecen a WASD/Flechas/IJKL/Numpad. El modo alto contraste
  cambia la paleta de la interfaz por negro puro, texto blanco y acentos
  primarios bien separados (`ApplyPalette` en `ToloUI`, persistido en
  `ToloSettings.highContrast`). El interruptor **CARTELES Y AVISOS DE EVENTOS**
  (`ToloSettings.showBanners`, settings v11) oculta por separado banners, avisos
  y el cartel de gol, dejando los subtítulos de voz si están activos.
  El **modo rendimiento** desactiva sombras, baja
  AA a 0, shadow distance a 0 y luces por píxel a 1 (`QualitySettings` en
  `ApplySettings`, persistido en `ToloSettings.performanceMode`). Guarda y aplica
  con `ToloGame.ApplySettings()` (`ToloFx.SetEnabled`, `Application.targetFrameRate`,
  sacudida y `Handheld.Vibrate()` en móvil). La voz aplica el volumen real al TTS
  nativo (`System.Speech` en Windows y `KEY_PARAM_VOLUME` en Android); la sangre
  cambia partículas rojas por humo, la ayuda de puntería reduce la desviación
  lateral del tiro humano y el zoom escala la cámara táctica. Los controles
  táctiles escalan/migran desde sus anclas de pantalla, aplican la opacidad
  persistida en `ToloSettings.touchOpacity` y el panel se cierra con `Esc`.
- **Tutorial interactivo** (`ToloGame.StartTutorial` + `ToloUI.DrawTutorial`):
  5 pasos (moverse, disparar, pasar, agarrar objeto y cambiar de jugador) con
  barra de progreso, banner de completado y botón para saltarlo; replica el flujo
  de la versión web y no pisa el modo elegido en Ajustes.
- **Resumen de récords en el menú** (`ToloSettings.records`): el panel de partido
  muestra partidos, victorias, goles, copas y mejor racha de victorias; la racha
  actual/mejor se actualiza al cerrar cada partido en `ToloGame.EndMatch`.
- **Rango y estadísticas de carrera (paridad web)**: `ToloRecords` acumula
  asistencias, atajadas, bajas, vallas invictas y penales ganados del lado
  humano en cada partido, y muestra `RANGO` (Pateador → Figura → Capitán → Ídolo
  → Leyenda del Barrio) con el resumen de carrera en el menú.
- **Escena y build**: `Assets/Scenes/Main.unity`, `EditorBuildSettings.asset`,
  `Scripts/Editor/ToloBuild.cs` (menús y métodos batch para Windows/Linux x64).

## Pasada de contenido completada

- **Voz nativa**: `Audio/ToloNativeTts.cs` usa System.Speech vía PowerShell en
  Windows y `android.speech.tts.TextToSpeech` en Android; los subtítulos siguen
  como respaldo.
- **Mandos y táctil**: `ProjectSettings/InputManager.asset` define `Joy1X..Joy4Y`;
  hot-join de mandos por botón, stick + A pase corto, B centro/plancha, X tiro,
  Y pase largo, LB/RB cambio y sprint, Start pausa; en Android se agrega overlay
  táctil (D-pad, TIRO, PASE, CENTRO, LARGO, SPRINT).
- **Copa del Barrio**: 3 rondas (cuartos, semifinal y final) con 8 equipos,
  bloqueo de equipos/modo en copa, botón siguiente fase, abandono, título de
  campeón/subcampeón/eliminado y contador de copas persistente.
- **Retos de práctica**: 7 desafíos rotativos (goles, objetos, Trosky, planchas,
  bajas, asistencias y amague callejero) con tiempo límite, medalla
  ORO/PLATA/BRONCE, banner, confeti y contador guardado; el amague con el botón
  de cambio mientras conducís la pelota avanza el reto `amagues`.
- **FX 3D y clima**: pool de partículas sin allocations (`ToloFx`: chispas,
  humo, confeti, impactos, sangre/polvo), confeti en gol, relámpagos dinámicos
  en estadios nocturnos con luz y trueno (`Audio/ToloAudio` clip `thunder`).
  El rayo también impacta a un jugador vivo al azar (`StrikeLightning`):
  lo aturde 1,15 s, le resta 18–28 de vida, dispara chispas cian/blancas, humo,
  `zap`, trauma de cámara y banner/comentario con su nombre (paridad web).
- **Hinchada 3D animada** (`ToloCrowd`): más de 80 hinchas de colores de ambos
  equipos alrededor de la cancha, con rebote a 18 Hz en acción y 8 Hz en calma.
- **Invasores callejeros**: El Pelado y La Abuela cruzan la cancha cada 35-55 s
  en partidos amistosos/copa; se pueden taclear/golpear para sacarlos con banner,
  sonido y FX (modelos procedurales en `ToloStreaker`).
- **Replay de gol** (`StateReplay` + `ToloReplayFrame`): buffer circular de
  4 segundos a 30 Hz (pelota y 10 jugadores) y repetición automática de 2,4 s
  antes de la celebración del gol, con overlay `REPLAY` y cámara orbital.
- **Últimos 10 segundos y festejo**: en los últimos 10 s del tiempo reglamentario
  suena un `tick` por segundo, aviso `¡ÚLTIMOS 10 SEGUNDOS!` y al convertir el
  goleador más el compañero de campo más cercano hacen el baile de festejo
  (`celebrateTimer`, giro/salto en `ToloPlayer.UpdateVisual`).
- **Racha de equipo (paridad web)**: `ToloGame.ScoreGoal` marca al equipo que
  convierte en racha durante `10 + 1,5×nivel` s (11,5–14,5 s) y acumula hasta
  **x3**: velocidad `1,06 + 1,5 %` por nivel extra y tiro `1,08 + 3 %` por
  nivel extra (`TeamMomentumSpeed`/`TeamMomentumShot`, aplicados en movimiento,
  cabezazo y disparo); el HUD muestra `🔥 EN RACHA xN · equipo · restante` con
  el color del equipo y cuenta regresiva en décimas; se reinicia en menú, inicio
  de partido y penales.
- **Editor de equipos**: en cada tarjeta se pueden ciclar COLOR y ACENTO entre
  12 colores (más AUTO) y ESCUDO entre 6 símbolos (● ▲ ★ ◆ ✦ ■), con guardado
  persistente; afecta camisetas, UI, barras y estadio (bloqueado en Copa).
- Se mantienen los 8 equipos, 8 estadios, 22 objetos, penales, Trosky, enfermera,
  logros, récords y pantalla dividida 1–4.

## Qué falta / no migrado todavía

- **Probar en Unity**: ya compila; falta jugar una partida completa.
- **Multijugador en Android**: `Core/ToloNet.cs` usa UDP WiFi/LAN (mismo puerto
  45874); en Android activar **Internet Access = Require** en Player Settings.
  Bluetooth RFCOMM y pruebas en dispositivos reales quedan pendientes (requieren
  plugin nativo Android).
- **GLB de jugadores**: `ModelosGLB/` conserva los personajes Quaternius/animaciones;
  la versión Unity usa personajes procedurales para reflejar equipos, dorsales,
  gorras, ruleros, bigotes y tamaños. `GlbModel.cs` ya parsea skins/animaciones y
  `AppendClips` permite enlazar clips externos si se decide activarlos.
- La versión original web/Electron de `soccer_tolo/` sigue siendo la que corre hoy
  en Windows con Electron; esta carpeta Unity es el reemplazo nativo en progreso.

## Validación estática

```bash
python3 ../../../awesome-gamedev-agent-skills/skills/unity/unity-csharp-scripting/scripts/check_unity_project.py . --strict
python3 ../../../awesome-gamedev-agent-skills/skills/unity/unity-build-size/scripts/check_unity_build_size.py .
```

Resultado al crear la migración: **0 errores, 0 warnings** en ambos checkers
(proyecto con `.meta` únicos para todos los assets/carpetas, scripts MonoBehaviour
con nombre coincidente, escena con cámara y sin referencias rotas; assets de
StreamingAssets por debajo del umbral de tamaño del checker).

## Estructura

```
Assets/
  Scenes/Main.unity              escena mínima (cámara + bootstrap runtime)
  Resources/ToloLit.shader       shader propio incluido en el build
  link.xml                       preserva Assembly-CSharp para IL2CPP
  StreamingAssets/               logo.svg
  (ModelosGLB/ en la raíz del proyecto: GLB + licencias CC0, fuera del build)
  Scripts/
    Core/      ToloData, ToloSettings, ToloInput, ToloGame, GameBootstrap
    Gameplay/  ToloPlayer, ToloBall, ToloPickup, ToloAI, ToloDog, ToloNurse, ToloBirds,
               ToloVisuals, ArenaBuilder, ToloCameraRig
    Audio/     ToloAudio, ToloVoice, ToloNativeTts
    UI/        ToloUI
    Utilities/ ToloMath, GlbModel
    Editor/    ToloBuild
  Resources/Models/  dog_shiba.bytes, bird_jay.bytes (GLB como TextAsset)
Packages/manifest.json
ProjectSettings/ProjectVersion.txt (6000.3.29f1), EditorBuildSettings.asset
```

## Optimizaciones aplicadas en la pasada de rendimiento

- **Primitivas sin colliders**: `ToloVisuals.Prim` ya no usa `CreatePrimitive` por cada
  pieza; cachea las 4 mallas base (cubo/esfera/cápsula/cilindro) y crea sólo
  `MeshFilter + MeshRenderer`, compartiendo material. Elimina cientos de colliders
  temporales y el costo de destruirlos al arrancar.
- **Materiales compartidos**: todos los renderers usan `sharedMaterial` con caché por
  color cuantizado a `Color32` + metal/brillo (sin instanciar materiales por objeto)
  y un shader propio `Tolo/Lit` incluido en `Resources`.
- **Estadio en static batching**: `StaticBatchingUtility.Combine` agrupa el estadio
  (fijo) por material para reducir draw calls; los materiales únicos se reutilizan.
- **IA sin basura por frame**: `ToloAI` reutiliza el `aiCtrl` persistente de cada
  jugador (antes creaba un `ToloControl` nuevo por jugador y por frame) y usa arrays
  estáticos para roles/posiciones. También se corrigió el aliasing entre el control
  del input y el de la IA al cambiar de jugador.
- **Pelota**: `ToloBall` ya no sincroniza el transform en cada subpaso de 120 Hz; se
  sincroniza una vez por frame en `UpdateWorldVisuals`.
- **Recogibles**: transform del ítem cacheado (sin `GetChild` por frame) y búsqueda de
  puntos libres sin listas temporales.
- **IMGUI optimizado**: se ignora el evento `Layout` (no se usa `GUILayout`), los
  estilos de label/botón y las texturas se cachean en diccionarios con claves struct
  (`Color32`, `LabelKey`, `BtnKey`) sin strings por frame, y el HUD cachea marcador,
  reloj, modo, dificultad, cámara, títulos e ítems de los paneles humanos.
- **Menos asignaciones de strings**: `ItemInfo.upperName` precalculado, textos de
  ayuda y listas de opciones cacheados, log de voz sólo en editor/development.
- **Elementos conservados en el saque**: los jugadores mantienen su objeto entre
  goles/saques (se limpian en menú, inicio de partido y penales), y al revivir se
  reinicia el aviso de vida baja.

## Segunda pasada de optimizacion

- **Sin shadow maps**: `QualitySettings.shadows = Disable` y luces direccionales
  sin sombras; las esquinas usan `LightRenderMode.ForceVertex` (solo 1 luz pixel:
  la direccional). El estadio y los actores usan sombras blob procedurales
  (jugadores, pelota, Trosky y enfermera), así que se elimina el pase de sombras
  y los forward-add passes de las 4 luces puntuales.
- **Calidad gráfica acotada al arranque**: `QualitySettings.pixelLightCount = 1`,
  `realtimeReflectionProbes = false`, `Application.targetFrameRate = 120`.
- **IA a 20 Hz**: cada jugador IA piensa cada 0,05 s (con `aiThinkTimer`) y su
  intención se mantiene entre frames; se acabaron las evaluaciones de decisión y
  `Random` 60 veces por segundo y jugador.
- **Menos trabajo por frame en el HUD/menú**: textos de tarjetas de jugador,
  etiqueta de cámara, listas de equipos (`PlayerInfo.tag`) y estados del menú se
  cachean; se evita `SetActive` repetido del anillo de control (solo cambia cuando
  el estado cambia) y las matrices de jugador muerto no se recalculan de más.
- **Build más chico**: los 5 GLB y licencias (6,3 MB) salieron de
  `Assets/StreamingAssets/` a `ModelosGLB/` en la raíz del proyecto; el build ya no
  copia assets que el código todavía no referencia.

## Tercera pasada de optimizacion

- **GPU instancing**: el shader `Tolo/Lit` ahora incluye `#pragma multi_compile_instancing`
  y los materiales se crean con `enableInstancing = true`, de modo que las piezas de
  jugadores, perro, enfermera, objetos y pelota comparten batches por malla+material
  además del static batching del estadio.
- **OnGUI más barato**: `Label`, `Panel` y `Bar` salen sin dibujar si el evento no es
  `Repaint` (los botones siguen atendiéndose en todos los eventos), y se cachean los
  textos de la pantalla de pausa, el HUD de penales, la pantalla final (títulos,
  filas de estadísticas, posesión y logros) y la ayuda de controles.
- **Menos trabajo en menú/final**: los jugadores no recalculan sus transforms cada
  frame en menú ni en la pantalla de resultados (se posan una vez al entrar); la
  pelota tampoco se sincroniza en esos estados.
- **Búsqueda O(1) de objetos**: `ToloData.Item(id)` usa un diccionario interno en vez
  de recorrer los 22 objetos en cada consulta (HUD, IA, pickups, uso de objetos).
- **Instancing y UI** documentados también en la sección de estructura.
