# TOLO CALLEJERO 3D

**Fútbol callejero sin reglas, en 3D, para 1 a 4 jugadores.**  
Creado por **DevPaul**. Corre en **Windows (instalador nativo), Linux (app nativa instalable) y Android** (APK).

> **Versión Unity 6 / C# (migración):** en [`unity/TOLO-CALLEJERO-3D/`](unity/TOLO-CALLEJERO-3D/README.md)
> está el proyecto nativo en Unity 6.3 LTS (`6000.3.29f1`) con todo el juego portado a C#:
> cancha procedural, 8 equipos con plantillas, 8 estadios, 22 objetos, Trosky, enfermera,
> penales, modos, frases, audio sintetizado, menú/HUD y build script para Windows/Linux.
> Ya **compila con Unity 6.3 LTS** (ver su README). La versión web/Electron de abajo sigue intacta y funciona igual.

![TOLO CALLEJERO 3D](capturas/tolo.png)

![Personajes 3D con animaciones](capturas/personajes.png)

## Qué es

Un partido de barrio 5 contra 5 (4 jugadores de campo + 1 arquero por equipo) en canchas cerradas con rejas, tribuna, **8 estadios** distintos y cámara dinámica estilo FIFA Street. Incluye modo entrenamiento, multijugador local en Android por WiFi/Bluetooth y objetos, física y IA ampliados.

- Hasta **4 humanos** en la misma PC, **máximo 2 por equipo**. La IA completa el resto.
- **Cuerpos distintos**: grandotes que aguantan y pegan fuerte, y chicos hábiles que corren y controlan mejor.
- **Selección de equipos en 2 pasos**: hay **8 equipos** — Azules SML, Rojos Abericanos, Verdes Panaderas, Amarillos Bucarachester, Rosadas Paisa Fe, Naranjas Callejeras, Morados del Barrio y Dorados del Chocó — con **escudos propios**. El asistente abre primero **PASO 1 · EQUIPOS** con un **escaparate A vs B** (escudos grandes, colores, plantilla y botón para **intercambiar lados**), tarjetas grandes con escudo, tilde de elegido y marca **ENFRENTE** para el equipo ocupado, resaltado del lado activo y botón para personalizar colores/escudo del equipo elegido. Los chips de paso son clicables y **SIGUIENTE** lleva a **PASO 2 · PLANTILLA Y PARTIDO**, donde ves las dos plantillas completas y elegís **modo, duración, estadio, clima y dificultad**; desde ahí podés tocar **JUGAR** directamente o **GUARDAR Y CERRAR** para volver al menú. Con mando Xbox movés con stick/D-pad, **A** elige, **Y** abre la grilla, **B** vuelve y **LB/LT** cambia de lado. Con teclado: **flechas** mover, **ENTER** elegir y **ESC** volver. No se puede repetir el mismo equipo en ambos lados.
- **Ajustes de partido**: modo **Amistoso**, **Copa del Barrio**, **Entrenamiento** o **Tanda de Penales**, clima **Noche / Lluvia / Atardecer / Auto**, duración de **2, 3 o 5 minutos** y dificultad **Fácil, Normal o Duro** (la IA reacciona y corre distinto). Se guardan para la próxima vez.
- **Modo Tanda de Penales**: partido directo desde el punto penal sin reloj ni goles previos. Se cobran 5 tiros por equipo y muerte súbita si sigue empatado; las marcas muestran las siglas y colores de cada equipo, el panel avisa cuando patea el rival, el final muestra una **tarjeta con todas las marcas de la tanda**, el resultado queda en el historial como **PENALES** y la revancha arranca otra tanda al instante.
- **Modo Entrenamiento con 7 desafíos y medallas**: cancha sin reloj, rivales de campo pasivos (el arquero sigue atajando), los chumados vuelven solos a los 2,2 s y el perro aparece seguido. Incluye panel de desafíos (Goles al arco, Amague callejero, Guerra de objetos, Ahuyentá a Trosky, Planchas callejeras, Matón del Barrio y Pase de Gol) con tiempos, barra de progreso y medallas **Bronce / Plata / Oro** que se guardan en los récords.
- **Editor de equipos visual**: desde **EQUIPOS Y ALINEACIONES → PERSONALIZAR EQUIPO** tenés una **vista previa en vivo** con escudo, nombre, colores y escudo activo; cambiás nombre, nombre corto, color principal y acento con selectores o **paletas rápidas** (12 colores principales y 8 acentos), elegís el escudo en una grilla visual (automático, pelota, estrella, rayo, calavera, fuego, corona o corazón) y ves el estado **cambios sin aplicar / aplicados** antes de guardar para el Equipo A o el B. Se guarda en el dispositivo y se aplica a camisetas, escudos, HUD y cancha.
- **Récords, rango y logros locales**: partidos jugados, victorias, goles, mejor racha, copas ganadas, medallas de entrenamiento, **11 logros** (Primer gol, Hat-trick, Matón, Campeón, Penalero, Muro, Renacido, Viajero, Resbalón, Planchero y Asistidor), **rango de barrio** (Pateador → Figura → Capitán → Ídolo → Leyenda del Barrio), estadísticas de carrera e historial se guardan en el dispositivo y se muestran en el menú; el botón **LOGROS** abre la lista completa con bloqueados/desbloqueados. Se pueden borrar desde Ajustes. Los dobletes y hat-tricks se cantan en pantalla y por voz.
- **Repeticiones grabables y compartibles**: cada repetición de gol se graba automáticamente como video WebM desde el canvas; con **COMPARTIR GOL** (pausa o final) se comparte con el menú de Android o se descarga en PC/Linux/navegador.
- **Tutorial interactivo**: botón **TUTORIAL** en el menú; enseña en 5 pasos moverte, disparar, pasar, agarrar un objeto y cambiar de jugador, con barra de progreso y opción de saltarlo.
- **Resumen y historial**: al terminar se muestra posesión, tiros, atajadas y bajas de cada equipo; el menú guarda los últimos 4 resultados. La **Copa del Barrio** también se guarda y continúa al volver a abrir el juego.
- **8 estadios de barrio**: elegí en el menú **ESTADIO** entre **MercaYork** (rascacielos, taxis y deli 24h), **PopaYork** (ciudad blanca, iglesia y pan de bono), **Caucanistan** (montañas y casas de colores), **Guatarilla** (fiestas de mi pueblo), **Tuquerres** (tierra de volcanes y nevado), **Pichinguillo** (casas de madera junto al río, palmas y pescao frito), **El Chochal** (finca, guadua, vacas y colinas verdes) y **Palo Grande** (el árbol y el palo gigante, la cancha del palo). Cada lugar tiene su propia cancha, mural, carteles, fondo 3D, sonidos de ambiente y nombre en el marcador; el estadio elegido se guarda y aparece en el HUD. En **Palo Grande** el comentarista dice **“A [jugador] le gusta jugar en el Palo Grande”**.
- **Copa del Barrio**: torneo de **8 equipos** con **cuartos de final, semifinal y final**. El cuadro se sortea entre los otros 7 equipos, se juega con tu equipo y el rival de cada ronda se muestra en el menú. Si ganás los cuartos pasás a la semi, después a la final y si ganás levantás la copa. Podés reintentar o jugar una copa nueva al terminar.
- **Clima dinámico**: noche de estadio, **atardecer** con cielo cálido, **lluvia** con gotas animadas y cancha mojada con brillo, o **Auto** para que el clima cambie en cada partido.
- **Tormenta eléctrica**: cuando llueve caen **rayos y truenos**. El rayo le pega a un jugador al azar, lo deja **electrocutado** con arcos eléctricos, chispas y tembleque, le baja vida (**18 a 28 de daño**) y puede mandarlo al piso. El comentarista suelta **“¡Ay, mira ese rempalago!”**, **“¡Le cayó un rempalago a [jugador] y lo dejó achichorronado!”**, **“¡Pobre [jugador], le cayó un rayo en las polainas!”**, **“¡Al [jugador] le cayó un rempalago en el ortencio!”**, **“¡Ese rempalago dejó todo desfrangullao a [jugador]!”**, **“¡Con ese rayo [jugador] quedó todo entelerido!”**, **“¡Ese rempalago se chumó a [jugador]!”** o **“¡Ese rempalago le rompió el ortencio a [jugador]!”**.
- **Ajustes de audio y accesibilidad**: botón **RESTABLECER AJUSTES**; volumen independiente de música, efectos y voz; **selector de voz en español**, **subtítulos del comentarista**, interruptores para sangre, partículas/humo, sacudida de cámara, **asistencia de tiro**, **ahorro de batería**, **mostrar FPS**, **modo rendimiento**, **calidad gráfica Auto/Alto/Medio/Bajo**, **límite de FPS (30/60/120)**, **zoom de cámara**, **vibración**, **alto contraste (daltonismo)** y **reducir movimiento**; **tamaño y opacidad de controles táctiles**, **modo zurdo**; **remapeo de teclas P1–P4**; botón **PROBAR SONIDO** y borrar récords. En Ajustes se muestran la GPU activa y el rendimiento en vivo (FPS, memoria JS y draw calls). Se guardan y también se abren desde la pausa. La pantalla de carga inicial muestra el progreso de precarga de modelos.

