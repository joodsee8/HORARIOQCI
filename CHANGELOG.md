# CHANGELOG — Mejoras de mayor impacto (2026-11-27)

Trabajo hecho solo en esta copia (`Horarioqci/`). No se tocó
`~/workspace/user/files/Horarioqci-arcade.zip` ni
`~/workspace/horarioqci/original-backup`.

## Cambiar maestro muestra todos los grupos (2026-12-17)

- Cambiar maestro y el Armador muestran todos los grupos con
  horario: los que chocan salen en "Requieren reacomodar otra
  materia" diciendo qué materia(s) se moverían y a qué grupo, aunque
  el reemplazo esté vetado, fuera del horario deseado o sin cupo
  (se avisa en la fila y el alumno decide). Solo quedan en "No
  entran en esta opción" los que chocan y la materia afectada no
  tiene ningún grupo alterno.

## Profes sin salón ni hora fuera de cambiar maestro (2026-12-16)

- El selector de cambiar maestro en una opción generada, la lista de
  vetar/favorito y la reubicación inteligente ya ignoran grupos sin
  día ni hora definidos, igual que el generador.
- Se quitó la regla de no más de 7 horas seguidas: con horario
  deseado 9-17 descartaba 9 de 10 combinaciones y dejaba solo la
  peor. Ahora todas se muestran ordenadas por eficiencia.

## NRC sin horario definido no cuentan (2026-12-15)

- Los grupos sin día ni hora definidos ya no entran al generador,
  al cambiar maestro ni a los reacomodos. Los de 00:00 con día sí
  cuentan: así ponen las virtuales, y no se filtran por el horario
  deseado.

## Horario deseado con entrada y salida (2026-12-15)

- El "Turno deseado" ya no es Matutino/Vespertino/Mixto: ahora son
  dos selectores, **entrada deseada** y **salida deseada**, con
  **±1 hora de margen** (se aceptan clases desde 1 hora antes de la
  entrada hasta 1 hora después de la salida).
- Si una materia no tiene ningún grupo en ese rango, al generar
  salta una alerta por materia: el alumno decide **agregarla fuera
  de horario** (esa materia queda exenta del filtro, las demás no)
  o **dejarla fuera** de ese generado. El veto de profesores sigue
  aplicando igual.
- La regla de "no más de 7 horas seguidas" deja de aplicar cuando
  la ventana pedida es amplia (10+ horas entre entrada y salida),
  como antes con el turno mixto.
- De paso, la explicación del puntaje de eficiencia en pantalla
  quedó actualizada a los pesos nuevos (menos huecos primero).

## El generador prioriza menos huecos (2026-12-15)

- El puntaje de eficiencia pesaba al revés: ahorrar un día valía 100
  puntos y cada hora de hueco restaba solo 20, así que un horario de
  4 días con 3 h de huecos le ganaba a uno de 5 días sin huecos.
  Ahora cada minuto de hueco resta 1 punto, ahorrar un día vale 45
  (minutos de hueco) y el sábado libre 90: primero menos huecos, y
  los días desempatan. Aplica también al cambiar maestro y a los
  reacomodos, que usan el mismo puntaje.

## Licenciatura en Recursos Humanos (LIRH, CUCEA) (2026-12-15)

- Nueva carrera soportada: **LIRH** con su malla recomendada de 8
  semestres (56 materias) tomada del mapa curricular de CUCEA, con
  créditos y prerrequisitos del plan oficial (388 créditos totales;
  V2455 vale 0 y Formación Integral 4). Especializante Selectiva y
  Optativa Abierta van como espacios comodín (ESLIRH / OALIRH), igual
  que en las demás carreras, y el catálogo trae además las selectivas
  y optativas reales del plan (IA778–IA789) e Inglés I–IV.
- La oferta y los cupos en vivo ahora se descargan del centro de la
  carrera: CUCEI (`D`) para INQU/INDU/INME y **CUCEA (`C`) para
  LIRH**, también en la descarga manual y en la consulta de cupos.
- Backend: la ruta de malla acepta LIRH y la extracción de oferta
  pide hasta 2000 grupos al SIIAU (antes 500): en CUCEA las materias
  comunes tienen decenas de grupos y con 500 la oferta de LIRH salía
  truncada, sin materias de semestres avanzados.

## Cambiar o eliminar materia del horario planeado (2026-12-13)

- En el Armador, al tocar una materia del calendario (o de la nueva
  lista "Materias en tu horario" bajo la rejilla) se abre una ventana
  con la misma lógica del generador: **"Disponibles sin mover nada"**
  (grupos que entran sin chocar con el resto) y **"Requieren
  reacomodar otra materia"**, con el detalle de cuál materia se mueve
  y a qué grupo/profesor/horario. Ordenados por el encaje del horario
  resultante, respetando veto, restricciones y favoritos del generador
  si ya se generaron opciones alguna vez.
- Cupos en vivo como referencia en cada grupo (badge), sin filtrar
  opciones; si la consulta falla se avisa y se muestran todas.
- Botón **"Eliminar del horario"** en la misma ventana, con
  confirmación. La lista también muestra NRC que ya no están en la
  oferta descargada para poder eliminarlos (no se pueden cambiar de
  grupo sin datos de la oferta).

## Ver el horario completo del compañero (2026-12-11)

- Al comparar con un compañero ya no salen solo las clases que
  comparten: se muestra **su horario completo** (rejilla semanal +
  lista de todas sus clases con nombre, NRC, profesor, días y horas),
  marcando con "· juntos" las que cursan en el mismo NRC y "misma
  materia, otro grupo" las demás coincidencias. El botón ahora dice
  "Ver su horario". Ya no se exige tener horario propio para consultar
  el de un compañero. Los NRC que no están en la oferta descargada se
  ven sin nombre y fuera de la rejilla, con aviso.

## Compartir horario con compañeros (2026-12-11)

- **Nuevo en el Comparador: "Compara con un compañero":** escribe el
  código de 9 dígitos de un compañero y ves qué clases comparten: mismo
  NRC (misma clase, grupo y horario), misma materia en otro grupo, y el
  total, con día y hora de cada clase. Si el código no tiene respaldo,
  avisa "No existe ningún respaldo con ese código".
- **"Te compartieron su horario":** en el mismo Comparador ves los
  horarios que tus compañeros te compartieron dentro de la app, con su
  nombre y la fecha; tocas uno y ves qué clases comparten.
- **"Comparte tu horario":** escribe el código de tu compañero y tu
  nombre o apodo; le llega dentro de la app con tu nombre para que sepa
  de quién es. Tu nombre se guarda para la próxima vez. El registro de
  quién compartió con quién vive en el servidor (nueva colección
  `Compartido`, rutas `POST /api/compartir` y `GET /api/compartir/:codigo`).
- **Nombres y apodos:** a cualquier código que busques a mano le puedes
  poner un nombre o apodo (se guarda solo en tu equipo) y así aparece
  en el resultado en vez del código. El enlace `?ver=CÓDIGO` sigue
  funcionando como respaldo silencioso, sin anunciarse en la pantalla.
- **Nombre al iniciar sesión:** al ingresar tu código también puedes
  poner tu nombre o apodo; queda guardado (misma clave que usa el
  compartir) y sale por default en tu sesión, en el panel de respaldo
  y en el bloque de compartir, en lugar del puro código. El nombre
  pertenece a la persona, no al código: cambiar de código no lo borra.
  Si lo dejas vacío, se conserva el que ya tenías. También se puede
  cambiar después desde la tarjeta de sesión activa o desde el
  Comparador.
