# Mi web personal

Mi portfolio, publicado en **https://jbalaguersalas.github.io/**

Estoy empezando en el desarrollo web y en esta página enseño las prácticas que he hecho en el bootcamp Full Stack de The Bridge. La hice con HTML, CSS y JavaScript, sin frameworks. Para las animaciones uso GSAP con ScrollTrigger, y Lenis para el scroll suave. El código (clases, variables y comentarios) está en inglés. El núcleo son `index.html`, `style.css` y `script.js`, más `boot.js` (lo que se ejecuta antes de pintar la página).

Uso mucho la IA para aprender: me explica los errores y me ayuda cuando me atasco.

## Qué tiene

- **Portada**: mi nombre en grande sobre mi foto. Donde las letras tocan la foto, los colores se invierten. Una luz sigue al ratón por la foto y las letras hacen una ola cuando pasas cerca.
- **Banda ASCII**: una franja de caracteres que dibujan luz y sombra en movimiento. Cerca del ratón los caracteres se revuelven como en una terminal.
- **De un vistazo**: cuatro tarjetas con mi nivel, lo que he practicado, mi actividad en GitHub y cómo aprendo.
- **Proyectos**: diez tarjetas con filtros. Arriba van los destacados: Furniro (la tienda en equipo, con mis tareas), Rastro con su API y dos APIs con NestJS. Las capturas se desplazan al pasar el ratón y el resto enseña un trozo del código.
- **Sobre mí**: lo que busco en cuatro datos y mi formación en una ficha de papel. La ficha se revela tras una línea de escaneo y el raíl de la formación se dibuja solo.
- **Recorrido**: lo que vi cada mes del bootcamp, como una agenda.
- **Con qué trabajo**, **contacto** con un botón para copiar mi correo, y un pie con mi nombre gigante.

## Diseño

Me inspiré en la web de Griffin y en las plantillas Keynote y Soren que vi en godly.design.

- Colores: negro cálido, crema y un solo acento lavanda. Están todos en variables en `:root`.
- Fuentes: **Instrument Sans** para el nombre y los textos, **Newsreader** para los titulares e **IBM Plex Mono** para el código.
- Funciona en móvil: la portada se recoloca y los filtros se pueden deslizar.

## Accesibilidad

- Si el sistema tiene activado "reducir movimiento", o si GSAP no carga, la web se ve entera y quieta.
- Todo se puede usar con el teclado y tiene un enlace para saltar a los proyectos.
- Los enlaces que abren otra pestaña lo avisan a los lectores de pantalla.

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

Levanta un servidor en la carpeta (por ejemplo `npx serve`) y abre la dirección que te dé. GSAP y Lenis van en `vendor/`; solo necesitas internet para las fuentes.

## Comprobaciones

Para lo de arriba no hace falta instalar nada. Para comprobar el código hace falta Node.js:

```
npm ci
npx playwright install chromium
npm run lint      # revisa el JavaScript con ESLint
npm run validate  # revisa el HTML (index.html y los dos CV)
npm test          # abre la web en Chromium y comprueba que carga sin errores
```

GitHub Actions ejecuta estas comprobaciones en cada cambio (`.github/workflows/ci.yml`). Las versiones de las herramientas están fijadas en `package.json`.

Las comprobaciones necesitan Node.js 20.11 o superior (el servidor de pruebas usa `import.meta.dirname`).