![Ajustes de audio y accesibilidad](capturas/ajustes.png)

![Copa del Barrio](capturas/copa.png)

![Partido bajo la lluvia](capturas/clima.png)

![Rayo electrocutando a un jugador](capturas/rayo.png)

![Los 8 estadios de barrio](capturas/lugares.jpg)
- **Se vale todo en este sándwich de salchicha**: sin faltas, sin offside, sin outs. La pelota nunca sale (rebota en las rejas).
- **Objetos 3D detallados (22)**: martillo, cadena, extintor, silla, casco, **palo grueso**, **presa de pavo (muslo)**, taser, **mortadela voladora**, chancla, ladrillo, pescado, sartén, manguera, rastrillo, **bolillo de tombo**, **pepino cohombro grande**, **globo de agua**, **bomba de humo**, **cáscara de plátano**, **bocina** (bocinazo que aturde en área y empuja pelota y rivales) y **cruceta** (llave de cruz metálica de 3 usos: planazo pesado que manda la pelota lejos y al agarrarla el comentarista suelta frases propias como **“¿Quién sería el hijueputa para meterle esta cruceta por el culo?”**, **“¡Cuidado, le meten esa cruceta en el Ortencio!”**, **“¡Cuidado, le dañan el sin esquinas con esa cruceta!”** o **“¡[jugador] te va a meter la cruceta por el Anastasio!”**). Cada objeto tiene su modelo 3D propio con volumen, texturas, etiquetas, remaches y detalles (la sartén hasta trae un huevo frito). Cada uno pega distinto: el globo moja y frena, la bomba aturde con humo y la cáscara de plátano queda en el piso haciéndote resbalar (la IA intenta esquivarla).

![Objetos 3D del juego](capturas/objetos.png)
- **Daño y chumados**: los golpes acumulan vida; si te noquean quedás **tirado en el piso** en una pose despatarrada y distinta para cada uno (con giro propio), estorbando la cancha. Solo te mueve un jugador vivo empujándote y seguís tirado aunque haya repetición de gol de por medio. Después de **1 minuto** entra una **enfermera** al campo con **jeringa y botiquín**, te revive con un 65% de vida y se retira; al entrar, los comentaristas sueltan una de sus frases típicas. **Se le puede pegar con objetos, taser o plancha**: si la golpeás, se asusta, sale corriendo sin curar y el chumado espera otros 25 s para la próxima enfermera.
- **Golpes y caídas con física realista:** cada golpe atenúa el movimiento con hit-stop, sacudida de cámara, sangre/partículas y un impulso direccional. El jugador sale despedido según la dirección del ataque con una pequeña elevación y gravedad, gira/inclina el cuerpo hacia donde cae, hace un rebote con polvo al tocar el piso, frena por fricción y, si queda aturdido, pasa de la reacción al golpe (`Hit_Chest`) a la caída (`Death01`) y se levanta suavemente al final; si muere conserva el impulso y queda tirado en la dirección del impacto.
- **Penales solo si quedan empatados**: si el tiempo reglamentario termina empatado se define desde el punto penal (5 tiros por equipo y muerte súbita si sigue igual). Los jugadores chumados **reviven al instante** para cobrar; arquero con **estirada animada**, **mira del palo elegido**, panel en el HUD, marcador de tiros, barra de potencia y comentarios de voz propios. Si no hay empate, el partido termina normal.
- **Optimización de rendimiento**: se liberan geometrías/materiales/texturas propias al reconstruir jugadores (cambios de equipo/copa), se congelan las matrices de todo el estadio estático, se reutilizan vectores temporales, se omiten actualizaciones de partículas/texturas cuando no cambiaron, la hinchada se anima a 30 Hz cuando está tranquila, se reducen subidas de buffers y se ofrecen perfiles de calidad, límite de FPS y diagnóstico en vivo. Además, las animaciones/rigs y los indicadores de tiro/pase/cambio se actualizan una sola vez por frame (no en cada subpaso de 90 Hz), el menú y el final no corren pasos fijos, la búsqueda de cambio de jugador y los conos de alcance no generan basura por frame, la IA reutiliza su objeto de intención y sus buffers de separación/marcas sin generar basura en cada decisión, la simulación fija pasó a 90 Hz en PC (60 Hz en táctil), y la voz grabada usa AudioContext a 24 kHz con caché de buffers y precarga de clips. Los clips GLB se recortan a 22 pistas (rotaciones de huesos principales + traslación de pelvis) y la IA actualiza su mixer a 30 Hz; la repetición graba en un anillo de frames y poses preasignados sin allocations por tick; los FX y objetos temporales de armas/partículas se reutilizan; el estadio y el decorado fusionan mallas estáticas por material, las rejas por grupo y empaquetan fachadas, carteles, vallas y letreros en atlas (de ~90 a ~40 mallas) con materiales cacheados; la ropa de cada jugador (camiseta, pantalón, medias y botines) se fusiona en una sola `SkinnedMesh` con colores por vértice, el número/nombre/escudo comparten un atlas y una malla skinned, y cejas/peinado/barba se fusionan en otra `SkinnedMesh` (sin nodos de pelo ocultos); los pickups/objetos fusionan sus piezas por material y sus anillos/haces se fusionan con color/alfa por vértice en un solo `InstancedMesh` global (1 draw); las sombras de los jugadores se dibujan en un solo `InstancedMesh` y los anillos de carga/control ocultos dejan de renderizarse (bug de visibilidad `null` corregido). El cuerpo, los ojos, las cejas/peinado/barba, la ropa y los **decals** (número, nombre y escudo con su propia textura por jugador vía sampler `uDecalMap` y atributo `aDecalUv`, con `discard` en alfa) de cada jugador se fusionan en una sola `SkinnedMesh` (`Kit_all`) con un atlas piel+pelo+ojos y una celda blanca para la ropa (los ojos repetidos en el margen libre del pelo para conservar el wrap U; el atlas sin mipmaps evita sangrado de color), incluyendo el pelo custom (afro/receding) con colores por vértice (10 skinned en vez de 20 para 10 jugadores; el nodo `Decals_all` queda como marcador oculto sin draw); las sombras de jugadores y de la pelota van en un `InstancedMesh` (la sombra de la pelota queda a nivel del piso); el estadio y la ciudad fusionan además todas las mallas opacas sin textura por perfil de sombreado con color por vértice (incluidos los materiales emisivos sin textura horneados al lote `basic`) (estadio ~40→~20 mallas, con los 4 halos de torres de luz en un solo `Points`, y ciudad 8→1), comparten la textura/material de los murales laterales para dibujarlos en una sola malla, fusionan las cintas de ambos postes y de los dos arcos en una sola malla con color por vértice, las dos redes de arco en un solo `LineSegments` y las rejas de ambos lados en dos mallas globales (cadena + barrotes en el lote de color por vértice), mientras la hinchada/efectos siguen en lotes instanciados. Los anillos de control interior y exterior de cada jugador humano se fusionan en una sola geometría (`parts.ring`), ahorrando 1 draw por jugador controlado. Los objetos/pickups y objetos en mano fusionan sus piezas opacas sin textura en 1-2 mallas con color por vértice (perfil metal/mate) y sus luces emisivas sin textura en 1 malla unlit con color por vértice (p. ej. el taser en mano pasa de 8 a 3 draws). Además todos los materiales transparentes a doble cara (decals, anillos/indicadores, FX, rejas, atlas y props) llevan `forceSinglePass`, eliminando el pase de caras traseras (~17 draws menos). Las estrellas y la luna del cielo se dibujan juntas en **1 solo `Points`** (`aKind`, `aPointSize` y textura lunar para la luna, estrella procedural para las demás). La hinchada completa (cuerpo, cabeza, pelo y ambos brazos) se fusiona en **1 sola `InstancedMesh`** con atributos por instancia (`aWidth`, `aHairS`, `aRaise`, colores de ropa/piel/pelo) y un shader propio (`aPart`, 4 draws → 1 y un único buffer de matrices). El lote de anillos/haces (`pickupFx`) y el lote de pickups solo suben matrices/colores cuando cambia la lista activa (spawn/recogida/cambio de visibilidad), no cada frame. Los pickups activos se dibujan en un **lote dinámico fusionado por material compartido** con atributos por vértice `aBase`/`aPhase` y shader de giro/flotación (los materiales sólidos sin textura, tengan o no color por vértice, se hornean al mismo bucket metal/mate o basic; 4–5 pickups pasan de ~8–10 draws a ~4–5 según sus materiales); cada tipo de objeto tiene una **plantilla cacheada** que se construye/fusiona una sola vez (sin geometría ni merge por pickup individual, sin animar modelos ocultos: menos CPU, GC y memoria GPU). El polvo flotante y los 4 halos de las torres de luz comparten **1 solo `Points`** (`aKind`, `aPointSize`, color/alfa por vértice y animación de rotación/bob del polvo en el vertex shader; 2→1 draw). En calidad baja queda en ~40–44 draw calls y ~46–50 geometrías en calma (41/47 medidos) y suma 1–2 draws con FX/estela activos (antes ~350 draw calls). Las partículas de FX (`Points` de 420) se ocultan cuando no hay ninguna activa (ahorra su draw en calma/menú) y se vuelven a mostrar al disparar efectos. La estela de la pelota (`Line`) se oculta al frenar (y se limpia en vez de quedar congelada) y solo se dibuja mientras la pelota viaja rápido. La tarjeta de un chumado muestra la cuenta regresiva de la enfermera.