- **Nombre también en el registro:** al registrarte, junto con la
  carrera, se pide tu nombre o apodo (opcional). Si ya lo pusiste al
  ingresar el código sale prellenado; si lo escribes ahí queda guardado
  y es el que sale por default en tu sesión y al compartir, sin tener
  que volver a escribirlo. Misma clave y mismo comportamiento que el
  del inicio de sesión (máx 30, recortado, vacío no borra).
- Solo es consulta: el horario del compañero se lee en una variable
  aparte y nunca se aplica sobre tu malla ni tu horario. Lo que se
  compara es el horario que cada uno cursa (`horarioActual`, lista de
  NRC), no la malla; los nombres y horarios salen de la oferta local,
  y si un NRC no está en tu oferta se muestra solo el NRC.
- Verificado: sintaxis con `node --check`, backend con `tsc --noEmit`,
  y simulación en Node de la comparación (mismo NRC, misma clave en otro
  grupo, sin coincidencias y con oferta vacía) y del flujo de compartir
  (enviar, recibir, apodos). No verificado en navegador real ni en vivo.

## Pantalla de carga (2026-12-10)

- **La animación de inicio ya no se queda pegada:** antes la pantalla
  de carga solo se quitaba al final de todo el arranque, después de
  descargar la oferta del SIIAU; si el backend estaba dormido o la
  descarga tardaba, el contenido ya estaba pintado pero tapado. Ahora
  se quita en cuanto el contenido local está listo y la oferta se
  descarga en segundo plano (avisa con toast al terminar, como ya hacía).
- **Seguro a los 8 s:** si algo se atora (el backend dormido, una
  descarga lenta), la pantalla se quita sola; antes lo único que
  aparecía a los 20 s era el aviso de recargar la página.
- Verificado: sintaxis con `node --check` y simulación en Node del
  arranque con una descarga lenta (3 s): la pantalla se quita a los
  15 ms, antes de que termine la descarga.

## Barra y mensajes por tema (2026-12-03)

- **La barra de navegación ya no se parte en dos filas en
  Terminal:** el botón Inicio se colaba en móvil en todos los
  temas porque la regla que lo oculta perdía contra la regla
  móvil de la barra; ahora el selector es más específico y en
  Win95 sigue apareciendo. El botón Menú ya no lleva corchetes
  (en columna se apilaban arriba y abajo del icono) y el `> `
  solo sale en escritorio, porque en móvil hacía saltar de línea
  a "Comparar".
- **El hover ya no se queda pegado en iOS:** el vídeo inverso de
  los botones de Terminal solo aplica en dispositivos con mouse;
  antes, al tocar un botón en el iPhone, se quedaba verde.
- **Iconos por tema:** en Terminal el icono del botón de tema y
  los del menú van en verde fósforo (antes amarillo); en Win95
  ya iban en azul marino sobre plateado.
- **Los avisos ya no son arcade:** en Terminal el toast es una
  línea de consola con etiqueta de texto (`[ OK ]`, `[ !! ]`,
  `[ -- ]`) en vez del icono pixel y la barra gruesa; en Win95
  el título de cada diálogo (confirmar, escribir un valor,
  elegir maestro) es su barra de título azul.
- Verificado: especificidad calculada en Node (el oculto de
  Inicio gana a la regla móvil y pierde contra el de Win95),
  contraste AA en 59 pares y lógica en 26 pruebas, llaves
  balanceadas. No verificado aún en un navegador real.

## Estructura propia por tema retro (2026-12-03)

- **Los temas retro ya no son solo paleta: cada uno tiene su
  propia estructura.** El arcade sigue igual; Terminal y Win95
  reordenan y visten la app como lo que imitan.
- **Terminal fósforo:** la cabecera es una sesión de consola
  (`jose@horarioqci:~$` con cursor parpadeante), los botones son
  `[ entre corchetes ]` con vídeo inverso al pasar el mouse, los
  paneles son bloques de salida con borde fino verde, los títulos
  llevan `$ `, la navegación es una barra de comandos con `> ` y
  las celdas de la malla y el calendario son una rejilla fina.
- **Windows 95:** la cabecera es la barra de título de la ventana
  (azul degradado, título en blanco), cada panel es una ventana
  con su propia barra de título y botón de cerrar, los botones y
  los campos tienen el relieve clásico (hundidos al presionar) y
  la navegación es una taskbar fija abajo con botón Inicio (abre
  el menú con Registro y Semestres), tareas plateadas (la activa
  hundida) y reloj con la hora actual.
- Verificado: lógica del reloj y del menú en Node (26 pruebas),
  contraste AA en 59 pares (el degradado de la barra de título se
  oscureció a `#0a5ea8` para que el blanco pase en todo su ancho),
  `node --check` limpio. No verificado aún en un navegador real.

## Temas retro: Terminal fósforo y Windows 95 (2026-12-03)

- **Dos temas nuevos además del arcade (oscuro y claro):** el botón
  de la cabecera ahora abre un menú con 4 opciones (Arcade oscuro,
  Arcade claro, Terminal fósforo, Windows 95). Cada uno muestra su
  propio icono en el botón y marca cuál está activo; la elección se
  guarda en localStorage (`tema_qci`) y se aplica antes del primer
  pintado, como antes. El arcade actual sigue intacto y sigue siendo
  el tema por defecto.
- **Terminal fósforo:** letras verdes sobre negro, todo en
  monoespaciada, con la cuadrícula y las scanlines CRT más marcadas.
  Los colores semánticos (amarillo, rojo, azul...) se mantienen
  claros sobre el fondo oscuro, como en el arcade.
- **Windows 95:** fondo teal, paneles plateados, letra sans
  (Tahoma) y sin cuadrícula ni CRT. El encabezado de cada página es
  una barra plateada; el título y las pistas sueltas sobre el teal
  van en blanco. Verde, naranja y rosa se oscurecieron respecto al
  tema claro para que el texto sobre plateado siga legible.
- Verificado por cálculo en Node: contraste AA en 59 pares de
  texto/fondo de los dos temas nuevos. Lógica del menú probada en
  Node (23 pruebas: los 4 temas, valor inválido que cae a oscuro,
  abrir/cerrar, elegir, clic fuera). `node --check` limpio.
  No verificado aún en un navegador real.

## Números en fuente normal (2026-12-03)

- **Solo los números cambiaron de fuente:** las letras siguen pixel
  (Pixelify Sans y Press Start 2P), pero los dígitos 0-9 ahora se
  ven en la fuente monoespaciada normal del sistema (ui-monospace),
  que es más legible y no se confunde (los píxeles del 1, 7 o 0 eran
  el problema). No se tocó ningún HTML ni JS.
- **Cómo:** en `frontend/fonts.css` el `unicode-range` de las dos
  fuentes pasó de `U+0000-00FF` a `U+0000-002F, U+003A-00FF`, o sea
  que las fuentes pixel ya no cubren los dígitos y el navegador cae
  al siguiente de la pila (`ui-monospace, 'Courier New', monospace`)
  solo para esos caracteres. Al ser monoespaciada, las horas y los
  NRC siguen alineados en columna. Funciona sin internet, como el
  resto de las fuentes autoalojadas.
