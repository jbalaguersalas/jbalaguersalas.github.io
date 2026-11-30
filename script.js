// Web de Shema. Sin GSAP o con movimiento reducido, todo se ve igual pero quieto.
(function () {
  const raiz = document.documentElement;
  const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const conRaton = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const tieneGsap = typeof window.gsap !== "undefined";
  const css = getComputedStyle(raiz);
  const token = (n) => css.getPropertyValue(n).trim();
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ---------- Copiar correo ---------- */
  const copiar = $("#copiar");
  const aviso = $("#aviso");
  if (copiar) {
    let espera;
    copiar.addEventListener("click", async () => {
      clearTimeout(espera);
      try {
        await navigator.clipboard.writeText("paysecuredev@protonmail.com");
        aviso.textContent = "Correo copiado.";
        copiar.textContent = "Copiado";
      } catch (e) {
        aviso.textContent = "No he podido copiarlo. El correo es paysecuredev@protonmail.com";
      }
      espera = setTimeout(() => { aviso.textContent = ""; copiar.textContent = "Copiar correo"; }, 2500);
    });
  }

  /* ---------- Líneas de código: cada línea en su span ---------- */
  $$(".panel pre").forEach((pre) => {
    pre.innerHTML = pre.innerHTML.split("\n").map((l) => `<span class="ln">${l || " "}</span>`).join("");
    const barra = document.createElement("span");
    barra.className = "barrido";
    pre.prepend(barra);
  });
  /* ---------- Filtros ---------- */
  const filtros = $$(".filtro");
  const tarjetas = $$(".tarjeta");
  const linea = $(".filtro-linea");
  function moverLinea(boton) {
    if (!linea || !boton) return;
    linea.style.transform = `translateX(${boton.offsetLeft}px) scaleX(${boton.offsetWidth / 100})`;
  }
  moverLinea($(".filtro.activo"));
  if (document.fonts) document.fonts.ready.then(() => moverLinea($(".filtro.activo")));
  // Los enlaces que abren otra pestaña lo dicen para los lectores de pantalla
  $$('a[target="_blank"]').forEach((a) => a.insertAdjacentHTML("beforeend", '<span class="oculto"> (se abre en otra pestaña)</span>'));
  window.addEventListener("resize", () => moverLinea($(".filtro.activo")));

  // El número de cada filtro se cuenta solo, para que no se desfase al añadir proyectos
  filtros.forEach((b) => {
    const f = b.dataset.filtro, sup = $("sup", b);
    if (sup) sup.textContent = f === "todos" ? tarjetas.length : tarjetas.filter((t) => t.dataset.tipo.split(" ").includes(f)).length;
  });
  const titulosRejilla = $$(".rejilla-titulo");
  function aplicarFiltro(filtro) {
    tarjetas.forEach((t) => {
      const tipos = t.dataset.tipo.split(" ");
      t.classList.toggle("oculta", filtro !== "todos" && !tipos.includes(filtro));
    });
    // Si un grupo se queda sin tarjetas, su título también se esconde
    titulosRejilla.forEach((ti) => {
      const rejilla = ti.nextElementSibling;
      ti.classList.toggle("vacio", !!rejilla && !$$(".tarjeta:not(.oculta)", rejilla).length);
    });
  }
  // Cambio de filtro con fundido: las tarjetas se desvanecen, se aplica el filtro y las nuevas
  // entran escalonadas desde abajo. Antes se movían de un sitio a otro (Flip) y por el camino
  // se pisaban entre ellas; con el fundido ninguna pasa nunca por encima de otra.
  let cambio = null;
  filtros.forEach((boton) => {
    boton.addEventListener("click", () => {
      const filtro = boton.dataset.filtro;
      filtros.forEach((b) => {
        b.classList.toggle("activo", b === boton);
        b.setAttribute("aria-pressed", b === boton ? "true" : "false");
      });
      moverLinea(boton);
      if (!tieneGsap || quieto) return aplicarFiltro(filtro);
      // Si había un cambio a medias (clics rápidos), se corta y se empieza desde el estado limpio
      if (cambio) cambio.kill();
      gsap.killTweensOf(tarjetas);
      const visibles = tarjetas.filter((t) => !t.classList.contains("oculta"));
      cambio = gsap.to(visibles, {
        opacity: 0, y: 12, duration: 0.18, ease: "power2.in",
        onComplete: () => {
          aplicarFiltro(filtro);
          gsap.set(tarjetas, { clearProps: "opacity,transform" });
          ScrollTrigger.refresh();
          cambio = gsap.fromTo(tarjetas.filter((t) => !t.classList.contains("oculta")),
            { opacity: 0, y: 28 },
            { opacity: 1, y: 0, duration: 0.5, stagger: 0.05, ease: "power3.out", clearProps: "opacity,transform" });
        },
      });
    });
  });

  /* ---------- Desplazarse a una sección (con Lenis se cambia por su versión suave) ---------- */
  let irA = (el) => el.scrollIntoView({ behavior: quieto ? "auto" : "smooth", block: "center" });

  /* ---------- Tecnologías: cuántas prácticas usan cada una, y al pulsar se iluminan ---------- */
  const usaTec = (t, tec) => {
    const n = tec.toLowerCase();
    return $$(".chips span", t).some((s) => s.textContent.trim().toLowerCase() === n) || t.dataset.tipo.split(" ").includes(n);
  };
  let quitarResalte;
  function limpiarResalte() {
    clearTimeout(quitarResalte);
    tarjetas.forEach((t) => t.classList.remove("resaltada", "apagada"));
  }
  $$(".tec").forEach((b) => {
    const tec = b.textContent.trim();
    const n = tarjetas.filter((t) => usaTec(t, tec)).length;
    if (!n) {
      const s = document.createElement("span");
      s.className = "tec"; s.textContent = tec;
      return b.replaceWith(s);
    }
    b.dataset.n = n;
    b.insertAdjacentHTML("beforeend", `<sup aria-hidden="true">${n}</sup>`);
    b.setAttribute("aria-label", `${tec}: ver ${n === 1 ? "la práctica" : `las ${n} prácticas`} que la usan`);
    b.addEventListener("click", () => {
      const todos = $('.filtro[data-filtro="todos"]');
      if (todos && !todos.classList.contains("activo")) todos.click();
      limpiarResalte();
      tarjetas.forEach((t) => t.classList.add(usaTec(t, tec) ? "resaltada" : "apagada"));
      irA(tarjetas.find((t) => t.classList.contains("resaltada")));
      quitarResalte = setTimeout(limpiarResalte, 5000);
    });
  });
  filtros.forEach((f) => f.addEventListener("click", limpiarResalte));

  /* ---------- Actividad de GitHub en directo ---------- */
  const actividad = $("#actividad");
  const USUARIO = "jbalaguersalas";
  const leerCache = (k) => { try { const v = JSON.parse(sessionStorage.getItem(k)); return v && Date.now() - v.t < 600000 ? v.d : null; } catch (e) { return null; } };
  const guardarCache = (k, d) => { try { sessionStorage.setItem(k, JSON.stringify({ t: Date.now(), d })); } catch (e) { /* sin almacenamiento */ } };
  async function pedir(url, k) {
    const c = leerCache(k);
    if (c) return c;
    const r = await fetch(url, { headers: { Accept: "application/vnd.github+json" } });
    if (!r.ok) throw new Error(r.status);
    const d = await r.json();
    guardarCache(k, d);
    return d;
  }
  const rtf = new Intl.RelativeTimeFormat("es", { numeric: "auto" });
  function haceCuanto(fecha) {
    const s = (new Date(fecha) - Date.now()) / 1000;
    const pasos = [[60, "second"], [60, "minute"], [24, "hour"], [7, "day"], [4.35, "week"], [12, "month"], [Infinity, "year"]];
    let v = s;
    for (const [lim, u] of pasos) { if (Math.abs(v) < lim) return rtf.format(Math.round(v), u); v /= lim; }
  }
  const svg = (d) => `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const ICONOS = {
    push: svg('<path d="M8 13V3M4 7l4-4 4 4"/>'),
    merge: svg('<circle cx="4" cy="3.5" r="1.5"/><circle cx="4" cy="12.5" r="1.5"/><circle cx="12" cy="8" r="1.5"/><path d="M4 5v6M4 5c0 3 2 3 6.5 3"/>'),
    pr: svg('<circle cx="4" cy="3.5" r="1.5"/><circle cx="4" cy="12.5" r="1.5"/><circle cx="12" cy="12.5" r="1.5"/><path d="M4 5v6M12 11V6.5c0-1.5-1-2.5-2.5-2.5H7"/>'),
    nuevo: svg('<path d="M8 3v10M3 8h10"/>'),
    otro: svg('<circle cx="8" cy="8" r="2"/>'),
  };
  function describir(e) {
    const p = e.payload || {};
    switch (e.type) {
      case "PushEvent": {
        const n = p.size || (p.commits || []).length;
        return [ICONOS.push, n > 1 ? `Subió ${n} commits a` : "Subió cambios a"];
      }
      case "PullRequestEvent":
        if (p.action === "merged" || (p.action === "closed" && p.pull_request && p.pull_request.merged)) return [ICONOS.merge, "Fusionó un pull request en"];
        return [ICONOS.pr, p.action === "opened" ? "Abrió un pull request en" : "Pull request en"];
      case "CreateEvent":
        return [ICONOS.nuevo, p.ref_type === "repository" ? "Creó el repositorio" : "Creó una rama en"];
      default: return [ICONOS.otro, "Actividad en"];
    }
  }
  if (actividad) {
    pedir(`https://api.github.com/users/${USUARIO}/events/public?per_page=30`, "gh-eventos").then((eventos) => {
      const vistos = new Set();
      const lista = eventos.filter((e) => {
        const clave = e.type + e.repo.name;
        if (vistos.has(clave)) return false;
        vistos.add(clave); return true;
      }).slice(0, 4);
      if (!lista.length) throw new Error("vacío");
      actividad.innerHTML = lista.map((e) => {
        const [icono, que] = describir(e);
        const repo = e.repo.name.replace(`${USUARIO}/`, "");
        return `<li><a href="https://github.com/${e.repo.name}" target="_blank" rel="noopener"><span class="act-icono" aria-hidden="true">${icono}</span><span class="act-texto"><span class="act-que">${que}</span><span class="act-repo">${repo}</span><span class="act-cuando">${haceCuanto(e.created_at)}</span></span><span class="oculto"> (se abre en otra pestaña)</span></a></li>`;
      }).join("");
      if (window.gsap && !quieto) gsap.from($$("li", actividad), { opacity: 0, y: 10, duration: 0.5, stagger: 0.08, ease: "power2.out" });
    }).catch(() => {
      actividad.innerHTML = '<li><span class="act-icono" aria-hidden="true">•</span><span class="act-texto"><span class="act-que">Ahora mismo no puedo cargar mi actividad.</span><span class="act-cuando">Puedes verla en mi perfil de GitHub.</span></span></li>';
    });
  }

  /* ---------- Luz que sigue al cursor en paneles, fichas y muro ---------- */
  $$(".panel, .muro, .carta").forEach((el) => {
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--x", `${e.clientX - r.left}px`);
      el.style.setProperty("--y", `${e.clientY - r.top}px`);
    });
  });

  /* ---------- Varita mágica: la página de juguete cambia de color ---------- */
  const varita = $(".panel-varita");
  if (varita) {
    const bloques = $$(".varita-pagina .v", varita);
    let ultimo = null, ultimaChispa = 0;
    const pintar = (b) => {
      b.dataset.c = String(((Number(b.dataset.c) || 0) % 4) + 1);
      b.classList.add("toque");
      setTimeout(() => b.classList.remove("toque"), 250);
    };
    varita.addEventListener("pointermove", (e) => {
      varita.classList.add("usada");
      const bajo = document.elementFromPoint(e.clientX, e.clientY);
      if (bajo && bloques.includes(bajo) && bajo !== ultimo) { pintar(bajo); ultimo = bajo; }
      const ahora = performance.now();
      if (!quieto && tieneGsap && ahora - ultimaChispa > 28) {
        ultimaChispa = ahora;
        const r = varita.getBoundingClientRect();
        const ch = document.createElement("span");
        ch.className = "chispa";
        ch.style.left = `${e.clientX - r.left}px`;
        ch.style.top = `${e.clientY - r.top}px`;
        ch.style.background = token(`--v${1 + Math.floor(Math.random() * 4)}`);
        varita.appendChild(ch);
        gsap.to(ch, {
          x: gsap.utils.random(-24, 24), y: gsap.utils.random(-30, 10), scale: 0, opacity: 0,
          duration: gsap.utils.random(0.5, 0.9), ease: "power2.out", onComplete: () => ch.remove(),
        });
      }
    });
    varita.addEventListener("pointerleave", () => (ultimo = null));
  }

  /* ---------- Barra: se esconde al bajar, vuelve al subir ---------- */
  const barra = $(".barra");
  let ultimaY = window.scrollY;
  window.addEventListener("scroll", () => {
    const y = window.scrollY;
    barra.classList.toggle("oculta", y > ultimaY && y > 300);
    barra.classList.toggle("con-fondo", y > 80);
    ultimaY = y;
  }, { passive: true });

  const enlaces = $$(".barra-nav a");
  const vigilante = new IntersectionObserver((entradas) => {
    entradas.forEach((en) => {
      if (en.isIntersecting) enlaces.forEach((a) => a.classList.toggle("actual", a.getAttribute("href") === "#" + en.target.id));
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  ["proyectos", "recorrido", "contacto"].forEach((id) => { const s = document.getElementById(id); if (s) vigilante.observe(s); });

  /* ---------- Banda ASCII: las manos de La creación de Adán ----------
     La foto (img/manos.jpg) se reduce a una rejilla y cada celda elige un carácter
     según lo clara que sea. El ratón es una linterna: lo que tiene cerca se ilumina y
     gana detalle. Si acercas el cursor al hueco entre los dedos, la chispa crece y al
     llegar salta un rayo de un dedo al otro y las dos manos se encienden. */
  const lienzo = $("#ascii");
  if (lienzo) {
    const ctx = lienzo.getContext("2d");
    const rampa = " .,:;-=+*#%@";
    const chispazo = "*+#%@&$/\\|<>";
    let celdaX = 6, celdaY = 11, letra = 10;
    // Puntas de los dedos, en proporción a la foto (0 a 1)
    const dedoIzq = { x: 0.468, y: 0.535 }, dedoDer = { x: 0.517, y: 0.49 };
    let ancho = 0, alto = 0, cols = 0, filas = 0, t = 0, visible = true;
    let brillo = new Float32Array(0);
    let puntaA = { x: -999, y: -999 }, puntaB = { x: -999, y: -999 }, hueco = { x: -999, y: -999 };
    const raton = { x: -999, y: -999, dentro: false };
    let ambiente = 1;   // lo encendido que está todo (baja cuando entra la linterna)
    let atraccion = 0;  // 0 lejos del hueco, 1 tocándolo
    let destello = 0;   // el fogonazo al tocar, que se apaga poco a poco
    let rayo = null, rayoHasta = 0, disparoHasta = -1;
    const colBajo = token("--linea-fuerte"), colMedio = token("--texto-2"), colAlto = token("--crema"), colLuz = token("--lavanda");
    const foto = new Image();
    foto.src = "img/manos.jpg";

    function muestrear() {
      brillo = new Float32Array(cols * filas);
      if (!foto.complete || !foto.naturalWidth) return;
      const fw = foto.naturalWidth, fh = foto.naturalHeight;
      const centro = (dedoIzq.x + dedoDer.x) / 2;
      const escala = Math.max(ancho / fw, (alto * 0.62) / fh);
      const ox = ancho / 2 - centro * fw * escala;
      const oy = (alto - fh * escala) / 2;
      const aPx = (p) => ({ x: ox + p.x * fw * escala, y: oy + p.y * fh * escala });
      puntaA = aPx(dedoIzq); puntaB = aPx(dedoDer);
      hueco = { x: (puntaA.x + puntaB.x) / 2, y: (puntaA.y + puntaB.y) / 2 };
      const mini = document.createElement("canvas");
      mini.width = cols; mini.height = filas;
      const m = mini.getContext("2d", { willReadFrequently: true });
      m.fillStyle = "#000"; m.fillRect(0, 0, cols, filas);
      m.drawImage(foto, ox / celdaX, oy / celdaY, (fw * escala) / celdaX, (fh * escala) / celdaY);
      let datos;
      try { datos = m.getImageData(0, 0, cols, filas).data; } catch { return; } // con file:// el navegador no deja leer la foto
      for (let i = 0; i < cols * filas; i++) {
        const l = datos[i * 4] / 255;
        brillo[i] = l < 0.1 ? 0 : Math.min(1, 1.08 * Math.pow((l - 0.1) / 0.9, 0.68)); // el negro del fondo se queda vacío
      }
    }
    function medir() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ancho = lienzo.clientWidth; alto = lienzo.clientHeight;
      const movil = ancho < 640;
      celdaX = movil ? 4 : 6; celdaY = movil ? 7 : 11; letra = movil ? 7 : 10;
      lienzo.width = ancho * dpr; lienzo.height = alto * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = `500 ${letra}px ${token("--f-mono")}`;
      ctx.textBaseline = "top";
      cols = Math.ceil(ancho / celdaX); filas = Math.ceil(alto / celdaY);
      muestrear();
    }

    // El rayo: una línea en zigzag nítida, hecha con / \ | - según hacia dónde va cada tramo.
    // Primero se calcula la forma (subdividiendo y desplazando el punto medio, como un rayo de verdad)
    // y luego se pasa a celdas de la rejilla para que sea un trazo continuo, sin huecos.
    function zigzag(a, b, desvio, niveles) {
      let puntos = [a, b];
      for (let n = 0; n < niveles; n++) {
        const nuevos = [puntos[0]];
        for (let k = 1; k < puntos.length; k++) {
          const p = puntos[k - 1], q = puntos[k];
          const largo = Math.hypot(q.x - p.x, q.y - p.y);
          const nx = -(q.y - p.y) / largo, ny = (q.x - p.x) / largo; // perpendicular al tramo
          const d = (Math.random() - 0.5) * desvio;
          nuevos.push({ x: (p.x + q.x) / 2 + nx * d, y: (p.y + q.y) / 2 + ny * d }, q);
        }
        puntos = nuevos;
        desvio *= 0.55;
      }
      return puntos;
    }
    function aCeldas(puntos) {
      const celdas = [], vistas = new Set();
      for (let k = 1; k < puntos.length; k++) {
        let c0 = Math.round(puntos[k - 1].x / celdaX), f0 = Math.round(puntos[k - 1].y / celdaY);
        const c1 = Math.round(puntos[k].x / celdaX), f1 = Math.round(puntos[k].y / celdaY);
        const dc = Math.abs(c1 - c0), df = Math.abs(f1 - f0), sc = c0 < c1 ? 1 : -1, sf = f0 < f1 ? 1 : -1;
        let err = dc - df;
        while (c0 !== c1 || f0 !== f1) {
          const e2 = 2 * err; let mc = 0, mf = 0;
          if (e2 > -df) { err -= df; c0 += sc; mc = sc; }
          if (e2 < dc) { err += dc; f0 += sf; mf = sf; }
          const ch = mf === 0 ? "-" : mc === 0 ? "|" : mc === mf ? "\\" : "/";
          const clave = c0 + "," + f0;
          if (!vistas.has(clave)) { vistas.add(clave); celdas.push({ c: c0, f: f0, ch }); }
        }
      }
      return celdas;
    }
    function nuevoRayo() {
      // Sale de bastante más atrás de cada dedo para que se vea largo
      const dir = { x: puntaB.x - puntaA.x, y: puntaB.y - puntaA.y };
      const ext = Math.max(50, ancho * 0.08) / Math.hypot(dir.x, dir.y);
      const inicio = { x: puntaA.x - dir.x * ext, y: puntaA.y - dir.y * ext };
      const fin = { x: puntaB.x + dir.x * ext, y: puntaB.y + dir.y * ext };
      const tronco = zigzag(inicio, fin, Math.hypot(fin.x - inicio.x, fin.y - inicio.y) * 0.45, 5);
      const ramas = [];
      const nRamas = 2 + Math.floor(Math.random() * 2);
      for (let r = 0; r < nRamas; r++) {
        const desde = tronco[2 + Math.floor(Math.random() * (tronco.length - 4))];
        const ang = (Math.random() < 0.5 ? -1 : 1) * (0.4 + Math.random() * 0.9) + (Math.random() < 0.5 ? 0 : Math.PI);
        const largo = celdaY * (2.5 + Math.random() * 3.5);
        ramas.push(...aCeldas(zigzag(desde, { x: desde.x + Math.cos(ang) * largo * 1.5, y: desde.y + Math.sin(ang) * largo }, largo * 0.5, 3)));
      }
      rayo = { tronco: aCeldas(tronco), ramas };
    }

    let franja = -1, franjaHasta = 0;
    function dibujar() {
      ctx.clearRect(0, 0, ancho, alto);
      if (!quieto && t > franjaHasta && Math.random() < 0.01) { franja = Math.floor(Math.random() * filas); franjaHasta = t + 0.25; }
      if (t > franjaHasta) franja = -1;

      // Linterna: con el ratón dentro, el resto se apaga un poco y la luz sigue al cursor
      ambiente += ((raton.dentro ? 0.7 : 1) - ambiente) * 0.06;
      const dH = raton.dentro ? Math.hypot((raton.x - hueco.x) / 1.4, raton.y - hueco.y) : 9999;
      atraccion += (Math.max(0, 1 - dH / 260) - atraccion) * 0.12;
      // Toca el hueco con el ratón, o toca la banda con el dedo en el móvil
      const tocando = dH < Math.max(40, celdaY * 4.5) || t < disparoHasta;
      if (tocando) {
        destello = 1;
        // La forma cambia unas 8 veces por segundo: se ve, pero va rápido
        if (t > rayoHasta) { nuevoRayo(); rayoHasta = t + 0.08 + Math.random() * 0.06; }
      } else {
        destello *= 0.95; // al soltar se apaga en algo más de medio segundo
        if (destello < 0.03) rayo = null;
      }

      const radio = Math.max(140, ancho * 0.13);
      const latido = quieto ? 0.6 : Math.pow(0.5 + 0.5 * Math.sin(t * (2.2 + atraccion * 6)), 3);
      const radioChispa = celdaY * (destello > 0.5 ? 1.6 : 2.2 + atraccion * 1.6);

      for (let f = 0; f < filas; f++) {
        for (let c = 0; c < cols; c++) {
          const x = c * celdaX, y = f * celdaY;
          const base = brillo[f * cols + c] || 0;

          const dx = (x - raton.x) / 1.3, dy = y - raton.y;
          const linterna = raton.dentro ? Math.pow(Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / radio), 1.6) : 0;
          // El fogonazo recorre los brazos desde los dedos hacia los hombros
          const ola = destello * Math.max(0, 1 - Math.abs(Math.abs(x - hueco.x) - (1 - destello) * ancho * 0.6) / 120);
          const v = Math.min(1, base * (ambiente + linterna * 0.9 + destello * 0.5) + base * ola * 0.6);
          const i = Math.min(rampa.length - 1, Math.floor(v * rampa.length));

          const sx = (x - hueco.x) / 1.6, sy = y - hueco.y;
          const enChispa = Math.max(0, 1 - Math.sqrt(sx * sx + sy * sy) / radioChispa) * Math.max(latido, atraccion * 0.8) * (1 - destello * 0.9); // con el rayo, la chispa se aparta
          if (enChispa > 0.15 && Math.random() < enChispa) {
            ctx.fillStyle = enChispa > 0.55 ? colAlto : colLuz;
            ctx.fillText(chispazo[Math.floor(Math.random() * chispazo.length)], x, y);
          } else if (f === franja && i > 0) {
            ctx.fillStyle = colLuz;
            ctx.fillText(chispazo[Math.floor(Math.random() * chispazo.length)], x, y);
          } else if (i > 0) {
            ctx.fillStyle = ola > 0.3 ? colLuz : v > 0.55 || linterna > 0.5 ? colAlto : v > 0.22 ? colMedio : colBajo;
            ctx.fillText(rampa[i], x, y);
          }
        }
      }

      // Fogonazo: al tocar, toda la banda se tiñe un instante de lavanda
      if (destello > 0.6) {
        ctx.save(); ctx.globalAlpha = (destello - 0.6) * 0.15; ctx.fillStyle = colLuz;
        ctx.fillRect(0, 0, ancho, alto); ctx.restore();
      }
      if (rayo) {
        // Un parpadeo suave, no aleatorio: el rayo respira mientras dura
        const parpadeo = 0.8 + 0.2 * Math.sin(t * 40);
        ctx.save();
        ctx.font = `700 ${letra + 2}px ${token("--f-mono")}`;
        // Las ramas, en lavanda y más finas
        ctx.globalAlpha = destello * 0.75 * parpadeo; ctx.fillStyle = colLuz;
        for (const p of rayo.ramas) { ctx.clearRect(p.c * celdaX, p.f * celdaY, celdaX, celdaY); ctx.fillText(p.ch, p.c * celdaX, p.f * celdaY - 1); }
        // El tronco: núcleo color crema con un halo lavanda alrededor
        ctx.globalAlpha = destello * parpadeo;
        ctx.shadowColor = colLuz; ctx.shadowBlur = 14 * destello;
        ctx.fillStyle = colAlto;
        for (const p of rayo.tronco) { ctx.clearRect(p.c * celdaX, p.f * celdaY, celdaX, celdaY); ctx.fillText(p.ch, p.c * celdaX, p.f * celdaY - 1); }
        ctx.restore();
      }
    }
    let pedido = 0;
    function bucle() {
      t += 0.018; dibujar();
      pedido = visible ? requestAnimationFrame(bucle) : 0;
    }
    medir(); dibujar();
    foto.addEventListener("load", () => { muestrear(); dibujar(); });
    if (document.fonts) document.fonts.ready.then(() => { medir(); dibujar(); });
    window.addEventListener("resize", () => { medir(); dibujar(); });
    lienzo.parentElement.addEventListener("pointermove", (e) => {
      const r = lienzo.getBoundingClientRect();
      raton.x = e.clientX - r.left; raton.y = e.clientY - r.top; raton.dentro = true;
      if (quieto) dibujar();
    });
    // En el móvil no hay ratón: tocar la banda dispara el rayo durante un segundo
    lienzo.parentElement.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") disparoHasta = t + 1 * 0.018 * 60; });
    lienzo.parentElement.addEventListener("pointerleave", () => { raton.dentro = false; raton.x = raton.y = -999; if (quieto) dibujar(); });
    if (!quieto) {
      new IntersectionObserver(([en]) => {
        visible = en.isIntersecting;
        if (visible && !pedido) pedido = requestAnimationFrame(bucle);
      }).observe(lienzo);
      pedido = requestAnimationFrame(bucle);
    }
  }

  /* ---------- Despertar las APIs de Render ----------
     En el plan gratis de Render las APIs se duermen si nadie las usa y tardan casi un minuto
     en arrancar. Nada más abrir el portfolio se les hace una petición para que vayan
     despertando mientras se lee la página, y el sello de la tarjeta dice cómo están. */
  $$("[data-despertar]").forEach((tarjeta) => {
    const sello = $(".panel-sello", tarjeta);
    if (sello) { sello.textContent = "Despertando…"; sello.classList.add("panel-sello-arrancando"); }
    const listo = () => { if (sello) { sello.textContent = "En línea"; sello.classList.remove("panel-sello-arrancando"); } };
    // no-cors: no se puede leer la respuesta, pero la promesa acaba cuando el servidor contesta
    fetch(tarjeta.dataset.despertar, { mode: "no-cors", cache: "no-store" }).then(listo, () => { if (sello) sello.textContent = "En línea (puede tardar)"; });
  });

  /* ---------- Agenda: la fila del centro se enciende ---------- */
  const vigilaFilas = new IntersectionObserver((entradas) => {
    entradas.forEach((en) => en.target.classList.toggle("activa", en.isIntersecting));
  }, { rootMargin: "-35% 0px -35% 0px" });
  $$(".fila").forEach((f) => (quieto ? f.classList.add("activa") : vigilaFilas.observe(f)));

  /* ---------- Linterna del retrato (funciona también sin GSAP) ---------- */
  const portada = $(".portada");
  const fotoLuz = $(".foto-luz");
  if (portada && fotoLuz && conRaton) {
    portada.addEventListener("pointermove", (e) => {
      const r = fotoLuz.getBoundingClientRect();
      fotoLuz.style.setProperty("--mx", `${((e.clientX - r.left) / r.width) * 100}%`);
      fotoLuz.style.setProperty("--my", `${((e.clientY - r.top) / r.height) * 100}%`);
    });
  }

  raiz.classList.add("listo");
  if (!tieneGsap || quieto) return;

  /* ================= GSAP ================= */
  gsap.registerPlugin(ScrollTrigger);
  // Cuando terminan de cargar las fuentes y las imágenes la página cambia de alto:
  // se recalculan los puntos donde empiezan las animaciones para que no se queden atrasadas
  if (document.fonts) document.fonts.ready.then(() => ScrollTrigger.refresh());
  window.addEventListener("load", () => ScrollTrigger.refresh());

  // Scroll suave con Lenis, sincronizado con ScrollTrigger
  if (window.Lenis) {
    const lenis = new Lenis({ duration: 1.1, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    irA = (el) => lenis.scrollTo(el, { duration: 1.4, offset: -120 });
    $$('a[href^="#"]').forEach((a) => {
      a.addEventListener("click", (e) => {
        const id = a.getAttribute("href");
        const destino = id === "#inicio" ? 0 : $(id);
        if (destino === null) return;
        e.preventDefault();
        lenis.scrollTo(destino, { duration: 1.4 });
        if (destino !== 0) { destino.setAttribute("tabindex", "-1"); destino.focus({ preventScroll: true }); }
      });
    });
  }

  gsap.to(".progreso", { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: 0.3 } });

  /* ---------- Portada ---------- */
  const letras = $$(".letra");
  const letrasIn = $$(".letra-in");
  const entrada = gsap.timeline({ defaults: { ease: "expo.out" } });
  entrada
    .from(".foto-mueve", { opacity: 0, scale: 1.18, duration: 2, ease: "power3.out" }, 0)
    .fromTo(".foto-luz", { "--radio-luz": "0px" }, { "--radio-luz": "220px", duration: 1.6, ease: "power2.out" }, 0.5)
    .from(letrasIn, { yPercent: 110, rotate: 6, duration: 1.3, stagger: 0.06 }, 0.2)
    .from(".portada-fila i", { scaleX: 0, duration: 1.2, stagger: 0.12 }, 0.8)
    .from(".portada-fila p", { yPercent: 60, opacity: 0, duration: 0.9, stagger: 0.08 }, 0.8)
    .from(".portada-pie > *", { y: 20, opacity: 0, duration: 0.8, stagger: 0.1, ease: "power3.out" }, 1)
    .from(".barra > *", { opacity: 0, duration: 0.8, stagger: 0.06, ease: "power2.out" }, 1.1);

  const salida = { trigger: ".portada", start: "top top", end: "bottom top", scrub: 0.6 };
  gsap.set(".portada-foto", { x: 0, xPercent: -50 });
  gsap.to(".portada-foto", { yPercent: 18, scale: 0.9, opacity: 0.35, ease: "none", scrollTrigger: salida });
  letras.forEach((l, i) => {
    gsap.to(l, { x: (i - 2) * 60, yPercent: [-22, 14, -8, 18, -14][i], rotate: (i - 2) * 3, ease: "none", scrollTrigger: salida });
  });
  gsap.to(".portada-fila, .portada-pie", { y: -60, opacity: 0, ease: "none", scrollTrigger: { ...salida, end: "60% top" } });

  if (conRaton) {
    const fotoX = gsap.quickTo(".foto-mueve", "x", { duration: 1.2, ease: "power3.out" });
    const fotoY = gsap.quickTo(".foto-mueve", "y", { duration: 1.2, ease: "power3.out" });
    const nomX = gsap.quickTo(".palabra", "x", { duration: 1, ease: "power3.out" });
    const olas = letrasIn.map((l) => gsap.quickTo(l, "y", { duration: 0.6, ease: "power3.out" }));
    const escalas = letrasIn.map((l) => gsap.quickTo(l, "scaleY", { duration: 0.6, ease: "power3.out" }));
    portada.addEventListener("pointermove", (e) => {
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      fotoX(nx * -30); fotoY(ny * -20); nomX(nx * 18);
      const cajas = letras.map((l) => l.getBoundingClientRect());
      cajas.forEach((r, i) => {
        const d = Math.abs(e.clientX - (r.left + r.width / 2));
        const fuerza = Math.max(0, 1 - d / 320);
        olas[i](-fuerza * 0.06 * r.height);
        escalas[i](1 + fuerza * 0.05);
      });
    });
    portada.addEventListener("pointerleave", () => {
      fotoX(0); fotoY(0); nomX(0);
      olas.forEach((f) => f(0)); escalas.forEach((f) => f(1));
    });
  }

  /* ---------- Botones magnéticos con rebote ---------- */
  if (conRaton) {
    $$(".pildora").forEach((b) => {
      const mx = gsap.quickTo(b, "x", { duration: 0.5, ease: "power3.out" });
      const my = gsap.quickTo(b, "y", { duration: 0.5, ease: "power3.out" });
      b.addEventListener("pointermove", (e) => {
        const r = b.getBoundingClientRect();
        mx((e.clientX - r.left - r.width / 2) * 0.3);
        my((e.clientY - r.top - r.height / 2) * 0.4);
      });
      b.addEventListener("pointerleave", () => { mx(0); my(0); });
    });
  }

  /* ---------- Titulares serif: suben palabra a palabra ---------- */
  $$("h2.serif").forEach((h) => {
    h.setAttribute("aria-label", h.textContent.trim());
    h.innerHTML = h.textContent.trim().split(/\s+/).map((p) => `<span class="pal" aria-hidden="true"><span>${p}</span></span>`).join(" ");
    gsap.from($$(".pal > span", h), {
      yPercent: 110, duration: 1.1, stagger: 0.05, ease: "expo.out",
      scrollTrigger: { trigger: h, start: "top 85%" },
    });
  });
  gsap.utils.toArray(".sobre-texto, .cabeza p, .agenda-lado p").forEach((el) => {
    gsap.from(el, { opacity: 0, y: 24, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 88%" } });
  });

  /* ---------- Fichas de "sobre mí": entran escalonadas y se inclinan con el ratón ---------- */
  const fichas = $$(".carta");
  gsap.from(fichas, {
    y: 80, opacity: 0, rotation: (i) => [-5, 0, 5][i], duration: 1.2, stagger: 0.12, ease: "expo.out",
    scrollTrigger: { trigger: ".abanico", start: "top 82%" },
  });
  gsap.from(".meses li, .carta-datos div, .grupo, .carta-lista li", {
    opacity: 0, x: -14, duration: 0.6, stagger: 0.05, ease: "power2.out",
    scrollTrigger: { trigger: ".abanico", start: "top 75%" },
  });
  gsap.from(".reparto-barra span", {
    scaleX: 0, duration: 1, stagger: 0.12, ease: "expo.out",
    scrollTrigger: { trigger: ".reparto", start: "top 85%" },
  });
  // Los números cuentan desde cero cuando aparecen
  $$(".carta-datos dd[data-cuenta]").forEach((dd) => {
    const n = { v: 0 };
    ScrollTrigger.create({
      trigger: dd, start: "top 90%", once: true,
      onEnter: () => gsap.to(n, {
        v: Number(dd.dataset.cuenta), duration: 1.4, ease: "power2.out",
        onUpdate: () => (dd.textContent = Math.round(n.v)),
        onComplete: () => (dd.textContent = dd.dataset.cuenta),
      }),
    });
  });
  if (conRaton) {
    fichas.forEach((c) => {
      const rx = gsap.quickTo(c, "rotationX", { duration: 0.5, ease: "power3.out" });
      const ry = gsap.quickTo(c, "rotationY", { duration: 0.5, ease: "power3.out" });
      const py = gsap.quickTo(c, "y", { duration: 0.5, ease: "power3.out" });
      c.addEventListener("pointermove", (e) => {
        const r = c.getBoundingClientRect();
        ry(((e.clientX - r.left) / r.width - 0.5) * 10);
        rx(-((e.clientY - r.top) / r.height - 0.5) * 10);
        py(-10);
      });
      c.addEventListener("pointerleave", () => { rx(0); ry(0); py(0); });
    });
  }

  /* ---------- Tarjetas de proyecto ---------- */
  ScrollTrigger.batch(".tarjeta", {
    start: "top 88%", once: true,
    onEnter: (lote) => {
      // fromTo y no from: con from(), si la tarjeta estaba a medias de otra animación (el filtro),
      // GSAP tomaba ese valor a medias como final y la tarjeta se quedaba invisible
      gsap.fromTo(lote, { opacity: 0, y: 70 }, { opacity: 1, y: 0, duration: 1, stagger: 0.08, ease: "expo.out", overwrite: "auto", clearProps: "opacity,transform" });
      lote.forEach((t, k) => {
        const lineas = $$(".ln", t);
        if (lineas.length) gsap.from(lineas, { opacity: 0, x: -10, duration: 0.5, stagger: 0.045, delay: 0.25 + k * 0.08, ease: "power2.out" });
      });
    },
  });
  if (conRaton) {
    $$(".tarjeta").forEach((t) => {
      const panel = $(".panel", t);
      const rx = gsap.quickTo(panel, "rotationX", { duration: 0.5, ease: "power3.out" });
      const ry = gsap.quickTo(panel, "rotationY", { duration: 0.5, ease: "power3.out" });
      const py = gsap.quickTo(panel, "y", { duration: 0.5, ease: "power3.out" });
      t.addEventListener("pointermove", (e) => {
        const r = panel.getBoundingClientRect();
        ry(((e.clientX - r.left) / r.width - 0.5) * 8);
        rx(-((e.clientY - r.top) / r.height - 0.5) * 8);
        py(-6);
      });
      t.addEventListener("pointerleave", () => { rx(0); ry(0); py(0); });

      // El barrido recorre las líneas como un depurador
      const barrido = $(".barrido", t);
      const lineas = $$(".ln", t);
      let paso;
      if (barrido && lineas.length) {
        t.addEventListener("pointerenter", () => {
          const alto = lineas[0].offsetHeight;
          if (paso) paso.kill();
          paso = gsap.timeline({ repeat: -1 });
          lineas.forEach((l, i) => paso.to(barrido, { y: i * alto, duration: 0.18, ease: "power2.out" }).to({}, { duration: 0.35 }));
        });
        t.addEventListener("pointerleave", () => { if (paso) paso.kill(); gsap.to(barrido, { y: 0, duration: 0.2 }); });
      }
    });
  }

  /* ---------- Muro de herramientas ---------- */
  gsap.from(".muro > *", {
    opacity: 0, y: 12, duration: 0.6, stagger: 0.03, ease: "power2.out",
    scrollTrigger: { trigger: ".muro", start: "top 80%" },
  });

  /* ---------- Contacto ---------- */
  gsap.from(".contacto-dentro", {
    scale: 0.9, opacity: 0.3, ease: "none",
    scrollTrigger: { trigger: ".contacto", start: "top bottom", end: "top 30%", scrub: true },
  });
  const letrasContacto = $$(".contacto-titulo span");
  gsap.from(letrasContacto, {
    yPercent: 100, opacity: 0, duration: 1, stagger: 0.04, ease: "expo.out",
    scrollTrigger: { trigger: ".contacto-titulo", start: "top 85%" },
  });
  if (conRaton) {
    const tituloC = $(".contacto-titulo");
    const sube = letrasContacto.map((l) => gsap.quickTo(l, "y", { duration: 0.5, ease: "power3.out" }));
    tituloC.addEventListener("pointermove", (e) => {
      letrasContacto.map((l) => l.getBoundingClientRect()).forEach((r, i) => {
        const d = Math.abs(e.clientX - (r.left + r.width / 2));
        sube[i](-Math.max(0, 1 - d / 200) * 0.12 * r.height);
      });
    });
    tituloC.addEventListener("pointerleave", () => sube.forEach((f) => f(0)));
  }

  /* ---------- Nombre gigante del pie ---------- */
  gsap.from(".pie-gigante span", {
    yPercent: 100, duration: 1.2, stagger: 0.06, ease: "expo.out",
    scrollTrigger: { trigger: ".pie-gigante", start: "top 95%" },
  });
})();