![Jugadores caídos tirados en el piso](capturas/caidos.png)
- **Control Xbox estilo FIFA**: X disparo/cubrirse, A pase corto, Y pase largo/arquero, B centro/objeto/planchazo, RT sprint, **LT cambio de jugador en defensa**.
- **Tiro cargado y BOMBAZO**: mantené **X** cerca de la pelota; la barra sube **SUAVE → MEDIO → DURO → BOMBAZO** y al soltar le pegás con más fuerza y **efecto Magnus real** (la pelota se curva en el aire, con más comba y arrastre según la velocidad). Con carga completa (≥90%) el remate entra en modo **BOMBAZO**: más velocidad, trayectoria más plana, más comba, chispas/onda y sacudida; el arquero tiene menos alcance efectivo y más retraso de reacción cuanto más fuerte llega el disparo. Un toque rápido es un remate suave. Mientras cargás, mové el stick para elegir el palo: una **mira** en el arco rival te muestra exactamente dónde va a entrar el disparo y a más carga más se acerca al palo. Al cargar **B** también aparece un **cono en el piso** con el alcance y la dirección del objeto o de la plancha. Con **asistencia de tiro** activada, el stick snapea al palo elegido.
- **Física de pelota y arquero más reales**: gravedad, rebotes en el piso, rodadura, resistencia del aire, efecto Magnus dependiente de la velocidad y choques en **postes y travesaño**; el arquero ataja con alcance reducido ante bombazos y **despeja la pelota hacia la cancha** en vez de dejarla viva dentro del arco. Los rivales bloquean disparos con rebote relativo según su inercia. La movida tiene **inercia vectorial real** (el avance acelera rápido pero la componente lateral del cuerpo tarda en morir, así que doblar a velocidad describe una curva), **sprint progresivo** (cambio de ritmo inicial y ~0.5 s hasta el tope), **planta el pie con polvo** al girar brusco y **frenada con peso** desde sprint (desliza antes de clavar los pies); a sprint el cuerpo **gira más pesado** y al plantar el pie en el pivote recupera agilidad, pero **frenar en seco un 180° cuesta más envión** que un quiebre de 90°; al **cargar el disparo** el cuerpo gira más plantado, y por debajo de 24 de stamina las **piernas cansadas arrancan y giran más lento**. El **torso entra al quiebre con resortes subamortiguados de balanceo y cabeceo** (se inclina, se pasa un poco y se asienta; al parar frena hacia atrás) y **llevar la pelota pegada al pie resta un poco de velocidad**. El **choque hombro a hombro usa el peso corporal**: el grandote corre al chiquito, el liviano sale despedido y ambos quedan un instante **desbalanceados** (arrancan y giran más lento mientras se recompone) inclinando el torso. Los **quiebres bruscos y frenazos** también gastan un poco de stamina y llevar la pelota hace girar un poco más pesado. Con **lluvia la cancha mojada agarra menos**: arranca más suave, desliza más en los quiebres, el derrape aparece antes y la frenada es más larga. Al correr las **pisadas levantan polvito**; con lluvia **salpican agua** y la **plancha desliza más lejos**, dura más y cuesta un poco más recuperarse. Cada plancha **gasta stamina** (más si va cargada). Con las **piernas cansadas el tiro sale más débil**, y si patea **desbalanceado por un choque** sale mordido y más alto. Si queda **malherido** (≤30% de vida), el jugador **cojea**: arranca y gira más lento y el torso se balancea al caminar. La **complexión también pesa**: los gorditos son más pesados y empujan más pero arrancan/giran más pesados y **gastan más stamina / recuperan menos**; los flacos son más livianos, rápidos, ágiles y **aguantan más el sprint**. La stamina recupera más rápido quieto que trotando; la plancha pierde envión al final y la pelota se lleva con **toques rítmicos** (la pierna acompaña al correr y el control es menos magnético) en vez de quedar pegada al pie.
- **Cabezazo y chilena**: con la pelota en el aire, un toque rápido de **X** remata de cabeza hacia abajo; si la pelota viene más alta sale una **chilena**.
- **Pared / uno-dos**: cuando le pasás con **A** a un compañero IA, el receptor te devuelve la pared si seguís corriendo; los AI también encadenan paredes.
- **Barrida dirigida**: al cargar **B** para la plancha, el stick elige la dirección; el cono del piso muestra hacia dónde salís.
- **Arquero con LT**: si la pelota está cerca de tu área, **LT/LB** también puede tomar al arquero; desde el arquero, LT vuelve al jugador de campo más cercano.

![Mira de tiro en el arco](capturas/apuntado.png)
- **Control de pelota**: al correr, la pelota queda al pie (más adelante si esprintás) y no se escapa. Al cargar el tiro se pega al pie, y el disparo sale con toda la potencia sin que la gambeta lo frene.
- **Volea**: si la pelota viene en el aire, el disparo sale más fuerte y con más comba.
- **Stamina visible**: sobre el jugador controlado aparece una barra de aire cuando corre; se pone amarilla y roja al agotarse, y no puede esprintar hasta recuperarse.
- **Amague con LT/LB**: con la pelota, LT/LB hace un quiebre rápido hacia donde apuntás; gasta stamina y tiene una recarga corta. Defendiendo sigue sirviendo para cambiar de jugador. Si dejás atrás a un rival, recuperás **8 de aire** y el comentarista grita **“¡Oleee Meloyo!”**; si el rival es chico, grita **“¡Olee Meloyito!”**.
- **Buffer de acciones**: si apretás pase o plancha justo antes de salir de un aturdimiento, el juego guarda la orden **0,18 s** y la ejecuta apenas te recuperás.
- **Pedo con LT + RT**: mantené los dos un ratico y el jugador suelta una nube verde de humo y un aro apestoso que empuja y frena a los rivales. Tiene recarga de 6 segundos y frases como **“Salve el alma, porque el cuerpo ya está podrido”**, **“Cochino hijueputa”** o **“Me hizo llorar ese pedo”**.