- Verificado por análisis: ambas fuentes traen los 10 glifos de
  dígitos (antes sí se veían pixel), los rangos nuevos excluyen
  0x30-0x39 y siguen cubriendo letras y los dos puntos de las horas.
  No verificado con captura en navegador: el Chromium local no
  produce salida en modo headless directo.

## Tema claro (2026-12-03)

- **La app ya tiene tema claro, además del oscuro:** botón con sol/luna
  en la cabecera (siempre visible), guardado en localStorage
  (`tema_qci`, por defecto oscuro) y aplicado por un script en el
  `<head>` antes del primer pintado, para que no parpadee al cargar.
  También actualiza `color-scheme` y `theme-color` según el tema.
- **Paleta papel con el mismo estilo arcade:** `html[data-theme="claro"]`
  redefine solo las variables de `:root` (fondos crema, texto oscuro,
  acentos oscurecidos). Se añadió `--on-accent` (texto sobre fondos de
  acento: oscuro en tema oscuro, claro en tema claro) y `--on-ink`
  (badges sobre `--ink`), y todos los botones, chips y etiquetas que
  ponían texto oscuro sobre acento ahora usan `--on-accent`, así el
  tema oscuro queda idéntico y el claro legible.
- **Detalles que asumían fondo oscuro:** cuadrícula y CRT suavizados
  en claro, placeholder más oscuro, y las flechas/marcas SVG con color
  fijo (títulos, selects, checkboxes, desplegables) con su versión
  oscura en claro. Contraste AA (4.5:1 o más) verificado por cálculo
  en Node en 39 pares texto/fondo de ambos temas; el amarillo tuvo que
  oscurecerse a `#6b5400` para pasar en los fondos crema.
- Archivos: `frontend/style.css`, `frontend/index.html`,
  `frontend/partials/nav.html`, `frontend/js/01-variables.js` (iconos
  pixel sol/luna), `frontend/js/02-inicio.js` (`aplicarTema` /
  `toggleTema`). Verificado con pruebas en Node (contraste y lógica
  del cambio de tema) y servidor local; no verificado aún en un
  navegador real.

## Cambiar maestro ordenado por encaje (2026-12-01)

- **El modal "Elegir maestro / horario" del generador ya no ordena por NRC:**
  antes las dos secciones salían en orden de NRC ascendente (por cómo
  JavaScript ordena las claves numéricas de la oferta) y el reacomodo
  tomaba el primer grupo que no chocaba. Ahora cada candidato se puntúa
  por el horario completo que dejaría, con el mismo
  `calcularPuntajeHorario()` que ordena las tarjetas del generador
  (menos días ocupados y menos huecos = mejor), y la lista sale de
  mejor a peor encaje en las dos secciones.
- **El reacomodo elige el mejor reemplazo, no el primero que funciona:**
  al mover otra materia se prueban sus grupos y se queda con el que
  deje mejor horario. El profe favorito sigue mandando (entre favoritos,
  o entre no favoritos, decide el puntaje). Con un solo conflicto la
  elección es la mejor por puntaje; con varios es voraz (se decide un
  conflicto a la vez).
- **Mover menos pesa más:** en la sección de reacomodos se restan 100
  puntos por cada materia movida (igual que el comparador), así que un
  reacomodo que mueve una materia sale antes que uno que mueve dos con
  un horario parecido.
- Solo cambia `frontend/js/09-generador.js`. Verificado con una prueba
  en Node que carga el modal con una oferta inventada: el orden salió
  por encaje y no por NRC, y el reacomodo eligió el grupo con menos
  huecos aunque tenía NRC mayor.

## Limpieza de código muerto y sin prompt() nativos (2026-12-01)

- **Sin `prompt()` nativos (hecho 2026-11-28, incluido en este cambio):**
  el modal `inputArcade()` de `14-mejoras.js` ya reemplazaba los 2
  últimos `prompt()` (calificación en cambio de estado en lote y clave
  real de optativa en el generador); ver la sección "Sin prompt()
  nativos" abajo. Con esto no queda ningún `alert()`, `confirm()` ni
  `prompt()` nativo en el frontend.
- **Dashboard eliminado:** se borraron `frontend/js/10-dashboard.js`,
  `frontend/partials/dashboard-page.html`, su `<script>` y su include
  en `index.html`, el CDN de Mermaid y su CSS, y las llamadas a
  `renderizarDashboard()` en `03-navegacion.js`, `07-respaldos.js` y
  `11-sync-mongodb.js`. El exportar a PDF se queda: usa html2pdf, no
  Mermaid. Todo queda en el historial de Git por si se quiere recuperar.
- **Servicio Social y Prácticas eliminados:** sus páginas
  (`social-page.html`, `practicas-page.html`) no tenían botón en el
  menú, así que eran inalcanzables; se borraron sus includes y la
  función `renderizarSeccionesBloqueadas()` de `06-renderizado.js`
  (y `CREDITOS_DESBLOQUEO`, que solo se usaba ahí).
- **Ruta muerta del backend:** se eliminó `POST /api/verificar-cupos`
  de `backend/server.ts` (usaba `sspmacr.forma_listado`, a veces no
  respondía, y el frontend nunca la llamaba) y el `import axios`, que
  solo se usaba ahí. Los cupos en vivo siguen por
  `POST /api/consultar-cupos`. `axios` sigue listado en
  `package.json` (sin uso); se puede quitar con `npm uninstall axios`.
- **Archivos muertos borrados:** `catalogos/ININ.json` (ININ ya no se
  ofrece), `catalogoiq.json` y `oferta_2026.json` (oferta vieja, no se
  cargaba; solo se mencionaba en un comentario de `14-mejoras.js`).
- **Se queda a propósito:** los botones manuales de respaldo
  (`Cargar respaldo` / `Descargar` en `nav.html` y `Subir` / `Bajar`
  en el panel de sync) siguen ocultos pero con su código intacto: son
  la única vía local de respaldo si Mongo o Render fallan.

## 1. Onboarding + estados vacíos

- Tarjeta **"Empieza en 3 pasos"** al inicio de Registro (`form-page.html`,
  `#tarjetaInicio`): 1. Cargar oferta académica, 2. Registrar tu malla,
  3. Generar tu horario. Cada paso muestra en vivo si está hecho o
  pendiente según `ofertaAcademica`, `materias.length` y
  `horarioActual.length`, con un botón que salta a la página correcta con
  `cambiarPagina()`. Cuando los 3 están listos muestra "Ya tienes oferta,
  malla y horario" y esconde el botón demo.
- **"Probar con datos demo"** (`cargarDatosDemo()` en `14-mejoras.js`):
  carga 6 materias reales de INQU de 1er semestre, sin prerrequisitos,
  tomadas de `catalogoiq.json` y presentes en `oferta_2026.json`
  (I5800 Cálculo Diferencial e Integral, I5802 Álgebra Lineal,
  I5804 Química General II, I5809 Electricidad y Magnetismo,
  I5873 Algoritmos y Programas, I5814 Elementos de Equipos de Procesos
  Químicos). No borra nada: solo agrega las que falten y avisa con toast.
- Estados vacíos con mensaje claro y botones de acción en:
  Semestres (`renderizarListas`), Malla (`renderizarMalla`),
  Horario (`renderizarHorario` + `#vacioHorario`, distingue "sin oferta"
  de "horario vacío") y Dashboard (`renderizarDashboard` +
  `#vacioDashboard`).

## 2. Toasts + confirmación arcade (adiós a `alert`/`confirm` en los flujos clave)

