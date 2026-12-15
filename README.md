# Mi web personal

Mi portfolio, publicado en **https://jbalaguersalas.github.io/**

Estoy empezando en el desarrollo web y en esta página enseño las prácticas que he hecho en el bootcamp Full Stack de The Bridge. La hice con HTML, CSS y JavaScript, sin frameworks. Para las animaciones uso GSAP con ScrollTrigger, y Lenis para el scroll suave. El código (clases, variables y comentarios) está en inglés. El núcleo son `index.html` y `style.css`. El JavaScript está en la carpeta `js/`, dividido en módulos (uno por cada parte de la página) y con `js/main.js` como punto de entrada. Además hay un `boot.js` (lo que se ejecuta antes de pintar la página).

Uso mucho la IA para aprender: me explica los errores y me ayuda cuando me atasco.

## Qué tiene

- **Portada**: mi nombre en grande sobre mi foto. Donde las letras tocan la foto, los colores se invierten. Una luz sigue al ratón por la foto y las letras hacen una ola cuando pasas cerca.
- **Tema claro y oscuro**: un botón en la barra de arriba cambia entre los dos con un fundido. La web recuerda la elección y, la primera vez, sigue el ajuste del sistema. En claro la foto de la portada se invierte para que su fondo negro desaparezca sobre el papel.
- **Banda ASCII**: dos manos dibujadas con caracteres. Al acercar el ratón al hueco entre los dedos salta un rayo, y al soltarlo una descarga recorre los brazos.
- **De un vistazo**: cuatro tarjetas con mi nivel, lo que he practicado, mi actividad en GitHub y cómo aprendo.
- **Proyectos**: diez tarjetas con filtros. Arriba van los destacados: Furniro (la tienda en equipo, con mis tareas), Rastro con su API y dos APIs con NestJS. Las capturas se desplazan al pasar el ratón y el resto enseña un trozo del código.
- **Sobre mí**: lo que busco en cuatro datos y mi formación en una ficha de papel. La ficha se revela tras una línea de escaneo y el raíl de la formación se dibuja solo.
- **Recorrido**: lo que vi cada mes del bootcamp, como una agenda.
- **Con qué trabajo**, **contacto** con un botón para copiar mi correo, y un pie con mi nombre gigante.

## Diseño

Me inspiré en la web de Griffin y en las plantillas Keynote y Soren que vi en godly.design.

- Colores: negro cálido, crema y un solo acento lavanda. Están todos en variables en `:root`, y el tema claro las redefine en `:root[data-theme="light"]`. Los colores de la banda ASCII tienen sus propias variables (`--ascii-*`).
- Fuentes: **Instrument Sans** para el nombre y los textos, **Newsreader** para los titulares e **IBM Plex Mono** para el código.
- Funciona en móvil: la portada se recoloca y los filtros se pueden deslizar.

## Accesibilidad

- Si el sistema tiene activado "reducir movimiento", o si GSAP no carga, la web se ve entera y quieta.
- Todo se puede usar con el teclado y tiene un enlace para saltar a los proyectos.
- Los enlaces que abren otra pestaña lo avisan a los lectores de pantalla.
- El botón del tema dice a los lectores de pantalla a qué tema va a cambiar.

## Seguridad

- Una política CSP en `index.html` limita qué puede cargar la página y desde dónde: solo scripts propios y nada de código en línea. Lo que llega de la API de GitHub se pinta con `textContent`, nunca como HTML.
- Si el navegador bloquea el almacenamiento, la web funciona igual; el tema simplemente no se recuerda.
- Dependabot revisa cada semana las acciones de GitHub y las herramientas de `package.json`, y la CI pasa `npm audit` en cada cambio.

## El currículum

Hay dos versiones, las dos en HTML preparado para A4 y exportadas a PDF con Edge:

- `cv/cv.html`: mi CV de siempre (foto, nombre en recuadro gris y dos columnas) con el contenido de desarrollador. Es el que se descarga desde la web.
- `cv/cv-ats.html`: una columna y sin adornos, para los portales de empleo que leen el CV de forma automática (ATS).

```
node tools/build.mjs
```

Genera los dos PDF en `cv/` e `img/og.png` (la imagen que se ve al compartir el enlace). Los CV usan fuentes estáticas guardadas en `cv/fonts` para que el PDF lleve texto normal. El script busca Edge en su ruta de Windows; si está en otra carpeta, indícala con la variable `EDGE_PATH`, apuntando a `msedge.exe`.

Mi teléfono no está en el repositorio. Si existe `~/Desktop/DOCUMENTOS/CV-privado/contacto.json`, el mismo script crea allí las versiones privadas con el teléfono.

## Cómo verla en local

Levanta un servidor en la carpeta (por ejemplo `npx serve`) y abre la dirección que te dé. GSAP y Lenis van en `vendor/` y las fuentes en `fonts/`, así que la web funciona sin internet (salvo la actividad de GitHub). Las fuentes se sirven desde el propio sitio para que las visitas no lleguen a Google.

## Comprobaciones

Para lo de arriba no hace falta instalar nada. Para comprobar el código hace falta Node.js:

```
npm ci
npx playwright install chromium
npm run lint      # revisa el JavaScript con ESLint
npm run validate  # revisa el HTML (index.html y los dos CV)
npm test          # abre la web en Chromium: carga sin errores, filtros, tema claro/oscuro y menú centrado
```

GitHub Actions ejecuta estas comprobaciones en cada cambio (`.github/workflows/ci.yml`). Las versiones de las herramientas están fijadas en `package.json`.

Las comprobaciones necesitan Node.js 20.11 o superior (el servidor de pruebas usa `import.meta.dirname`).