![Pedo con humo verde](capturas/pedo.png)
- **Primer toque**: si estás parado y llega una pelota de tu equipo, la domás en vez de que rebote.
- **Objetos apuntados**: con el stick elegís hacia dónde barés, pegás o tirás el objeto.
- **Pase dirigido**: con la pelota, **A** pasa al compañero hacia donde apuntás con el stick; un anillo de tu color marca al receptor. Sin stick, elige el pase más adelantado.
- **Vista previa del LT**: cuando defendés o la pelota está suelta, ese mismo anillo marca al compañero que tomarías al pulsar **LT/LB**.
- **Selección clara**: el jugador controlado lleva una **flecha flotante**, un **anillo exterior** y la etiqueta **P1/P2/P3/P4** con color propio (P1 azul, P2 amarillo, P3 rosa, P4 verde; P1 entra por defecto al equipo azul). La tarjeta del HUD usa el mismo color.
- **Radar en pantalla**: muestra la cancha, la pelota, todos los jugadores y el aro de color de los que controlás.
- **Auto-control y selección de jugador**: con un solo humano por equipo, al recuperar la pelota el control pasa solo al compañero que la tiene; cuando defendés o la pelota está suelta, cambia automáticamente al jugador de campo más cercano a la pelota (con histéresis). **LT/LB** cambia manualmente y bloquea el auto-cambio 1,6 s para que tu elección se respete; no elige jugadores aturdidos si hay uno despierto. En Ajustes se puede activar/desactivar el **AUTO-CAMBIO DE JUGADOR**. El anillo del piso muestra a quién pasarías con LT o el receptor del pase, y una flecha flotante marca al jugador que tomarías con LT. La tarjeta además indica `LT → [jugador]`.
- **Cámaras**: CALLE (3/4 amplia), FIFA STREET (detrás del balón, low-angle), TV (cenital) y BANDA (lateral de transmisión que sigue el balón). Se cambia con **C**, desde el botón de pausa, el táctil C o el selector **CÁMARA** de Ajustes (Auto/por jugadores o fija); la elección se guarda. En penales la cámara sigue suavemente el balón desde atrás del pateador.
- **Controles táctiles** para Android/tablets: joystick + botones X/A/Y/B/LT/PEDO/II/M, con **modo rendimiento** automático, **tamaño/opacidad ajustables**, **modo zurdo**, **asistencia de tiro**, vibración configurable y ahorro de batería. La cámara se cambia desde Ajustes o desde la pausa.
- **Personajes 3D humanoides con esqueleto y animaciones reales**: modelos CC0 de Quaternius con caras, **tez negra, morena y blanca**, **afros, pelo liso, pelo largo, calvos y con entradas**, barba, y **cuerpos flacos, normales y gordos** (geometría adaptada con panza incluida). Camisetas, pantalones, medias, botines, números, nombres y escudos. Corren, trotan, esprintan, se cubren, patean, hacen plancha, caen al suelo y se recuperan con animaciones de mezcla suave (`Idle`, `Walk`, `Jog`, `Sprint`, `Crouch`, `Hit`, `Death`, `Punch`, `Roll`).
- **IA más viva**: compañeros que marcan, se desmarcan del rival cercano y hacen paredes; arqueros con predicción según dificultad. **Dificultad adaptativa**: si venís ganando por 2 goles la IA se pone un poco más dura; si vas perdiendo por 2, se relaja un poco.
- **Contragolpe**: cuando un arquero ataja un disparo o un jugador roba la pelota con plancha, su equipo entra en **CONTRAGOLPE** durante 6 s con **+10% de velocidad** y se muestra en el HUD con el color del equipo; el comentarista avisa **“¡Contragolpe!”**.
- **Pared callejera**: al recibir un pase, el anillo de pase marca al compañero que te la pasó y **A sin dirección devuelve la pared**; el receptor arranca con un impulso de velocidad y el comentarista canta **“¡Pared callejera!”**. Con un compañero IA la devolución es automática para hacer un uno-dos.
- **Festejo de gol y equipo en racha**: el goleador y un compañero hacen un bailecito (`Dance_Loop`) antes de la repetición; el MVP sigue apareciendo en la pantalla final con sus números. El equipo que convierte queda **EN RACHA** durante unos segundos (velocidad y potencia de tiro aumentadas, se acumula hasta x3 si vuelve a marcar) y se muestra una etiqueta con su color; el comentarista lo avisa por voz.
- **Regalos de la tribuna**: cada tanto la hinchada tira un objeto nuevo a un hueco libre de la cancha con aviso del comentarista (además de los objetos que aparecen solos).
- **Sonidos de ambiente por estadio**: tráfico y bocina en MercaYork, campanas en PopaYork, cielo/viento y pájaros en Caucanistan, fiesta en Guatarilla, viento frío en Tuquerres, río en Pichinguillo, vacas/gallos en El Chochal y brisa del palo en Palo Grande, todo sintetizado con WebAudio. El comentarista también saluda a cada estadio al arrancar el partido.
- **Iluminación de estadio** con sombras suaves y bloom suave para las luces y el neón.
- **Repeticiones** automáticas de los goles con cámara cinematográfica, **cámara lenta** cerca de la definición y las animaciones completas de brazos y piernas.
- **Penales** si hay empate al final del tiempo reglamentario; los chumados reviven para cobrar. La **enfermera** revive a los chumados a los 60 s con jeringa y botiquín. En los **últimos 10 segundos** suenan tics de reloj, aviso del comentarista y corneta al terminar.
- **Figura del partido**: al terminar se destaca el MVP con sus goles, asistencias, golpes, bajas y atajadas; los pases que terminan en gol cuentan asistencia y el comentarista la canta. La pausa muestra posesión, tiros y atajadas de ambos equipos en fichas separadas, y los arqueros hacen estirada animada al atajar. El marcador del HUD muestra los **escudos** de los equipos activos, y el resumen final incluye una barra visual de posesión.
- **Avisos solo por voz**: los carteles grandes de eventos (goles, objetos, desafíos, enfermera, etc.), los avisos cortos de juego (objeto agarrado, revivir) y los textos de narración (subtítulos) vienen **apagados por defecto** para no tapar la cancha; el comentarista narra cada jugada por voz. Si querés verlos, se pueden prender por separado en **Ajustes → TEXTOS EN PANTALLA** (`TEXTOS DE NARRACIÓN (SUBTÍTULOS)` y `CARTELES Y AVISOS DE EVENTOS Y GOL`). Al actualizar desde una versión anterior, se apagan una vez automáticamente.
- **Frases cuando agarra la pelota un gordito**: el comentarista suelta **“No le encuentran el rotico del culo al gordo”** o **“Maten a ese hijueputa”**.
- **Frases al llevar el balón**: cuando un jugador conduce pegado a la banda el comentarista grita **“Por la orilla, por la orilla, que se recupere Portilla”**; cuando llega al arco por el medio, avisa **“Por el medio, por el medio que Portilla ya no tiene remedio”**.
- **Comentarista de voz en español**: además de narrar goles, atajadas, objetos y bajas, reacciona al marcador con frases de **paliza**, **empate agónico** y **remontada/voltereta**; cuando entra la enfermera dice frases como **“¡Si como camina picha, qué dicha pa mi salchicha!”**, **“¡Uy, qué curvas y yo sin frenos!”**, **“¡Qué delicia para que me azucare el churro!”**, **“¡Qué rico el burro!”**, **“¡Quisiera ser baldosa para verte esa babosa!”**, **“¡Qué delicia profesor, qué delicia!”** o **“¡Está más buena que una quincena de un magistrado!”**. También dice el nombre del jugador que agarra la pelota, suelta frases de golpe, canta las **atajadas**, las **bajas** y los **objetos** que agarran (con frases especiales al agarrar el Palo Grueso, la Presa de Pavo, el Pepino, la Bocina y el Casco: **“Saca las panochas, saca las panochas”**), y cuando alguien queda con poca vida dice **“¡Yo ya me chume, yo ya ni sé!”**, **“¡Quedé todo desfrangullao, quedé angarillo!”** o **“¡[nombre] está todo desfrangullao, entelerido!”**. La voz principal son **grabaciones de voz en español** incluidas en el juego (455 clips Opus, ~1,7 MB): 215 frases fijas y 91 plantillas con nombres, objetos, equipos y números que se arman con clips grabados de nombres/items/equipos/números. No depende del TTS del sistema (que en Windows falla casi siempre) y suena igual en Windows, Linux, Android y navegador. Solo si una frase no existe en la banca (por ejemplo un equipo personalizado) intenta como respaldo el TTS nativo de Android / Web Speech API (solo voces en español); si no hay voz española, deja el subtítulo y no lee español con acento inglés. Se quitó meSpeak/eSpeak del bundle: pesaba ~3 MB y fallaba casi siempre.
- **Hinchada viva y diversa**: 240 hinchas con distintos tonos de piel, peinados/gorras, colores de ropa, tamaños y 4 estilos de festejo (aplausos, saludos, ola y saltarines), con cantos desde afuera. Cuando la cosa se pone picante se mete un **pelado** o **la abuela con la chancla** desde el público: corren con animación real de esqueleto, tienen poca vida y se les puede **golpear y matar** dentro de la cancha; quedan tirados como obstáculo con el cartel **CHUMADO**.
- **Pájaros del barrio**: bandadas con **modelo 3D de pájaro jay** (Quaternius, CC0) que cruzan el cielo durante el partido; una lleva zapatillas. El comentarista avisa con frases como **“¡Se metió el Pájaro Quema Maíz!”**, **“¡el pájaro que mea garras!”**, **“¡el pájaro que mea brasas!”** o **“¡el pájaro con suelas!”**.
- **Trosky el perro**: entra a la cancha a robar la pelota y llevársela, pero ahora corre hacia afuera y **suelta la pelota al escapar** (no se queda trabado con la pelota). Es más fácil de matar: tiene **32 de vida** (cae de un sartenazo, ladrillazo, sillazo o martillazo, o con 2–3 golpes más suaves). Al golpearlo suena un **chillido de perro estilo remix** sintetizado en WebAudio, además de soltar la pelota. Es un **Shiba Inu 3D animado** (Quaternius, CC0) con animaciones de correr (`Gallop`), idle, reacción a golpes y muerte. Dice **“¡Cojan al Trosky!”**, **“¡Perro desgraciado!”**, **“¡Perro infeliz!”**, **“¡Sueltala perro care caballo!”**, **“¡No vas a romper la bola que mas no hay!”**, **“¡Tragatela toda perra!”**, **“¡Mordele el ortencio al [jugador]!”** y **“¡Ojalá le muerda las polainas a [jugador]!”**.

![Trosky el perro](capturas/perro.png)
- Perro callejero, tribuna que reacciona, comentarios, humo, chispas, screen shake, hit-stop y audio 100 % procedural.

## Patrocinadores