- Nuevo `frontend/js/14-mejoras.js`, incluido en `index.html` después de
  `js/12-ux.js`, con su CSS al final de `style.css` (variables del tema).
- `showToast(mensaje, tipo)` (`ok` | `error` | `info`): contenedor fijo
  `#contenedorToasts`, auto-cierre a los ~4 s, sin bloquear la página.
- `confirmArcade({titulo, mensaje, textoConfirmar, textoCancelar})`:
  devuelve `Promise<boolean>` con un modal que reutiliza
  `.modal-overlay` / `.modal` del tema arcade. Escape o tocar fuera = no.
- Reemplazados por toast: `ejecutarGenerador`, `cargarSemestreGenerador`,
  `agregarCursoGenerador`, `descargarOfertaAPI` (éxito y error de red),
  `agregarAlHorario`, `descargarRespaldo`, `procesarArchivoCargado`,
  `descargarTxtDeNrcs` / `exportarNrcTxt`, `eliminarMateria` y
  `seleccionarNuevoMaestro`.
- Reemplazados por `confirmArcade` (funciones ahora `async`):
  `limpiarHorario`, `aplicarHorarioGenerado` y cargar respaldo
  (`procesarArchivoCargado`).

## 3. Generador: progreso + cancelar + filtros/orden + fijados + puntaje explicado

- `generador-page.html`: barra de progreso (`#progresoGenerador`,
  `#barraProgresoGenerador`, `#textoProgresoGenerador`) + botón
  **Cancelar** (oculto hasta generar), sección **★ Horarios fijados**
  (`#seccionFijados`) y barra de filtros/orden encima de
  `#resultadosGenerador`.
- `generarCombinaciones()` ahora es `async`: acepta `onProgress` (avisa
  al inicio, cada 200 nodos y al final) y revisa `window.generadorCancelado`
  en el backtrack, cediendo con `await` para no congelar la UI. Devuelve
  el mismo arreglo de siempre, con una propiedad `.cancelado`. El
  Comparador (`13-comparador.js`) se actualizó a `await` y resetea la
  bandera, así que sigue funcionando igual.
- `ejecutarGenerador()` muestra el progreso por fases (filtrado 5%,
  cupos 25%, combinaciones 45–95%, listo 100%), restaura el botón al
  terminar o al cancelar, y al cancelar avisa con toast y conserva los
  resultados anteriores.
- Filtros/orden (`14-mejoras.js`, `aplicarFiltrosGenerador()`): orden por
  Eficiencia, Menos días, Menos huecos, Salida más temprana o Más
  favoritos; filtros Sin sábado, Sin huecos largos (> 60 min) y Solo
  fijados. Reordenan/refiltran los resultados ya generados (se guardan
  copias en `resultadosFavOriginal` / `resultadosEfiOriginal`), sin volver
  a generar. La elección vive en `window.filtrosGenerador` (memoria).
- Favoritos fijados: botón **☆ Fijar / ★ Fijado** en cada tarjeta
  (`cuerpoTarjeta()`), guardados en localStorage
  `horarios_favoritos_qci` como NRCs unidos por coma. La sección
  "Fijados" se dibuja arriba de los resultados y sobrevive al recargar
  la página (`renderizarFijados()` al iniciar y tras generar).
- Puntaje explicado: `<details>` "¿Cómo se calcula la eficiencia?" con
  la fórmula real de `calcularPuntajeHorario` y un ejemplo, y en cada
  tarjeta un desglose: días ocupados, huecos totales en minutos, primera
  y última clase (`desgloseHorario()`).

## Archivos tocados

- Nuevos: `frontend/js/14-mejoras.js`, `CHANGELOG.md`.
- Modificados: `frontend/index.html`, `frontend/style.css`,
  `frontend/js/05-materias-malla.js` (solo `eliminarMateria`),
  `frontend/js/06-renderizado.js`,
  `frontend/js/07-respaldos.js`,
  `frontend/js/08-siiau-horarios.js`,
  `frontend/js/09-generador.js`,
  `frontend/js/10-dashboard.js`,
  `frontend/js/13-comparador.js` (solo `await` + reset de cancelación),
  `frontend/partials/form-page.html`,
  `frontend/partials/generador-page.html`,
  `frontend/partials/horario-page.html`,
  `frontend/partials/dashboard-page.html`.
- Sin cambios de nombres de funciones existentes, salvo hacer `async`
  donde lo exige `confirmArcade` (`eliminarMateria`, `agregarAlHorario`,
  `limpiarHorario`, `aplicarHorarioGenerado`, `procesarArchivoCargado`,
  `generarCombinaciones`, `ejecutarGenerador`). IDs existentes preservados.

## Cómo probarlo

Desde la raíz del frontend (aquí está `index.html`):

```bash
cd Horarioqci/frontend
python3 -m http.server 8000
# abrir http://localhost:8000/
```

1. **Onboarding:** con el navegador en limpio (o borrando el
   `localStorage` del sitio), abre la app: se ve la tarjeta de 3 pasos.
   Pulsa **"Probar con datos demo"**: se cargan 6 materias, el paso
   2 se marca hecho y aparece un toast. Entra a Semestres y a Malla:
   ya no dicen solo "No hay materias registradas".
2. **Toasts:** en el generador, pulsa "Generar opciones" sin materias
   y sin oferta: aparece un toast de error, no un `alert`. Agrega un NRC
   que no existe en Horarios: toast de error. Pulsa "Borrar horario
   actual" o "Aplicar" en una opción: se abre el modal arcade de
   confirmación.
3. **Generador:** primero descarga la oferta (Horarios → Extraer oferta,
   ciclo `202620`, centro `D`, carrera `INQU`; necesita el backend) o
   carga un respaldo, luego en el generador carga el semestre 1 y pulsa
   "Generar opciones": se ve la barra de progreso y el botón Cancelar.
   Prueba Cancelar: avisa con toast y conserva lo anterior.
   Con resultados, cambia el orden a "Menos huecos" y marca "Sin sábado":
   la lista se reordena/refiltra sin regenerar. Abre el `<details>`
   "¿Cómo se calcula la eficiencia?" y revisa el desglose de cada
   tarjeta. Pulsa **☆ Fijar** en una opción: aparece en "Horarios
   fijados"; recarga la página y sigue ahí.
4. **Comparador:** sigue igual que antes (usa el mismo motor, ahora
   `async`); pega NRCs y compara para confirmar que no se rompió.

## Verificación hecha

- `node --check` en los 14 archivos `frontend/js/*.js`: todos OK.
- Servidor local temporal (`python3 -m http.server` en `frontend/`):
  `curl` 200 en `index.html`, `loader.js`, `style.css`, `js/14-mejoras.js`,
  los JS modificados y los partials (`generador`, `form`, `horario`,
  `dashboard`, `list`, `grid`, `nav`); `index.html` incluye
  `14-mejoras.js` y los partials contienen los nuevos IDs.
- Prueba de humo en Node (DOM mínimo, sin navegador): 25 aserciones
  OK — demo carga 6 materias reales sin duplicar ni usar `alert`,
  `generarCombinaciones` async devuelve combos y reporta progreso,
  la cancelación devuelve 0 combos con `cancelado=true`, el desglose
  y el puntaje coinciden con la fórmula real (≈498.33 en el caso de
  prueba), los filtros reordenan sin regenerar, fijar/quitar persiste
  en localStorage y `confirmArcade` resuelve `false` al cancelar.
- `grep`: cero `alert(` / `confirm(` en `06`, `07`, `08` y `09`
  (los flujos reemplazados).

## Fuera de alcance (no tocado)

- Quedan `alert`/`confirm` en flujos no pedidos: `04-catalogos.js`
  (auto-construir catálogo), `11-sync-mongodb.js` (respaldo en nube),
  `13-comparador.js` (validación de NRCs) y en `05-materias-malla.js`
  la validación de `agregarMateria`, el aviso de Art. 35 y
  `cambiarEstadoSemestre` (que además usa `prompt`).
- El botón de Dashboard sigue comentado en `nav.html`; la página existe
  y su estado vacío se mejoró, pero no se reactivó el acceso.
- `loader.js` sigue con XHR síncrono y no se añadió PWA ni modo
  offline. No se tocó el backend.


---

# Cambios 2026-11-27 — Mallas recomendadas, solo código en Registro, oferta y respaldo automáticos

## 1. Mallas curriculares recomendadas (solo INQU, INDU, INME)

- Nuevos archivos `mallas/INQU.json` (62 materias, 388 cr), `mallas/INDU.json`
  (70 materias, 401 cr) y `mallas/INME.json` (75 materias, 447 cr), copiados
  también a `frontend/mallas/` para servirlos con `python3 -m http.server`.
  Formato exacto de materia: `{nrc, nrcOriginal, nombre, semestre, letra,
  apertura: "ambos", creditos, estado: "pendiente", calificacion: 0,
  prerequisito, correquisito, color}`. Incluyen Servicio Social y Prácticas
  (`SSINQU`/`SSINDU`/`SSINME`, `IA896` en INQU/INDU; `I5984` en INME).
- Fuentes oficiales (mallas de cuci.udg.mx, plan 2017B, y unidades de
  aprendizaje de pregrado.udg.mx):
  - **INQU: verificada.** Malla oficial `1_ing_quimica_malla_17b.pdf`: 60
    materias troncales, 368 créditos, 8 ciclos. Nombres y créditos coinciden
    con `catalogos/INQU.json`. Un prerequisito se corrigió: I5822 no lleva
    I5818 (están en el mismo ciclo 3).
  - **INDU: verificada.** Malla oficial `1_ing_industrial_malla_17b.pdf`:
    68 materias, 381 créditos, 8 ciclos. Nombres y créditos se tomaron de la
    página oficial de unidades de aprendizaje de pregrado.udg.mx. Se
    corrigieron 4 créditos del catálogo viejo (I6494, I6488, I6493, I6491:
    8 → 7). El catálogo viejo era casi una copia del de INQU (93 entradas,
    solo ~12 códigos INDU reales), así que `catalogos/INDU.json` se
    reconstruyó desde pregrado (76 entradas).
  - **INME: RECOMENDADA, REVISABLE POR JOSE.** No se encontró ningún PDF
    oficial de la malla de INME en CUCI ni en pregrado. Nombres y créditos
    (74 unidades, 447 cr) sí son oficiales (página de unidades de
    aprendizaje de pregrado.udg.mx), pero la asignación de semestre
    (9 semestres) se construyó por cadenas de prerequisitos y balance de
    créditos, no por un mapa oficial. Los prerequisitos también son
    derivados por razonamiento de cadenas (Cálculo → Cálculo Avanzado →
    Ecuaciones; Estática → Dinámica → Cinemática; Electromagnetismo →
    Circuitos I → II → Máquinas Eléctricas I → II; Termodinámica → Máquinas
    Térmicas I → II). Simplificación documentada: I7414 Electromagnetismo
    usa prerequisito I7416 Tópicos de Física en vez de Cálculo, para
    mantenerlo en semestre 2.
- Validación con `tools/validar-mallas.py` (JSON válido, sin duplicados de
  (semestre, letra), prerequisitos existentes en semestre anterior,
  correquisitos en el mismo semestre o anterior, créditos por semestre
  15–65): las 3 mallas pasan.
- Nuevo `catalogos/INME.json` (74 entradas, plano, colores por área) para
  que `GET /api/catalogo/INME` funcione. Copias de los 3 catálogos en
  `frontend/catalogos/` como fallback local de `cambiarCatalogoCarrera()`.
- Backend: nuevo `GET /api/malla/:carrera` en `backend/server.ts` (lee
  `./mallas/:carrera.json`, 404 si no existe o la carrera no es
  INQU/INDU/INME). El frontend lo intenta primero y, si falla, usa
  `frontend/mallas/:carrera.json`.
- **Créditos totales por carrera** (`js/01-variables.js`):
  `CREDITOS_POR_CARRERA = { INQU: 418, INDU: 437, INME: 447 }` (INQU 418 =
  368 tronco + 20 prácticas + 30 optativas; INDU 437 e INME 447 son los
  totales oficiales del plan). `CREDITOS_TOTALES` y `CREDITOS_DESBLOQUEO`
  (60%) ya no son constantes: `actualizarCreditosCarrera(carrera)` los
  actualiza al cargar y al cambiar de carrera; `js/06` y `js/10` no
  necesitaron más cambios. Las mallas JSON traen 388/401/447 porque las
  optativas no están en la ruta troncal.
- **Discrepancias sin resolver (revisar con Jose):** en INDU el catálogo
  viejo decía que las prácticas (`IA896`) valen 8 créditos y otra fuente
  menciona el código `IA900`; se usaron 20 créditos según la leyenda del
  PDF oficial ("300 hrs. (20)"). En INQU el ciclo 8 suma 63 créditos
  (43 tronco + 20 prácticas) y los ciclos 2 y 3 son pesados (53 cr cada
  uno), tal como marca el plan oficial. El demo de la ronda 1 dice que
  I5800 es de 1er semestre, pero la malla oficial la pone en el ciclo 2
  (no se corrigió el demo).

## 2. Solo tres carreras + carga automática de malla y oferta

- En toda la UI solo INQU, INDU, INME: `selectorCarrera` (form-page),
  `carreraCupos` (generador-page), `CARRERAS_DISPONIBLES` (js/08, ahora
  con INME) y el modal de carrera. INCO, ININ y CUSTOM ya no se ofrecen.
  `catalogos/ININ.json` y `catalogoiq.json` siguen en disco sin ofrecerse.
- Al elegir carrera (`seleccionarCarrera()` en el nuevo `js/15-sesion.js`):
  se carga la malla recomendada (`cargarMallaRecomendada()`), se fusiona
  por `nrcOriginal` conservando `estado` y `calificacion` de las materias
  que ya tenías, y si la malla cargada es de otra carrera se pide
  confirmación con `confirmArcade` antes de reemplazarla. Después se
  dispara el respaldo automático si ya hay código.
- **Oferta automática del ciclo actual:** `cicloActual()` (meses 1–6 →
  `YYYY10`, meses 7–12 → `YYYY20`; ej. noviembre 2026 → `202620`), centro
  fijo `'D'` (CUCEI). Al iniciar la app y al elegir carrera, si la oferta
  en caché no coincide con el ciclo/carrera actual (meta en localStorage
  `oferta_meta_udeg {ciclo, centro, carrera, fecha}`), se descarga sola
  con `POST /api/extraer-oferta` y se muestra progreso con toast. Si el
  backend falla, toast de error claro y el botón manual "Extraer oferta"
  de Horarios queda como reintento, sin bloquear el resto. El paso 1 de
  la tarjeta de inicio ahora dice que la oferta se descarga sola.