Al empezar cada partido, el comentarista anuncia uno de los patrocinadores:

- **Mechas el Otro**.
- **Lácteos Barmelas**: prueba el mejor queso Barmelas.
- **Masmelos Jalo**.
- **Arepa Nochas**.
- **Panadería la Ocho**: los mejores pan ochos de la ciudad.

Los cinco carteles también aparecen en la reja del fondo de la cancha.

![Patrocinador oficial](capturas/patrocinador.png)

## Planteles

- **Azules SML:** Cilia Pretel Gallo, Davincho Chito, Elsa Polindo, Aquiles Castro y Rosa Mesa (arquera).
- **Rojos Abericanos:** Vitor Tolo, Jorge Nitales, Juanca Corrales, **Andres Bravolas** (gordo, corpulento), Edgar Gajo (suplente) y Lola Mera (arquera).
- **Verdes Panaderas:** Hetor Toleado Rico, Juan Erexion, Larry Capija, Larry Canonga y Mari Conazo (arquera).
- **Amarillos Bucarachester:** Elver Gadura, Steven Oso, Luchin Bolanos, Gabriel Cholillo y Yola Rayo (arquera).
- **Rosadas Paisa Fe:** Benito Camelo, Robert Galarga, Elsa Capunta (arquera), Yositoko Tukuka y Ailen Tejas.
- **Naranjas Callejeras:** Alma Marcela Gozo, Ema Maria Rico, Ana Lisa Melano, Cesar Noso y Debora Melo (arquera).
- **Morados del Barrio:** Elba Ginon, Elvio Lao, Kerry Copito, Zoila Cerda y Monica Galindo (arquera).
- **Dorados del Chocó:** Paco Gerte, Rosa Melpito, Susana Oria, Teodoro Elano y Rosa Melcacho (arquera).

**Tamaños y fuerza:** cada plantel mezcla **GRANDES** y **HÁBILES**. Los **GRANDES** tienen más vida, pegan más fuerte, aguantan mejor los golpes y los empujones, pero corren un poco menos. Los **HÁBILES** son más rápidos, giran mejor, tienen más stamina, cargan el tiro más rápido y llevan la pelota más pegada al pie, pero son más fáciles de tirar. En la grilla de equipos cada jugador aparece con su etiqueta **GRANDE** o **HÁBIL**.

Cada estadio tiene sus propios letreros en la reja y en las paredes: **SML**, **Se vale todo**, **DevPaul**, **Tolo Callejero** y frases típicas del lugar como **La capital del rebusque**, **Deli 24H**, **Pan de bono**, **La ciudad blanca**, **Tierra del Cauca**, **Fiestas de mi pueblo**, **Tierra de volcanes**, **Pescado frito**, **Finca y gol** o **Guadua**.

Cuando alguien hace un gol, además del nombre del goleador suena uno de los letreros: **¡Sacalo marrano!**, **¡Yo ya me chume!**, **¡Bienvenidos a la Patria Milagro!**, **¡Hoy me emborracho, picho y peleo!**, **¡Te comiste ese gol con papas a la francesa y salsa rosada!**, **¡Sacale la una!**, **¡Hetor Tolazo...!**, **¡Tócámela a ver, Gabriel!**, **¡Sácamela a ver, Gabriel!**, **¡Pónemela a ver, Gabriel!**, **¡Muéstramela a ver, Gabriel!**, **¡Métemela a ver, Gabriel!**, **¡Ven a Mbappé y se hacen popó!**, **¡Manos de mantequilla!**, **¡Se chumó hasta la pecueca!**, **¡Le rebota una mortadela en las patas!**, **¡Cristo Lolaver!**, **¡Verdad de Cristo!**, **¡Un diablo se cayó al agua!**, **¡Messi Medio sin Chumar!**, **¡Messi Medio sin Campurrear!** o **¡Boris el Animal!**.

## Cómo jugar en Windows (app nativa instalable)

> **Actualizar en Windows:** después de `git pull`, volvé a ejecutar el **`windows/TOLO-CALLEJERO-3D-Setup.exe`** actualizado. El código fuente por sí solo no cambia la app instalada: el instalador reemplaza los archivos de la aplicación y conserva tus ajustes/récords guardados. La app fuerza la **GPU dedicada** (`force_high_performance_gpu`, ANGLE D3D11, rasterizado GPU) para usar una Nvidia/AMD en vez de la integrada; en **Ajustes** se muestra la GPU activa (por ejemplo `GPU: NVIDIA GeForce RTX 5070`). También se liberan las geometrías de objetos/partículas y nodos de audio para evitar fugas en partidas largas, se baja sola la calidad si hiciera falta y la ventana se recupera si el renderer o la GPU se cuelgan.

Hay un instalador nativo listo para Windows 10/11 de 64 bits:

**[`windows/TOLO-CALLEJERO-3D-Setup.exe`](windows/TOLO-CALLEJERO-3D-Setup.exe)** (~74 MB)

1. Descargá el instalador y hacé doble clic.
2. Seguí los pasos del instalador (se instala por usuario en `%LOCALAPPDATA%\Programs\TOLO CALLEJERO 3D`).
3. Se crean accesos directos en el **Escritorio** y el **menú Inicio**.
4. Abrilo y jugá: es una **ventana nativa propia** con su propio motor incluido, **sin navegador, sin barra de direcciones y sin pestañas**. No necesita internet ni Edge/Chrome instalados.
5. Se desinstala desde **Inicio → Desinstalar TOLO CALLEJERO 3D** o desde **Configuración → Aplicaciones**.

- **F11** alterna entre pantalla completa y ventana.
- **Alt + F4** cierra el juego.
- Incluye los modelos 3D, texturas, animaciones, sonido y voz interna; todo funciona **offline**.
- La app pesa ~74 MB porque incluye su runtime gráfico propio.

### Alternativa sin instalar (navegador)

La carpeta también se puede abrir sin instalar nada: doble clic en **`JUGAR.bat`** (abre Edge/Chrome en modo aplicación) o abrí **`index.html`** con Chrome/Edge. Los modelos 3D, texturas, animaciones, sonido y voz interna van incluidos en `game.bundle.js` y funcionan también con `file://`.

### Linux (app nativa instalable, sin navegador)

Hay un paquete nativo listo para Linux x64:

**[`linux/TOLO-CALLEJERO-3D-linux-x64.tar.xz`](linux/TOLO-CALLEJERO-3D-linux-x64.tar.xz)** (~71 MB)

```bash
tar -xJf TOLO-CALLEJERO-3D-linux-x64.tar.xz
cd TOLO-CALLEJERO-3D-linux-x64
./install.sh
```

- Instala **para tu usuario sin root** en `~/.local/share/tolo-callejero-3d`.
- Crea el acceso en el menú de aplicaciones como **TOLO CALLEJERO 3D**.
- Crea el comando `tolo-callejero-3d` en `~/.local/bin` (si no está en tu `PATH`, ejecutá `~/.local/bin/tolo-callejero-3d`).
- Corre en una **ventana nativa propia** con su propio motor Electron, **sin abrir Chrome/Chromium**. Funciona offline.
- **F11** alterna pantalla completa/ventana.
- También se puede probar sin instalar ejecutando `./app/tolo-callejero-3d`.
- Desinstalar: `bash ~/.local/share/tolo-callejero-3d/uninstall.sh`.
- Además se genera un paquete **.deb**: `linux/tolo-callejero-3d_1.0.0_amd64.deb` (`sudo apt install ./tolo-callejero-3d_1.0.0_amd64.deb`) y un **AppImage** portable: `linux/TOLO-CALLEJERO-3D-x86_64.AppImage` (`chmod +x` y ejecutar; si no tenés FUSE: `--appimage-extract-and-run`).

### Alternativa en Linux con navegador

También sigue disponible `./JUGAR.sh` (abre Chrome/Chromium en modo aplicación) o abrí `index.html` con `google-chrome`, `chromium` o `xdg-open`.

Para las narraciones, el juego usa las **grabaciones incluidas** (no necesita voces del sistema). En **AJUSTES** se ve el estado (`GRABACIONES EN ESPAÑOL · 455 clips`) y está el botón **PROBAR VOZ**.

![Jugar en red en Android](capturas/red.png)

## Jugar en red en Android (WiFi o Bluetooth)

Desde el menú **JUGAR EN RED** dos celulares Android pueden jugar un partido entre sí:

### Por WiFi / LAN (misma red)
1. Conectá ambos celulares al **mismo WiFi**.
2. Uno toca **JUGAR EN RED → WIFI / LAN → CREAR PARTIDA (HOST)**; se muestra su IP local, por ejemplo `192.168.1.23:8765`.
3. El otro escribe esa IP y toca **UNIRSE**.
4. Antes de iniciar, el host puede elegir **Equipo A, Equipo B, Estadio, Clima y Duración** para la partida en red.
5. Cuando conectan, el host toca **INICIAR PARTIDA EN RED**.