- `js/08`: `descargarOfertaAPI()` usa el ciclo actual / centro D / carrera
  activa cuando los campos están vacíos y guarda la meta; `consultarCuposEnVivo()`
  también usa esos valores por defecto.

## 3. Registro rehecho: solo código, formulario oculto

- `form-page.html` ahora empieza con la tarjeta **"Ingresa tu código"**
  (input de 9 dígitos + "Ingresar"). Debajo, el bloque de carrera solo
  aparece cuando toca elegirla (usuario nuevo o "Cambiar carrera") y la
  tarjeta "Sesión activa" con el código y los enlaces "Cambiar carrera" /
  "Cambiar código".
- `ingresarCodigo()` (`js/15-sesion.js`): valida 9 dígitos; `GET
  /api/respaldo/:codigo` (vía `descargarRespaldoPorCodigo()`, sin UI).
  Si existe (200): carga carrera, materias y horario, guarda el código,
  actualiza vistas, muestra toast con la fecha del respaldo y descarga la
  oferta de esa carrera. Si es 404: no es error, es usuario nuevo: muestra
  el selector de carrera; al elegirla carga la malla recomendada, guarda
  el código y se hace el primer respaldo automático. Sin red: toast de
  error y se permite cargar la malla localmente; el respaldo queda
  pendiente. "Cambiar código" limpia el código guardado y vuelve a
  mostrar la tarjeta de ingreso, sin borrar la malla local.