### Por Bluetooth
1. Emparejá ambos celulares desde **Ajustes de Android → Bluetooth**.
2. Uno toca **JUGAR EN RED → BLUETOOTH → CREAR PARTIDA (BLUETOOTH)**.
3. El otro toca **BUSCAR EMPAREJADOS** y luego el nombre del celular del host.

### Cómo juega cada uno
- **Host = P1 (equipo A)** · **Invitado = P2 (equipo B)**.
- El host corre la simulación y manda el estado; el invitado manda sus controles (joystick y botones táctiles). Ambos ven la misma cancha, estadio, marcador, objetos, perro y festejos.
- Se juega **en la misma red WiFi local o por Bluetooth**, no por internet entre redes distintas.
- **Ping en pantalla**: arriba a la derecha se muestra `RED · XX ms` mientras estás conectado.
- **Reconexión automática**: si se corta la conexión, la partida se pausa y el invitado reintenta conectarse durante ~18 s; si vuelve, se reanuda donde estaba. Si no vuelve, ambos vuelven al menú.
- En Android 12+ aceptá el permiso de **Bluetooth** al abrir la app.
- En navegador/escritorio el botón de red funciona en **modo demo local** entre pestañas del mismo equipo para probar la interfaz; la red real WiFi/Bluetooth usa el puente nativo del APK (`AndroidNet`). En partida hay **mensajes rápidos** (botones táctiles o teclas 1/2/3) y se recuerda la última IP del host.

### APK para Android (instalación directa)

Hay un APK listo para instalar:

**[`apk/TOLO-CALLEJERO.apk`](apk/TOLO-CALLEJERO.apk)**

1. Pasá el APK al teléfono (cable, WhatsApp, Drive, etc.).
2. Abrilo desde el administrador de archivos.
3. Si Android pide permiso para instalar apps desconocidas, aceptalo.
4. Instalá y abrí **TOLO CALLEJERO**.

- Requiere **Android 7.0 o superior** (API 24).
- Está firmado como **release** con la clave estable del proyecto (`android/tolo-release.keystore`; se puede cambiar con variables de entorno `TOLO_RELEASE_STORE`, `TOLO_RELEASE_PASS`, etc.).
- En Android 12+ pedirá permiso de **Bluetooth** para el multijugador local; el WiFi/LAN funciona con ambos equipos en la misma red.
- Las repeticiones se guardan/comparten con **AndroidMedia** (`MediaBridge.java`) en `Movies/TOLO CALLEJERO 3D` (Android 10+).
- No necesita internet: el juego, los assets y el bundle van adentro del APK.
- Arranca en horizontal, pantalla completa y con los controles táctiles activados.
- La voz en español usa el motor de habla del teléfono.
- Para volver atrás: **Atrás** pausa; **Atrás** otra vez en menos de 2 segundos sale.

Para reconstruirlo (necesitás Android SDK + JDK):

```bash
./android/build-apk.sh
```

El script genera de nuevo `apk/TOLO-CALLEJERO.apk`, sin Android Studio ni Gradle.

### Android / tablet

El juego también corre en Chrome/Edge de Android. Hay dos formas de abrirlo:

**A) Servirlo desde la PC (misma Wi-Fi):**

```bash
cd /home/devpaul/Documents/dev_projects/DevPaul/soccer_tolo
python3 -m http.server 8099 --bind 0.0.0.0
```

En el teléfono, abrí `http://IP_DE_TU_PC:8099`.

**B) Subirlo a un hosting estático** (Netlify Drop, GitHub Pages, etc.) y abrir la URL desde el teléfono.

- En Android hay **controles táctiles para 1 jugador** (P1), que ya queda listo en el lobby para elegir equipo. La IA completa los equipos. En el APK también podés jugar **2 celulares por WiFi local o Bluetooth** desde **JUGAR EN RED**; y personalizar tamaño/opacidad, modo zurdo, asistencia de tiro, ahorro de batería y vibración en Ajustes.
- Tocá **JUGAR** y el juego intenta entrar en pantalla completa y bloquear horizontal.
- Si no gira, girá el teléfono: aparece un cartel que lo pide.
- También podés conectar un mando Xbox por Bluetooth; con eso sumás P2–P4.
- La primera vez tocá la pantalla para habilitar el audio.

![Controles táctiles](capturas/android.png)

### Controles táctiles

| Zona | Acción |
|---|---|
| Joystick izquierdo | Mover |
| **X** | Disparar; mantener = cargar fuerza |
| **A** | Pase corto |
| **Y** | Pase largo / mantener = sale el arquero |
| **B** | Centro / objeto / plancha; mantener = brutal |
| **PEDO** | Echar el pedo directamente con un toque |
| **LT** | Cambiar al jugador más cercano (defendiendo) |
| **II** | Pausa |
| **M** | Sonido on/off |

En pantalla, **X** queda a la izquierda y **B** a la derecha, igual que en el mando de Xbox. **PEDO** está arriba a la derecha, **M** abajo a la izquierda y **II** abajo a la derecha; no hay botón de cámara en los controles táctiles (se cambia desde Ajustes o la pausa).

**Rendimiento y temperatura:** en táctil/Android se activa automáticamente el modo bajo (sin sombras dinámicas, sin bloom, pixel ratio 1, 3 luces en vez de 8, menos partículas/lluvia y hinchada animada a 15–24 Hz) y el límite de FPS por defecto es **30** para evitar que el teléfono se caliente; si el equipo no llega a los 30 FPS, la resolución interna baja sola (calidad automática). En Windows/escritorio se actualiza el mapa de sombras a 30 Hz con sombras PCF más livianas, el DPR se limita a 1.5, los menús/pausa se dibujan a 30 FPS, la repetición se graba a 20 Hz y la calidad adaptativa detecta bajones de FPS o tirones para pasar a calidad media/baja (menos resolución, sin sombras ni bloom). Se puede forzar el modo bajo con `?low=1` o desactivar en táctil con `?low=0`; `?touch=1` fuerza el modo táctil en escritorio. El estado de calidad actual aparece en Ajustes junto a FPS, memoria y draw calls. En móvil además se recortan draw calls (menos edificios/ventanas y props decorativos, solo torres de luz, jugadores 3D ocultos tras el menú), se desactivan los `backdrop-filter` que recalculaban blur sobre WebGL cada frame, la hinchada queda congelada mientras no hay emoción, el menú se anima a 15 FPS con simulación liviana, la pausa a 10 FPS y el paso de física baja a 60 Hz; los menús/pausa de escritorio actualizan sombras a 10 Hz y se precompilan todos los shaders (incluidos los 22 objetos) al arrancar para evitar el tirón inicial.

> Para Windows hay instalador nativo en `windows/TOLO-CALLEJERO-3D-Setup.exe`. Para Android, usá el APK de `apk/TOLO-CALLEJERO.apk`.

### Menú

![Selección de equipos y alineaciones](capturas/equipos.png)

- Cada jugador pulsa **su botón de tiro** para entrar, o hace **clic en un cartel LIBRE** del lobby:
  - P1 `ESPACIO` · P2 `.` · P3 `U` · P4 `NUMPAD 0`
  - Mando Xbox: cualquier botón de cara (**A/B/X/Y**).
- **Arranque rápido**: si nadie entró todavía, el botón principal dice **JUGAR 1 JUGADOR** y te mete como P1 (también con **ENTER/START**).
- **Guía rápida**: el botón **CÓMO JUGAR** (o la tecla **H** en el menú o la pausa) abre una guía con controles, defensa, trucos, objetos, cámara y teclado. En la pausa también está el botón **GUÍA**.
- Antes de empezar podés elegir equipos y ver las **alineaciones** desde el botón **ELEGIR EQUIPOS Y ALINEACIONES**. También podés ajustar **MODO**, **ESTADIO** (7 lugares de barrio), **CLIMA**, **DURACIÓN** y **DIFICULTAD**. Se guarda la última elección.
- `ENTER` o `START` para empezar (si no hay nadie, arranca directo en modo 1 jugador).
- Los equipos se balancean solos al entrar (máx. 2 humanos por equipo), pero cada jugador puede cambiarse con los botones de cada equipo del lobby, con **LB/LT** en el mando o volviendo a pulsar su botón de tiro en teclado.

![Guía rápida de cómo se juega](capturas/ayuda.png)

### Controles Xbox (modo FIFA)

| Botón | Ataque | Defensa / sin pelota |
|---|---|---|
| **X** | Disparar; mantener = cargar y mover stick = apuntar al palo | **Cubrirse**: menos daño y empuje |
| **A** | Pase corto al compañero que apuntás | — |
| **Y** | Pase largo / filtrado | Mantener: **sale el arquero** |
| **B** | Centro | **Objeto** o **planchazo**; mantener = **guascazo/planchazo brutal** |
| **RT** | Sprint | Sprint |
| **LT** | **Amague** rápido con pelota | Cambia al compañero de campo más cercano a la pelota |
| **LT + RT** | **Pedo**: humo verde que aleja y frena rivales | Mantener un ratico |
| **START** | Pausa | Pausa |

### Teclado (hasta 4)

| Jugador | Mover | X tiro | A pase corto | Y pase largo | B centro/objeto | Sprint | Cambiar |
|---|---|---|---|---|---|---|---|
| P1 | WASD | ESPACIO | E | R | Q | SHIFT | F |
| P2 | Flechas | `.` | `,` | RSHIFT | `/` | RCTRL | `\` |
| P3 | IJKL | U | O | Y | P | H | N |
| P4 | Numpad 8456 | Numpad 0 | Numpad 1 | Numpad 2 | Numpad 3 | Numpad 7 | Numpad + |

`C` cambia cámara, `M` silencia todo (incluida la voz), `H` abre/cierra la guía rápida, `ESC` pausa. Las teclas de **P1–P4** se pueden remapear desde **AJUSTES → REMAPEAR TECLAS** (se guardan en el dispositivo).

### Comentarista de voz

La voz principal usa **grabaciones en español** (Edge TTS neuronal `es-CO-GonzaloNeural`/`es-CO-SalomeNeural` generadas offline y empaquetadas como clips Opus): no depende del TTS del dispositivo. Son 215 frases fijas, 91 plantillas y clips de 41 nombres, 21 objetos grabados (la cruceta nueva usa respaldo TTS), equipos y números. Las frases con placeholders se empalman con WebAudio sin huecos. El TTS del sistema (`TextToSpeech` en Android, Web Speech API en navegador) queda solo como respaldo para frases no grabadas (p. ej. nombres de equipos personalizados); si no hay voz española, el juego sigue funcionando con subtítulo y sin leer español con acento inglés. meSpeak/eSpeak fue eliminado del bundle. En los goles también puede soltar **“¡Manos de mantequilla!”**, **“¡Se chumó hasta la pecueca!”**, **“¡Le rebota una mortadela en las patas!”** o **“¡Sácalo, marrano!”**. Frases de golpe incluidas: **¡Casi lo mata!**, **¡Le pegó en las polainas!**, **¡Se chumó hasta la pecueca!**, **¡Sácalo, marrano!**, **¡Feliz Navidad, inmundo animal!**, **¡Bienvenido a la Patria Milagro!**, **¡Casi le arranca la pierna!**, **¡Infeliz desgraciado animal!**, **¡Tócámela a ver, Gabriel!**, **¡Sácamela a ver, Gabriel!**, **¡Pónemela a ver, Gabriel!**, **¡Muéstramela a ver, Gabriel!**, **¡Métemela a ver, Gabriel!**, **¡Ven a Mbappé y se hacen popó!**, **¡Cristo Lolaver!**, **¡Verdad de Cristo!**, **¡Un diablo se cayó al agua!**, **¡En la cabeza no, caballo!**, **¡Veseputa!**, **¡Le rompieron el sin esquinas!**, **¡Le florecieron el Ortencio a [jugador]!**, **¡Le florecieron el Ortega!**, **¡Le florecieron el rasca y huele!**, **¡Le quebraron el rasca y huele!**, **¡Le dieron por atrás!**, **¡Ay bruta, me pegaste muy duro!**, **¡Bruusco animal!**, **¡Estúpida, me pegaste duro!**, **¡Chooo niño, así tan brusco no!**, **¡Me descalabraste el cerebelo!**, **¡Quedé caminando con las BasHue!**, **¡Me dejaste viringo!**, **¡Le quebraron el tres narices!**, **¡Casi le quiebran la venavarice!**, **¡Ese muchacho patea con las 2 patas!**, **¡A [jugador] le gusta de res y de cerdo!**, **¡A [jugador] se le entra el aguita por el patio!**, **¡[atacante] a [jugador] le resmello las natas!** o **¡La hermana Zulay se fue de culo padre!**. Cuando un jugador baja de 30% de vida: **¡Yo ya me chume, yo ya ni sé!**, **¡Quedé todo desfrangullao, quedé angarillo!** o **¡[nombre] está todo desfrangullao, entelerido!**.

## Mecánicas

![HUD con ayuda contextual](capturas/hud.png)

- **Ayuda contextual**: la tarjeta de cada jugador te dice qué puede hacer en ese momento (tirar, pasar, centro, plancha, cubrirse, usar objeto o soltar el sprint si se quedó sin aire). Cambia sola según la situación.
- **Pausa completa**: al pausar ves el marcador, el reloj, los escudos, el estadio/clima/modo/dificultad, las estadísticas de tus jugadores, el botón **GUÍA** y un recordatorio de todos los controles.
- **Indicadores en el HUD**: la tarjeta de cada jugador muestra **AMAGUE** (LT) y **PEDO** (LT+RT) listos, cargando o en recarga con segundos; el reloj se pone rojo y late en los últimos 15 segundos.
- **Vida**: 120 normal, 145 los grandes y 100 los hábiles. Los objetos y las planchas hacen daño; el casco bloquea un golpe; cubrirse reduce el daño. Si te dejan chumado, a los 60 s viene la enfermera con jeringa y botiquín a revivirte.
- **Chumados**: quedan en el suelo, bloquean pelota y jugadores, y se pueden empujar con el cuerpo. No desaparecen hasta la revancha.
- **Pelota suelta al golpe**: si le pegás a un jugador, la pelota sale despedida con fuerza y el golpeado no la puede volver a agarrar por un segundo. Los objetos, la plancha, el taser y la mortadela la sueltan.
- **Sangre de cartoon**: cada golpe deja salpicaduras rojas y manchas en la cancha. Se limpian al empezar otro partido.
- **Daño visible**: cada golpe muestra un número flotante con el daño real; los golpes pesados salen más grandes y con el color del objeto.
- **Objetos**: aparecen en puntos fijos de la cancha cada pocos segundos. Se recogen caminando. Los golpes pueden hacer que el rival suelte el objeto. La **mortadela** se tira a distancia y rebota en las patas.
- **Arquero**: la IA lo controla; con **Y sostenido** y sin posesión, sale a la desesperada. Suma **atajadas** (se ven en el MVP y las estadísticas finales) y el comentarista las canta. Si lo matan, queda el arco abierto.
- **Cambio de control**: **LT/LB** pasa al compañero de campo más cercano a la pelota mientras defendés; un anillo de tu color te muestra a quién vas a tomar. Si tu jugador cae, el control salta solo al más cercano; si no queda nadie de campo, al arquero. Con un solo humano por equipo, al tener la pelota el control sigue automáticamente al portador y, cuando defendés o la pelota está suelta, cambia solo al más cercano a la pelota (con recarga de 0,55 s para no parpadear; ideal para Android táctil).
- **Pase al espacio**: si apuntás claramente hacia otro lado, el pase sale hacia esa dirección en vez de buscar al compañero más cercano. Los pases cortos y largos calculan una pequeña ventaja para el receptor que viene corriendo y habilitan la **pared** con el receptor IA.
- **Plancha**: además de barrer rivales, si pasa cerca de una pelota suelta la pica hacia adelante una vez. Sirve para robar sin depender del choque.
- **Balón**: física 3D con gravedad, rebote, **efecto Magnus real** según el palo elegido, estela y paredes. Es imposible que salga del recinto.
- **Repetición más completa**: el replay muestra también al perro Trosky y conserva la sangre y los aros del pedo en la cancha.
- **IA reactiva**: los rivales se apartan de las zonas apestosas, atacan al perro si les roba la pelota y se alejan si anda cerca; el perro también se espanta con el pedo.
- **Partido**: 3 minutos (2 o 5 opcionales); empate → penales. Los chumados reviven para cobrar y también tras 60 s con la enfermera.

### Objetos y daño

| Objeto | Daño | Usos | Detalle |
|---|---:|---:|---|
| Silla | 48 | 1 | Sillazo brutal, se rompe |
| Ladrillo | 42 | 1 | Pesado, corto y demoledor |
| Sartén | 36 | 2 | Hierro con ruido y empuje |
| Martillo | 34 | 2 | Mazazo y onda de choque |
| Bolillo de Tombo | 32 | 3 | Macana policial de alcance medio |
| Pepino Cohombro Grande | 28 | 2 | Cohombro gigante, pega e incomoda |
| Pescado | 24 | 3 | Pega y deja lento al rival |
| Palo Grueso | 22 | 3 | Alcance largo |
| Presa de Pavo (Muslo) | 26 | 2 | Muslo contundente |
| Taser | 20 | 3 | Aturde y electrocuta |
| Mortadela | 20 | 2 | Se tira a distancia |
| Rastrillo | 18 | 3 | Alcance largo y peinada |
| Chancla | 14 | 5 | Rápida, suave y humillante |
| Cadena | 12 | 3 | Enreda y frena |
| Extintor | 10 | 2 | Humo y empuje para todos |
| Bocina | 12 | 2 | Bocinazo en área: aturde, empuja pelota y rivales |
| Cruceta | 38 | 3 | Llave de cruz pesada: planazo que manda la pelota lejos y frase propia al agarrarla |
| Manguera | 8 | 4 | Muy larga, moja y empuja |
| Globo de Agua | 8 | 2 | Moja, empuja y deja lento al rival |
| Bomba de Humo | 4 | 2 | Nube espesa que aturde a los rivales |
| Casco | 0 | 1 | Escudo y cabezazo |

Con la **chancla**, el comentarista suelta: **«Es que uste le pega muy duro con esa chancla»**.

Al agarrar el **Pepino Cohombro Grande**, el comentarista avisa: **«¡Cuidado con ese pepino porque peligra el ortencio!»**, **«¡Cuidado con ese pepino porque peligra el ortega!»**, **«¡Cuidado con ese pepino porque peligra el Anuel doble A!»** o **«¡Ese pepino se lo van a poner en el ortencio!»**.

![Sangre de cartoon en la cancha](capturas/sangre.png)

![Pausa con marcador y ayuda rápida](capturas/pausa.png)

## Estructura

```
soccer_tolo/
├── index.html            # UI y canvas
├── css/estilo.css         # HUD, menú, pausa, fin, carteles
├── src/
│   ├── main.js            # arranque, loop, resize, teclas globales
│   ├── game.js            # estados, reglas, goles, penales, enfermera, repeticiones, daño
│   ├── entities.js        # jugador, pelota, pickups, vida/muerte
│   ├── ai.js              # arqueros y jugadores IA
│   ├── models.js          # personajes (GLB con respaldo procedural), objetos, pelota, iconos SVG
│   ├── rigged.js          # carga de GLB, esqueleto, ropa, animaciones y peinados
│   ├── creatures.js       # perro Shiba Inu animado y pájaro 3D con sus animaciones
│   ├── world.js           # cancha, rejas, arcos, tribuna, luces y cambio de estadio
│   ├── venues.js          # 8 estadios: texturas de cancha/muros, carteles y fondos 3D
│   ├── camera.js          # cámara CALLE / FIFA STREET / TV
│   ├── fx.js              # partículas, humo, rayos, ondas, estelas
│   ├── audio.js           # WebAudio procedural (SFX, música, tribuna, ambientes por estadio)
│   ├── net.js             # multijugador local: host/snapshots, ping, reconexión, WiFi y Bluetooth
│   ├── replay.js          # grabación de repeticiones WebM desde el canvas
│   ├── nurse.js           # modelo 3D de la enfermera con jeringa y botiquín
│   ├── input.js           # teclado 4P + gamepads Xbox
│   ├── ui.js              # menú, HUD, pausa, fin, confeti
│   ├── const.js           # constantes, roster, objetos, teclas y estadios
│   └── utils.js           # matemática y helpers
├── assets/models/         # personajes, perro, pájaro y animaciones GLB (Quaternius, CC0)
├── build.mjs              # build de esbuild que embebe los GLB en el bundle
├── game.bundle.js         # build listo para jugar (Three.js + modelos incluidos)
├── JUGAR.bat              # lanzador Windows
├── JUGAR.sh               # lanzador Linux
├── LEEME.txt              # instrucciones para jugadores
├── capturas/              # capturas del juego
├── windows/               # app nativa Windows (Electron + instalador NSIS)
│   ├── main.cjs           # proceso principal de Electron
│   ├── installer.nsi      # script del instalador NSIS
│   ├── build-windows.mjs  # build del instalador sin necesitar Windows/Wine
│   ├── icon.ico           # icono de la app e instalador
│   ├── icon.png           # icono para Linux
│   └── TOLO-CALLEJERO-3D-Setup.exe  # instalador listo
├── linux/                 # app nativa Linux (Electron + instalador para usuario)
│   ├── build-linux.mjs    # build del paquete tar.xz y .deb
│   ├── install.sh         # instalador sin root
│   ├── uninstall.sh       # desinstalador
│   ├── TOLO-CALLEJERO-3D-linux-x64.tar.xz  # paquete portable listo
│   ├── tolo-callejero-3d_1.0.0_amd64.deb   # paquete .deb listo
│   └── TOLO-CALLEJERO-3D-x86_64.AppImage   # AppImage listo
├── tests/
│   └── smoke.mjs          # 98 pruebas de humo automatizadas (Chromium headless)
├── package.json           # build reproducible con esbuild, Electron Packager y tests
└── LICENSE
```

## Desarrollo

```bash
npm install
npm run build          # bundle minificado
npm run build:debug    # bundle legible
npm run build:windows  # instalador nativo de Windows (descarga Electron + NSIS)
npm run build:linux    # paquete nativo Linux x64 (.tar.xz con instalador + .deb)
APPIMAGETOOL=/ruta/appimagetool npm run build:appimage  # AppImage portable
npm run build:apk      # APK de Android firmado release (requiere SDK)
npm run serve          # http://127.0.0.1:8099
npm test               # pruebas de humo (requiere Chromium/Chrome)
```

Los builds nativos usan **Electron 32** (Windows x64 con NSIS 3.13; Linux x64 con tar.xz, `.deb` y AppImage) y se generan sin Wine ni Windows. El APK se firma como release con `android/tolo-release.keystore` (se puede cambiar con `TOLO_RELEASE_STORE`, `TOLO_RELEASE_PASS`, etc.). Las pruebas de humo usan Chromium headless vía `puppeteer-core`. Si falta `node_modules`, ejecutá `npm install` antes.

- Three.js r170 + esbuild. Sin frameworks de UI.
- El bundle es un IIFE clásico para que funcione también abriendo `index.html` con `file://`.
- `build.mjs` embebe `assets/models/*.glb` como data URL base64 (decodificada con `atob`, compatible con navegadores, WebView de Android y Electron): no hace falta servidor ni red para cargar los modelos 3D.
- Si los modelos 3D no estuvieran disponibles, el juego cae automáticamente a los personajes procedurales anteriores.
- `?auto=1..4` arranca una partida de prueba con esa cantidad de jugadores.
- `?touch=1` fuerza controles táctiles; `?low=1`/`?low=0` fuerza calidad baja/alta.
- `window.__TOLO__` expone el estado para depuración, incluido `step(segundos)` para pruebas deterministas.