- El formulario manual completo y el buscador/catálogo quedaron dentro de
  un `<details id="detallesManual">` cerrado ("Registro manual / editar
  materia (avanzado)"). `editarMateria()` (js/05) lo abre y hace scroll
  al formulario antes de rellenarlo; el botón "Registrar" del paso 2
  (`abrirRegistroManual()`) hace lo mismo.
- Al iniciar, si hay código guardado pero la malla local está vacía
  (otro equipo o datos borrados), la app restaura el respaldo desde la
  nube en silencio (`inicializarSesionYOferta()`).
- El demo y la tarjeta de inicio siguen funcionando con el nuevo flujo.

## 4. Sin subir/bajar manual, respaldo automático

- Ocultos con `display:none` (funciones intactas por compatibilidad): los
  botones Cargar/Descargar respaldo del nav y Subir/Bajar del sync-panel.
  El sync-panel queda solo como estado: LED, código y "Último respaldo".
- **Respaldo automático tras cada cambio:** `guardarDatos()` y
  `guardarHorario()` (js/01) llaman a `programarRespaldoAutomatico()`
  (js/11, debounce ~2 s, bandera de subida en curso para no solapar).
  Solo si hay código guardado; silencioso (sin toast por guardado, solo
  actualiza `#lastSync` y el LED). Si falla (offline), `#lastSync` queda
  en "Sin conexión, se reintentará en el próximo cambio" sin spamear
  toasts. `subirRespaldoSilencioso()` no llama a `guardarDatos` ni a
  `guardarHorario` (sin bucle).
- `js/11-sync-mongodb.js` se refactorizó: `subirRespaldoSilencioso(codigo)`
  y `descargarRespaldoPorCodigo(codigo)` (devuelve `{encontrado, datos}`
  o `{encontrado: false}`; lanza si no hay red). `respaldarEnNube()` y
  `restaurarDesdeNube()` quedaron como envoltorios finos (ya sin `alert`/
  `confirm`: usan `showToast`/`confirmArcade` y `aplicarDatosRespaldo()`).
  También hay respaldo automático tras cargar malla, tras restaurar por
  código y tras cargar demo (pasan por `guardarDatos()`).
- `js/06` y `js/09` ahora usan `NRC_ESPECIALES` (`SSINQU`, `SSINDU`,
  `SSINME`, `IA896`) en vez de solo `SSINQU`/`IA896`.

## Archivos tocados

- Nuevos: `mallas/INQU.json`, `mallas/INDU.json`, `mallas/INME.json`,
  `frontend/mallas/*.json`, `frontend/catalogos/INQU.json`,
  `frontend/catalogos/INDU.json`, `frontend/catalogos/INME.json`,
  `catalogos/INME.json`, `frontend/js/15-sesion.js`, `tools/validar-mallas.py`.
- Modificados: `backend/server.ts` (GET /api/malla/:carrera),
  `frontend/js/01-variables.js` (créditos por carrera + gancho de
  auto-respaldo), `frontend/js/02-inicio.js` (inicio asíncrono),
  `frontend/js/04-catalogos.js` (solo 3 carreras, fallback local, sin
  CUSTOM), `frontend/js/05-materias-malla.js` (`editarMateria` abre el
  details), `frontend/js/06-renderizado.js`, `frontend/js/09-generador.js`
  (NRC especiales), `frontend/js/08-siiau-horarios.js` (INME, ciclo por
  defecto, meta de oferta), `frontend/js/11-sync-mongodb.js`
  (funciones sin UI + motor de auto-respaldo), `frontend/js/14-mejoras.js`
  (texto del toast del demo), `frontend/partials/form-page.html`
  (tarjeta de código + details manual), `frontend/partials/nav.html`,
  `frontend/partials/sync-panel.html` (botones ocultos),
  `frontend/partials/horario-page.html` (nota de oferta automática),
  `frontend/partials/generador-page.html` (orden de carreras),
  `frontend/index.html` (script 15-sesion.js), `frontend/style.css`
  (estilos de código y details), `catalogos/INDU.json` (reconstruido).

## Dashboard desactivado + ciclos de oferta (2026-11-28)

- El botón "Analítica" vuelve a estar comentado en
  `frontend/partials/nav.html`: Jose no usa el dashboard. La página y
  su JS siguen en el repo por si se reactiva luego; solo se quitó la
  entrada del menú (igual que Servicio Social y Prácticas).
- La oferta a descargar ahora depende del mes (`cicloActual()` en
  `frontend/js/15-sesion.js`). La distribución es: nov-abr Ciclo A
  (nov-dic pide el A del año próximo, nov 2026 => 202710), may-jun
  Verano del año en curso (202780), jul-oct Ciclo B del año en curso
  (202720). Antes era meses 1-6 => 10 y 7-12 => 20, así que en
  noviembre pedía mal el ciclo (202620 en vez de 202710).
- El request al backend sigue mandando el código numérico tal cual
  (202710, 202720, 202780); lo que cambia es solo qué ciclo se pide.
  En pantalla el ciclo se muestra como "2027A" / "2027B" / "2027V"
  (`formatearCiclo()`): mensajes de estado, toasts y la descarga manual
  en `08-siiau-horarios.js`.
- El campo Ciclo ya no es un texto libre ni tres tarjetas: es una lista
  desplegable (`<select id="apiCiclo">`) con solo 3 opciones, en el
  orden en que se publican en el SIIAU (A, V, B). El valor de cada
  opción es el código numérico (es lo que se manda en el request); el
  texto muestra "Ciclo A — 2027A (202710)" y marca el ciclo actual.
  La lista se llena al mostrar el Armador de Horarios
  (`renderizarOpcionesCiclo()`) y no pisa la elección del usuario: si
  el valor ya elegido sigue entre las opciones se conserva; si no, se
  usa la oferta en memoria y si tampoco está, el ciclo actual.
- Las 3 opciones dependen del mes (`ciclosDisponibles()`): nov-abr son
  el A que viene + el V y el B del año anterior (nov 2026 => 2027A,
  2026V, 2026B); may-oct son A, V y B del año en curso (may 2027 =>
  2027A, 2027V, 2027B, con V como actual; ago 2027 => lo mismo, con B
  como actual). El Verano del año en curso aparece en mayo, cuando se
  publica: en noviembre todavía no existe (por eso ya no sale 2027V).

## Mejoras de diseño (2026-11-28)

- **Carga:** Mermaid y html2pdf ahora van con `defer` en `index.html`
  (solo se usan bajo demanda: el dashboard y exportar PDF); antes
  bloqueaban el primer pintado. Nueva pantalla de carga
  (`#pantallaCarga`: moneda pixel + barra animada) visible desde el
  primer pintado y quitada por `02-inicio.js` al arrancar la app
  (con `try/finally`, así no se queda pegada si algo falla); si tarda
  más de 20 s ofrece recargar la página. El `loader.js` sigue con
  XHR síncrono a propósito: `window.onload` es el punto de arranque
  y cargarlo asíncrono arriesgaba que el inicio no corriera.
- **Rendimiento en scroll:** el fondo cuadriculado ya no lleva
  `background-attachment: fixed` (en iOS Safari repintaba a cada
  frame al hacer scroll); ahora se mueve con el contenido.
- **Fuentes autoalojadas:** nuevo `frontend/fonts.css` con Pixelify
  Sans (variable 400-700) y Press Start 2P embebidas en base64, solo
  subset latin (cubre á/é/í/ó/ú/ñ/¡/¿ y la raya —). Ya no hay links
  a Google Fonts: el look arcade sobrevive sin internet. Nuevo
  `frontend/favicon.svg` (la moneda pixel) como favicon y
  apple-touch-icon.
- **Toasts:** cada tipo lleva su icono pixel (`check`/`x`/`info`, el
  último es un icono nuevo en `PX_ICONS`) además del color del borde,
  y entran con animación `toastIn` en pasos. El mensaje sigue siendo
  texto plano (sin HTML). El modal entra con `modalIn`.
- **Transiciones que faltaban:** la tarjeta de la malla ya no salta
  al pasar el mouse (misma transición en pasos que los botones), las
  filas del modal y los links tienen transición de color/fondo.
- **Iconos:** los glifos de texto ★/☆/✓/○ (que caían a la fuente del
  sistema porque Pixelify no los trae) ahora son iconos pixel:
  `pxIcon('star')` en fijar horarios y `pxIcon('check')` en el
  onboarding y en "Ya tienes oferta…". Se quitaron los dos emojis
  que quedaban en comentarios (`12-ux.js`, `13-comparador.js`).
- **Legibilidad:** placeholder `#6e6a9b` (3.8:1) → `#8f8ab8`
  (5.9:1); la hora del mini-calendario sube de 6px a 8px, la del
  calendario de 8px a 9px y su encabezado de 8px a 9px; el campo del
  código de sesión usa la fuente del tema en vez de `monospace`.
- **Spinners:** los inputs numéricos ya no muestran las flechas de
  subir/bajar en Chrome/Safari (`::-webkit-inner-spin-button`).

## Sin prompt() nativos (2026-11-28)

- Nuevo `inputArcade({titulo, mensaje, valorInicial, placeholder, tipo,
  inputMode, min, max, maxLength, textoConfirmar, textoCancelar})` en
  `14-mejoras.js`: modal arcade con campo de texto que reutiliza
  `.modal-overlay` / `.modal` y la clase `.modal-input` (la misma del
  código de respaldo). Devuelve `Promise<string|null>`: el texto o
  `null` si se cancela (botón Cancelar, Escape o tocar fuera); Enter
  confirma. Sin CSS nuevo: los inputs globales y `.modal-input` ya
  cubren el estilo (16px, sin zoom en iOS).
- `cambiarEstadoSemestre` (`05-materias-malla.js`): la calificación
  final del cambio de estado en lote ya no usa `prompt()`; el modal
  pide un número 0-100 con la calificación anterior como valor
  inicial (50 si es reprobada, 60 en el resto). Cancelar equivale a
  "Sin calificación": se conserva la que tenía o queda en 0, y el
  estado no se revierte, igual que antes. El `forEach` pasó a
  `for...of` para poder esperar cada modal sin cancelar todo el lote.
- `cargarSemestreGenerador` (`09-generador.js`, ahora `async`): la
  clave real de una optativa ya no usa `prompt()`; el modal pide la
  clave (ej. I5828, máx. 10 caracteres). Cancelar u omitir equivale a
  dejarla vacía: esa optativa no entra al generado, igual que antes.
  Se llama solo desde el botón "Cargar" de `generador-page.html`, así
  que volverla `async` no cambia nada más.
- Con esto no queda ningún `alert()`, `confirm()` ni `prompt()`
  nativo en el frontend.

## Sin alert()/confirm() nativos (2026-11-28, push 8edb9ac)

- Ya no queda ningún `alert()` ni `confirm()` nativo en el frontend
  (eran 8 + 4): todo pasa por `showToast()` o por el modal
  `confirmArcade()` de `14-mejoras.js`.
- Errores y avisos con toast: carrera inválida o malla no encontrada en
  el servidor (`04-catalogos.js`), campos obligatorios vacíos
  (`05-materias-malla.js`), comparador sin oferta o sin NRC válidos y
  aviso de truncado a 10 NRC (`13-comparador.js`).
- Confirmaciones con modal arcade: reemplazar la malla por la oficial,
  reemplazar una materia que ya ocupa la casilla y cambiar el estado de
  todo un semestre. `agregarMateria()` y `cambiarEstadoSemestre()` ahora
  son `async` para esperar la respuesta del modal.
- El aviso del Art. 35 (segunda reprobación = baja definitiva) usa el
  modal arcade con "Entendido", porque es algo que el usuario debe
  confirmar haber leído, no un toast que se esfuma solo.
- Quedan 2 `prompt()` nativos (calificación al cambiar estado en lote y
  clave real de optativa en el generador): esos piden escribir un dato,
  así que quitarlos requiere un modal arcade con campo de texto, no se
  hizo en este cambio.

## Dashboard activado (2026-11-28, push 8edb9ac)

- El botón "Analítica" en `frontend/partials/nav.html` estaba comentado:
  la página (`partials/dashboard-page.html`), su JS
  (`frontend/js/10-dashboard.js`, Mermaid vía CDN) y el manejador en
  `03-navegacion.js` ya existían, solo faltaba la entrada en el menú.
- Ahora el botón está activo (con su `nav-short` para móvil). Los botones
  de Servicio Social y Prácticas Prof. siguen comentados, eso no se tocó.
- Verificado con la malla INQU: semestres proyectados, créditos aprobados
  / total de la carrera, eficiencia, 5 cuellos de botella y grafos de
  dependencias Mermaid; con malla vacía muestra el estado vacío con el
  botón de datos demo.

## Semestre de Proyectos Modulares (2026-11-28, push d9fc59c)

- Los proyectos modulares de INDU e INME, que no tienen casilla en los
  mapas oficiales (pero sí son obligatorios según el plan de estudios de
  pregrado), ahora viven en un semestre propio al final de la malla, en
  vez de repartidos en celdas vacías: INDU semestre 9 (I7397-I7401,
  letras A–E, 10 créditos) e INME semestre 10 (I7474-I7477, letras A–D,
  8 créditos). Totales sin cambio: INDU 78 materias / 457 créditos,
  INME 78 / 468.
- La app ya era dinámica en semestres (el grid, las listas y el
  generador leen los semestres de los datos), así que el único cambio de
  código es la etiqueta: en `frontend/js/06-renderizado.js`
  (`esSemestreProyectos` / `etiquetaSemestre`) ese semestre se muestra
  como "Proyectos Modulares" en las listas, en el desplegable del
  generador y en el diálogo de cambio de estado en lote, y en el grid
  lleva un banner de ancho completo que dice literalmente "Proyectos
  Modulares" (la esquina de la fila solo marca "PM"). Se detecta por
  datos (todas sus materias empiezan con "PROYECTO MODULAR"), sin
  números fijos por carrera.
- INQU no cambia: sus proyectos modulares (I5869-I5872, 2 cr cada uno)
  ya van en su semestre respectivo (4A, 6B, 7E, 8H) según su plan.
- `tools/validar-mallas.py` ahora permite de 8 a 70 créditos por
  semestre (antes 15-70) por el semestre de proyectos.

## Corrección malla INME según mapa oficial (2026-11-28)

- La malla de INME se reacomodó completa según el mapa curricular oficial
  (enero 2023, `ing_mecanica-1.pdf`): fila = semestre, columna = letra
  (A–K). 74 de 75 materias cambiaron de celda; solo I7415 Química Básica
  ya estaba bien (1C). La malla provisional de la v2 queda reemplazada.
- Los créditos de las 69 materias del mapa coinciden con el PDF.
- Prerrequisitos ahora según las etiquetas PR del mapa (24 cambios):
  se agregaron los de los seminarios modulares (cada uno pide el anterior)
  y varios de cadena; se corrigieron 9 (p. ej. I7414 Electromagnetismo
  ahora pide I7413 Dinámica, no I7416; I7432 Máquinas Térmicas I pide
  I7435 Transferencia de Calor; I7462 Redes Eléctricas pide I7428
  Circuitos II); se quitaron 6 que el mapa no trae (I6920, I7426, I7424,
  I7448, I7438, I7417 — si alguna hoja de UA dice otra cosa, avísame y
  la restauro).
- El modelo solo guarda un prerrequisito por materia, pero el mapa trae
  dos en 8 casos; se guardó el primero y el segundo queda aquí: I7414
  también pide I7421 Cálculo; I7419 también I5802 Álgebra; I7449 también
  I7420 Cálculo Avanzado; I7442 también I7434 Mecánica de Materiales;
  I7435 también I7422 EDO; I7447 también I7433 Fluidos; I7425 también
  I7422 EDO; I7462 también I7449 Teoría Electromagnética.
- Los 8 simultáneos (SM) de los laboratorios ya coincidían con el mapa y
  no cambiaron. I7476 Proyecto Modular de Automatización pasó su
  prerrequisito I7437 a simultáneo porque ambos caen en 9no semestre.
- Se agregaron las 3 optativas del mapa como comodines OAINME (8A, 9A,
  9B), 7 créditos cada una (el mapa no indica créditos; es el valor
  estándar de optativa). El mapa no distingue abierta/movilidad, así
  que las tres quedaron como Optativa Abierta.
- Materias que no están en el mapa pero se conservan en celdas vacías
  del 9no semestre: proyectos modulares I7474 (9G), I7475 (9H), I7476
  (9I), I7477 (9J), I5984 prácticas (9K, 20 cr) y SSINME servicio social
  (9C, 0 cr). SSINME se agregó también al catálogo (89 entradas, 0 nulas).
- Nombres ajustados a los oficiales: ÓPTICA Y ACÚSTICA, TALLER DE
  MEDICIONES MECÁNICAS Y ELÉCTRICAS, INSTALACIONES ELÉCTRICAS E
  ILUMINACIÓN.
- INME ahora: 78 materias, 468 créditos, por semestre {1: 42, 2: 52,
  3: 55, 4: 55, 5: 49, 6: 47, 7: 52, 8: 56, 9: 60}.
- Push 58141ac (2026-11-28): estos cambios (INDU + INME) ya están en
  main de GitHub.

## Corrección malla INDU según mapa oficial (2026-11-28)

- La malla de INDU se reacomodó completa según el mapa curricular oficial
  (octubre 2018, `malla_2018a.pdf`): fila = semestre, columna = letra
  (A–K; la columna K es nueva y el grid la muestra solo). 63 materias
  cambiaron de celda; 7 quedaron donde estaban (I7353, I7351, I7359,
  I7362, I7398, IA896, I7407). Los créditos de las 62 materias del mapa
  coinciden con el PDF.
- Se agregaron las 8 optativas del mapa como comodines: OPTATIVA ABIERTA
  (`OAINDU`, `OAINDU-2/3/4`) en 4E, 5E, 6E, 7E y OPTATIVA DE MOVILIDAD
  (`OMINDU`, `OMINDU-2/3/4`) en 7C, 8A, 8B, 8C. El generador pide la clave
  real al usarlas.
- Materias que no están en el mapa 2018 pero se conservan en celdas
  vacías: I7407 (1H), proyectos modulares I7397 (7B), I7401 (6B), I7398
  (8E), I7400 (8H), I7399 (8K), IA896 prácticas (8I) y SSINDU servicio
  social (8F).
- Nombres ajustados a los oficiales: INVESTIGACIÓN (no INVESTIGACIONES)
  DE OPERACIONES I/II, SEMINARIO DE ESTUDIO DEL TRABAJO, FINANZA.
- INDU ahora: 78 materias, 457 créditos, por semestre {1: 61, 2: 53,
  3: 57, 4: 54, 5: 66, 6: 56, 7: 54, 8: 56}. El 5to semestre tiene 66
  créditos según el mapa oficial, por eso `tools/validar-mallas.py`
  ahora permite hasta 70 créditos por semestre.
- Corrección del catálogo INDU: la fusión había dejado 88 entradas en
  `null` (las que venían solo del repo: tronco común I5799–I5880,
  I6483–I6495, IA896, V2455...), lo que rompía el autocompletado del
  formulario manual (`cargarDatalist` se detenía en la primera nula). Se
  restauraron los valores del repo; IA896 quedó con 20 créditos
  (oficial) y se agregó SSINDU (servicio social, 0 cr). Catálogo INDU:
  165 entradas, 0 nulas.
- Push 58141ac (2026-11-28): ya están en main, junto con la
  corrección de INME.

## Pendiente

- INME: malla corregida según el mapa oficial (enero 2023); ya no es
  provisional (ver arriba).
- INDU: prácticas confirmadas como `IA896` de 20 créditos (fuente oficial
  + publicación CUCEI); ya está en la malla y en el catálogo.
- Dashboard, Servicio Social y Prácticas eliminados del código (ver la
  sección de limpieza 2026-12-01 arriba); si se quieren de vuelta, están
  en el historial de Git.
- No queda ningún `alert()`, `confirm()` ni `prompt()` nativo en el
  frontend (los 2 últimos `prompt()` se reemplazaron por el modal
  `inputArcade`; ver arriba).
- Verificación hecha en local (sin backend Render/SIIAU ni Mongo reales):
  `node --check` en los 14 JS restantes, validación de las 3 mallas con
  `tools/validar-mallas.py`, sintaxis de `backend/server.ts` y servidor
  temporal en `frontend/` con curl 200 en los archivos que quedan (y 404
  en los eliminados).