## Skills aplicadas

Este proyecto se construyó usando las skills de `awesome-gamedev-agent-skills` como guía:

- **prototype-fast**: alcance acotado, verbos claros (patear, golpear, cubrirse) y prueba jugable temprana.
- **game-feel**: trauma shake, hit-stop, squash de cámara, partículas, flashes y knockback.
- **input-systems**: acciones por intención, deadzone radial, gamepads hot-join, teclado 4P.
- **game-ai**: percepción → decisión → steering, arquero con rush, reacción humana y separación.
- **camera-systems**: seguimiento exponencial independiente del framerate, look-ahead, límites y modos.
- **audio-design**: buses master/SFX/música/tribuna, variación de SFX, música adaptativa simple y ducking manual.
- **game-ui-ux**: HUD legible, cartas de jugador, menú de lobby y pausa.
- **level-design**: cancha cerrada, zonas de objetos y lectura del espacio.
- **physics-tuning**: paso fijo 90 Hz en PC (60 Hz en táctil), rebotes estables y anti-tunneling del balón.

## Créditos

Hecho por **DevPaul** con Three.js, WebAudio y ganas de romper todo.  
Inspirado en el fútbol callejero y en FIFA Street.

**Personajes, perro, pájaro y animaciones:** [Quaternius](https://quaternius.com) — *Universal Base Characters*, *Universal Animation Library*, *Ultimate Animated Animal Pack* y *Bird*, licencia **CC0 1.0**. Ver `THIRD_PARTY_NOTICES.md` y `assets/models/LICENSE.txt`.

**Apps nativas de Windows y Linux:** empaquetadas con [Electron](https://www.electronjs.org/) (MIT); el instalador de Windows se genera con NSIS (zlib/libpng).


## Voz grabada e interna

La voz principal son **grabaciones** en `src/voicebank-data.js` (generadas por `tools/build_voice_bank.py` con Edge TTS offline, empacadas en base64 dentro de `game.bundle.js`; no requiere red ni archivos sueltos). El comentarista resuelve la frase contra la banca (`src/voicebank.js`) y reproduce los clips con WebAudio; las plantillas con nombres/objetos/equipos/números se arman con clips por partes sin TTS en runtime.

Para frases no grabadas (p. ej. equipos personalizados) queda el respaldo de Web Speech API (solo si hay voz en español) o `TextToSpeech` en Android; si no, se muestra el subtítulo. `meSpeak/eSpeak` (~3 MB, GPL) ya no se incluye en el bundle. La regeneración de la banca grabada usa `tools/build_voice_bank.py` (requiere `edge-tts` y `ffmpeg` con `libopus`).
