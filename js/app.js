/* =====================================================
   PROTOTIPO - Galería familiar (solo frontend)
   - El formulario "Agregar memoria" ya funciona: guarda fotos y notas
     en este dispositivo (ver js/storage.js; a futuro, GitHub).
   - Las memorias se agrupan en Año 1, Año 2, Año 3… y Mes 1 a Mes 12.
   - Módulos aparte: js/storage.js, js/fotos.js, js/seguridad.js,
     js/cielo.js, js/regalo.js

   IDEAS FUTURAS (anotadas, NO programadas)
   - Botón del candado "Secreto disponible el xx/xx/xx": hoy es
     solo decorativo. A futuro revelaría niño o niña (cambio de
     tema) cuando los papás lo decidan, desde un panel manual.
   - Modo cumpleaños con globos, solo el día del cumpleaños.
   - (Hecho) La enredadera crece suavemente al agregar una foto nueva.
   ===================================================== */

/* ---------- Ilustraciones de ejemplo (pueden ser cualquier imagen) ---------- */
const ILUSTRACIONES = {
  luna: `
    <svg viewBox="0 0 200 150" role="img" aria-label="Luna">
      <rect width="200" height="150" fill="#f1d9d6"/>
      <path d="M118 40a40 40 0 1 0 22 70 34 34 0 0 1-22-70z" fill="#c99a85"/>
      <g fill="#fff" opacity=".85"><circle cx="150" cy="45" r="3"/><circle cx="40" cy="38" r="2.5"/><circle cx="165" cy="95" r="2"/></g>
    </svg>`,
  sonajero: `
    <svg viewBox="0 0 200 150" role="img" aria-label="Sonajero">
      <rect width="200" height="150" fill="#e6e0cf"/>
      <circle cx="105" cy="58" r="30" fill="#d8b49b"/>
      <path d="M85 54h40M88 66h34" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/>
      <path d="M95 86 70 122" stroke="#b89480" stroke-width="7" stroke-linecap="round"/>
      <circle cx="66" cy="128" r="8" fill="none" stroke="#b89480" stroke-width="5"/>
    </svg>`,
  medias: `
    <svg viewBox="0 0 200 150" role="img" aria-label="Medias de bebé">
      <rect width="200" height="150" fill="#dfe6d8"/>
      <path d="M62 30h26v52l16 18a14 14 0 0 1-20 20L62 90z" fill="#f4ebe0" stroke="#a79482" stroke-width="3" stroke-linejoin="round"/>
      <path d="M112 30h26v52l16 18a14 14 0 0 1-20 20l-22-30z" fill="#f4ebe0" stroke="#a79482" stroke-width="3" stroke-linejoin="round"/>
      <path d="M62 40h26M112 40h26" stroke="#a79482" stroke-width="5"/>
    </svg>`,
  estrella: `
    <svg viewBox="0 0 200 150" role="img" aria-label="Estrella">
      <rect width="200" height="150" fill="#f6e7d2"/>
      <path d="M100 28l13 28 31 4-23 21 6 31-27-16-27 16 6-31-23-21 31-4z" fill="#e0b894"/>
    </svg>`,
  hojas: `
    <svg viewBox="0 0 200 150" role="img" aria-label="Hojas">
      <rect width="200" height="150" fill="#e3ebdc"/>
      <g fill="none" stroke="#7f957a" stroke-width="3" stroke-linecap="round">
        <path d="M60 125C75 90 100 60 145 30"/>
        <path d="M86 92c-14 0-23-8-26-20 14-3 23 3 26 20z" fill="#b9cbb2"/>
        <path d="M108 68c-4-14 2-24 14-30 5 15 0 24-14 30z" fill="#b9cbb2"/>
        <path d="M126 50c12 0 20 6 24 17-12 3-21-3-24-17z" fill="#b9cbb2"/>
      </g>
    </svg>`,
  corazon: `
    <svg viewBox="0 0 200 150" role="img" aria-label="Corazón">
      <rect width="200" height="150" fill="#f3dcd3"/>
      <path d="M100 118S58 92 58 62a24 24 0 0 1 42-15 24 24 0 0 1 42 15c0 30-42 56-42 56z" fill="#d89f8f"/>
    </svg>`
};

/* Animalitos y juguetes sin género que se turnan en los costados (ver index.html) */
const ADORNOS = ["osito", "patito", "conejito", "sonajero", "ovejita", "caballito", "elefante", "bloques"];

/* ---------- Ajustes ---------- */
// El embarazo es el "Año 0". Mientras FECHA_NACIMIENTO sea null, la primera foto queda en
// "Año 0 · Mes 3" y los meses siguientes se cuentan desde ella (Mes 4, 5… hasta el 9).
// Cuando el bebé nazca, pon aquí su fecha: "AAAA-MM-DD". Con ella, "Año 1 · Mes 1" empieza
// ese día y las fotos anteriores se acomodan hacia atrás dentro del Año 0.
const FECHA_NACIMIENTO = null;           // ejemplo: "2027-03-15"
const MESES_EMBARAZO = 9;
const MES_INICIAL = 3;                   // mes del embarazo en que cae la primera foto

const MAX_NOTA = 280;                    // caracteres máximos de una nota


/* ---------- Fuente de datos (único lugar a cambiar a futuro) ---------- */
/*
  IDEA FUTURA (no programada): si el repositorio se acerca a unos 700-800 MB,
  esta función podría leer de VARIOS repositorios de GitHub y juntar todo en
  una sola línea de tiempo, para que quien mira no note el cambio:
    - Una lista de "volúmenes": [{ repo: "usuario/galeria-1" }, { repo: "usuario/galeria-2" }]
    - Se pide el recuerdos.json de cada uno (las páginas de GitHub Pages se
      pueden leer entre repositorios) y se ordena todo por fecha.
    - El token de subida debe tener permiso sobre todos los repositorios.
    - Se mantiene la misma buena calidad de foto en todos; no se baja por espacio.
  Mientras tanto: solo fotos reducidas a ~300-500 KB (sin videos ni GIF).
*/
/* ---------- Fotos cifradas: se bajan y abren solo cuando están por verse ---------- */
const FOTO_VACIA = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
const observadorFotos = "IntersectionObserver" in window
  ? new IntersectionObserver((entradas) => {
      entradas.forEach((e) => {
        if (!e.isIntersecting) return;
        observadorFotos.unobserve(e.target);
        if (e.target._carga) e.target._carga();
      });
    }, { rootMargin: "600px 0px" })
  : null;

function observarFoto(img, m) {
  img._carga = () => {
    m.cargar().then(
      (url) => { img.src = url; },
      () => { img.alt = "No se pudo cargar esta foto"; img.classList.add("sin-foto"); }
    );
  };
  if (observadorFotos) observadorFotos.observe(img); else img._carga();
}

function mostrarAviso(texto) {
  const aviso = document.getElementById("aviso");
  aviso.textContent = texto;
  aviso.hidden = false;
}

async function obtenerMemorias() {
  const reales = await Almacen.listar();
  const aviso = document.getElementById("aviso");
  aviso.hidden = !Almacen.errorLectura;
  if (Almacen.errorLectura) aviso.textContent = "No se pudo cargar la galería. Revisa tu internet y vuelve a abrir la página.";
  return reales;
}

/* ---------- Fechas ---------- */
function hoyISO() {
  const d = new Date();
  const dos = (n) => String(n).padStart(2, "0");
  return d.getFullYear() + "-" + dos(d.getMonth() + 1) + "-" + dos(d.getDate());
}

function formatearFecha(iso) {
  const [anio, mes, dia] = iso.split("-").map(Number);
  return new Date(anio, mes - 1, dia).toLocaleDateString("es-EC", { day: "numeric", month: "long", year: "numeric" });
}

// Meses completos entre dos fechas "AAAA-MM-DD"
function mesesEntre(inicio, fecha) {
  const [a1, m1, d1] = inicio.split("-").map(Number);
  const [a2, m2, d2] = fecha.split("-").map(Number);
  let meses = (a2 - a1) * 12 + (m2 - m1);
  if (d2 < d1) meses -= 1;
  return meses;
}

// En qué año y mes cae una fecha. El embarazo es el "Año 0" (meses 1 a 9).
// Sin FECHA_NACIMIENTO, la primera foto cuenta como "Año 0 · Mes 3" y de ahí en adelante
// se cuenta mes a mes; al llegar al mes 10 empieza el Año 1.
function posicion(referencia, fecha) {
  let m;                                              // meses de vida (negativo = antes de nacer)
  if (FECHA_NACIMIENTO) {
    m = mesesEntre(FECHA_NACIMIENTO, fecha);
    if (m < 0) {
      const mes = Math.max(1, MESES_EMBARAZO - mesesEntre(fecha, FECHA_NACIMIENTO));
      return { grupo: "a0", titulo: "Año 0", etiqueta: "Mes " + mes };
    }
  } else {
    const g = MES_INICIAL + mesesEntre(referencia, fecha);   // mes contando desde la concepción
    if (g <= MESES_EMBARAZO) return { grupo: "a0", titulo: "Año 0", etiqueta: "Mes " + Math.max(1, g) };
    m = g - (MESES_EMBARAZO + 1);
  }
  const anio = Math.floor(m / 12) + 1;
  return { grupo: "a" + anio, titulo: "Año " + anio, etiqueta: "Mes " + ((m % 12) + 1) };
}

/* ---------- Dibujar la línea de tiempo ---------- */
function crearAnio(titulo) {
  const li = document.createElement("li");
  li.className = "anio";
  const marca = document.createElement("span");
  marca.textContent = titulo;
  li.appendChild(marca);
  return li;
}

/* ---------- Animalitos: cada memoria guarda el suyo ---------- */
function hashTexto(t) {
  let h = 0;
  for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0;
  return h;
}

// Animalito, inclinación y tamaño de una memoria. Si la memoria no lo trae guardado
// (fotos anteriores), sale siempre el mismo a partir de su id, así nunca cambia de lugar.
function adornoDe(m) {
  const h = hashTexto(String(m.id));
  const nombre = ADORNOS.includes(m.adorno) ? m.adorno : ADORNOS[h % ADORNOS.length];
  let giro = Number(m.giro);
  if (!isFinite(giro)) giro = (h % 2 ? 1 : -1) * (3 + ((h >> 3) % 9));
  let escala = Number(m.escala);
  if (!isFinite(escala)) escala = 0.85 + ((h >> 5) % 31) / 100;
  return {
    nombre,
    giro: Math.max(-12, Math.min(12, giro)),
    escala: Math.max(0.8, Math.min(1.2, escala))
  };
}

// Para una memoria NUEVA: uno que no se haya usado en las últimas 5, con inclinación y tamaño al azar
let figuraElegida = null;   // null = al azar
function elegirAdorno() {
  const usados = memoriasActuales
    .filter((m) => !m.ejemplo)
    .slice()
    .sort((a, b) => (a.creado || 0) - (b.creado || 0))
    .map((m) => adornoDe(m).nombre);
  const recientes = usados.slice(-5);
  const libres = ADORNOS.filter((n) => !recientes.includes(n));
  const nombre = libres[Math.floor(Math.random() * libres.length)];
  const giro = (Math.random() < 0.5 ? -1 : 1) * (3 + Math.round(Math.random() * 8));
  const escala = Math.round((0.85 + Math.random() * 0.3) * 100) / 100;
  return { adorno: figuraElegida || nombre, giro, escala };
}

let memoriasActuales = [];

function crearMemoria(m, i, etiqueta) {
  const a = adornoDe(m);
  const li = document.createElement("li");
  li.className = "memory";
  li.style.setProperty("--i", i);
  li.dataset.id = m.id;
  li.dataset.adorno = a.nombre;
  if (m.pendiente) li.classList.add("subiendo");
  li.innerHTML = `
    <svg class="adorno" viewBox="0 0 100 100" aria-hidden="true" style="--giro:${a.giro}deg;--escala:${a.escala}"><use href="#a-${a.nombre}"/></svg>
    <h4></h4>
    <time></time>
    <div class="bloque">
      <svg class="ramo" viewBox="0 0 260 72" aria-hidden="true"><use href="#ramo"/></svg>
      <article class="card"><div class="thumb"></div><p></p></article>
    </div>`;

  li.querySelector("h4").textContent = etiqueta;
  const hora = li.querySelector("time");
  hora.textContent = formatearFecha(m.fecha);
  hora.dateTime = m.fecha;

  const miniatura = li.querySelector(".thumb");
  if (m.url || m.cargar) {                       // foto real
    const img = new Image();
    if (m.url) img.src = m.url;
    else { img.src = FOTO_VACIA; observarFoto(img, m); }
    img.alt = m.nota ? "Foto: " + m.nota : "Foto de la memoria";
    img.decoding = "async";
    img.loading = "lazy";                            // solo se carga lo que se está viendo
    // GitHub tarda un poco en publicar una foto nueva: si aún no carga, se reintenta unas veces
    let intentos = 0;
    img.addEventListener("error", () => {
      if (!m.url || m.url.startsWith("blob:") || intentos >= 6) return;
      intentos++;
      setTimeout(() => { img.src = m.url + (m.url.includes("?") ? "&" : "?") + "r=" + intentos; }, 4000);
    });
    img.className = "ampliable";
    img.tabIndex = 0;
    img.setAttribute("role", "button");
    img.setAttribute("aria-label", "Ampliar foto");
    img.addEventListener("click", () => abrirVisor(img, m));
    img.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); abrirVisor(img, m); }
    });
    miniatura.appendChild(img);
  } else {                                       // ilustración de ejemplo
    miniatura.innerHTML = ILUSTRACIONES[m.ilustracion] || "";
  }

  const nota = li.querySelector("p");
  if (m.nota) nota.textContent = m.nota;         // textContent: nunca se interpreta como HTML
  else nota.remove();

  if (!m.ejemplo && !m.pendiente && rol !== "invitado" && Almacen.puedeEliminar) {
    const borrar = document.createElement("button");
    borrar.type = "button";
    borrar.className = "borrar";
    borrar.setAttribute("aria-label", "Eliminar esta memoria");
    borrar.innerHTML = '<svg class="ico"><use href="#i-trash"/></svg>';
    borrar.addEventListener("click", async () => {
      if (!confirm("¿Eliminar esta memoria? No se puede deshacer.")) return;
      li.classList.add("quitando");                  // se atenúa mientras GitHub termina
      borrar.disabled = true;
      try {
        await Almacen.eliminar(m.id);
      } catch (err) {
        li.classList.remove("quitando");
        borrar.disabled = false;
        mostrarAviso("No se pudo eliminar: " + ((err && err.message) || "inténtalo otra vez."));
        return;
      }
      await colapsar(li);                            // se pliega suavemente
      await dibujarLinea();
    });
    li.querySelector(".card").appendChild(borrar);
  }
  return li;
}

// Pliega una memoria con suavidad antes de volver a dibujar la línea
function colapsar(li) {
  return new Promise((ok) => {
    li.style.height = li.offsetHeight + "px";
    li.style.overflow = "hidden";
    void li.offsetHeight;
    li.classList.add("fuera");
    setTimeout(ok, 380);
  });
}

/* ---------- Visor: ampliar la foto ---------- */
const visor = document.getElementById("visor");
const visorImg = document.getElementById("visorImg");
const visorPie = document.getElementById("visorPie");

function abrirVisor(img, m) {
  visorImg.src = img.currentSrc || img.src;
  visorImg.alt = m.nota ? "Foto: " + m.nota : "Foto de la memoria";
  visorPie.textContent = "";
  const hora = document.createElement("time");
  hora.textContent = formatearFecha(m.fecha);
  visorPie.appendChild(hora);
  if (m.nota) visorPie.appendChild(document.createTextNode(m.nota));   // texto, nunca HTML
  visor.showModal();
}
document.getElementById("cerrarVisor").addEventListener("click", () => visor.close());
visor.addEventListener("click", (e) => { if (e.target !== visorImg) visor.close(); });   // tocar fuera cierra
visor.addEventListener("close", () => visorImg.removeAttribute("src"));

/* ---------- Saltar a un año y volver arriba ---------- */
const salto = document.getElementById("salto");
const botonArriba = document.getElementById("arriba");
const reducido = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

function actualizarSalto(anios) {
  salto.textContent = "";
  salto.hidden = anios.length < 2;                    // con un solo año no hace falta
  anios.forEach((a) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = a.titulo;
    b.dataset.destino = a.id;
    b.addEventListener("click", () => {
      const destino = document.getElementById(a.id);
      if (destino) destino.scrollIntoView({ behavior: reducido() ? "auto" : "smooth", block: "start" });
    });
    salto.appendChild(b);
  });
  marcarActivo();
}

function marcarActivo() {
  let activo = null;
  document.querySelectorAll(".anio").forEach((a) => {
    if (a.getBoundingClientRect().top <= 120) activo = a.id;
  });
  salto.querySelectorAll("button").forEach((b) => {
    const es = b.dataset.destino === activo;
    b.classList.toggle("activo", es);
    if (es) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current");
  });
}

let esperandoScroll = false;
window.addEventListener("scroll", () => {
  if (esperandoScroll) return;
  esperandoScroll = true;
  requestAnimationFrame(() => {
    esperandoScroll = false;
    botonArriba.classList.toggle("ver", window.scrollY > 700);
    if (!salto.hidden) marcarActivo();
  });
}, { passive: true });

botonArriba.addEventListener("click", () => {
  window.scrollTo({ top: 0, behavior: reducido() ? "auto" : "smooth" });
});

let primeraVez = true;

async function dibujarLinea(idNuevo) {
  const lista = document.getElementById("timeline");
  const memorias = await obtenerMemorias();
  memorias.sort((x, y) => x.fecha.localeCompare(y.fecha) || (x.creado || 0) - (y.creado || 0));
  memoriasActuales = memorias;

  const referencia = FECHA_NACIMIENTO || (memorias[0] && memorias[0].fecha);

  const alturaAntes = lista.offsetHeight;             // para que la enredadera crezca solo el tramo nuevo
  const habiaFotos = lista.children.length > 0;

  lista.textContent = "";
  lista.classList.toggle("estatica", !primeraVez);   // después de la primera vez, sin la animación de entrada
  primeraVez = false;

  let grupo = null;
  const anios = [];                                   // para el menú de saltar
  let n = 0;                                          // el zigzag cuenta solo memorias, no los años
  memorias.forEach((m) => {
    const pos = posicion(referencia, m.fecha);
    if (pos.grupo !== grupo) {
      const marca = crearAnio(pos.titulo);
      marca.id = "anio-" + pos.grupo;
      lista.appendChild(marca);
      anios.push({ id: marca.id, titulo: pos.titulo });
      grupo = pos.grupo;
    }
    const li = crearMemoria(m, n, pos.etiqueta);
    if (n % 2 === 1) li.classList.add("der");
    if (m.id === idNuevo) li.classList.add("nuevo");
    lista.appendChild(li);
    n++;
  });

  actualizarSalto(anios);

  // Sin fotos: mensaje de bienvenida y flecha hacia el botón "+"
  const vacia = memorias.length === 0 && !Almacen.errorLectura;
  const esInvitado = rol === "invitado";
  document.getElementById("vacio").hidden = !vacia;
  document.getElementById("pista").hidden = !vacia || esInvitado;   // el invitado no agrega fotos
  document.getElementById("pistaBoton").hidden = !vacia || esInvitado;
  document.querySelector("#vacio h2").textContent = esInvitado ? "Pronto habrá recuerdos" : "Que empiece la magia";
  document.querySelector("#vacio p").textContent = esInvitado ? "aquí aparecerán las primeras fotos" : "agregando la primera foto";
  lista.classList.toggle("vacia", vacia);

  // Enredadera: al agregar una foto nueva, crece suavemente hacia abajo hasta ella
  lista.classList.remove("crece");
  const sinMovimiento = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (idNuevo && habiaFotos && !sinMovimiento) {
    lista.style.setProperty("--h0", alturaAntes + "px");
    void lista.offsetWidth;                            // reinicia la animación
    lista.classList.add("crece");
  }

  if (idNuevo) {
    const nuevo = lista.querySelector(".nuevo");
    if (nuevo) nuevo.scrollIntoView({ behavior: "smooth", block: "center" });
  }
}

/* ---------- Memoria del dispositivo (localStorage) ---------- */
function leer(clave) {
  try { return localStorage.getItem(clave); } catch (e) { return null; }
}
function guardar(clave, valor) {
  try { localStorage.setItem(clave, valor); } catch (e) { /* sin memoria: no pasa nada */ }
}

// Para volver a ver la pantalla de entrada y el regalo (pruebas): agrega ?reiniciar a la dirección
if (new URLSearchParams(location.search).has("reiniciar")) {
  ["acceso", "tema", "regalo", "rol", "globos"].forEach((k) => {
    try { localStorage.removeItem(k); } catch (e) { /* nada */ }
  });
  history.replaceState(null, "", location.pathname);
  if (window.Seguridad) Seguridad.olvidarDelDispositivo();
}

/* ---------- Entrada ---------- */
const html = document.documentElement;
const body = document.body;
const gate = document.getElementById("gate");
const gallery = document.getElementById("gallery");

/* ---------- Quién entra: invitado (solo mira) o padres (agregan y borran) ---------- */
// En modo GitHub (SEGURO) las contraseñas son reales: abren la llave que descifra las fotos.
// En modo local (pruebas en el propio dispositivo) cualquier texto entra.
// (En el código, "dueno" es el acceso de los padres.)
const SEGURO = Almacen.modo === "github";
let rol = leer("rol") === "invitado" ? "invitado" : "dueno";   // en dispositivos que ya entraron antes: padres
let rolElegido = "invitado";
let llavesRemotas = null;          // contenido de data/llaves.json (null = la galería aún no se creó)
let llavesListas = false;          // ya se consultó si existe

const campoGate = document.getElementById("gatePass");
const errorGate = document.getElementById("gateError");
const botonOlvide = document.getElementById("olvide");
const botonGate = document.querySelector("#gateForm button[type=submit]");

function aplicarRol() {
  body.classList.toggle("invitado", rol === "invitado");
  document.getElementById("openAjustes").hidden = !(SEGURO && rol !== "invitado");
}

function sinCrear() { return SEGURO && llavesListas && !llavesRemotas; }

function elegirRol(nuevo) {
  rolElegido = nuevo;
  document.getElementById("rolInvitado").setAttribute("aria-pressed", String(nuevo === "invitado"));
  document.getElementById("rolDueno").setAttribute("aria-pressed", String(nuevo === "dueno"));
  const crear = nuevo === "dueno" && sinCrear();
  document.getElementById("gateTexto").textContent = crear
    ? "Toca Entrar para abrir tu regalo"
    : nuevo === "invitado"
      ? "Ingresa la contraseña que te dieron los padres"
      : "Ingresa tu contraseña de los padres";
  document.querySelector("#gateForm .field-pass").hidden = crear;
  botonOlvide.hidden = !(SEGURO && nuevo === "dueno" && llavesRemotas);
  errorGate.textContent = "";
}
document.getElementById("rolInvitado").addEventListener("click", () => elegirRol("invitado"));
document.getElementById("rolDueno").addEventListener("click", () => elegirRol("dueno"));

function mostrarGaleria() {
  html.dataset.theme = leer("tema") || "cream";   // la galería abre en crema
  aplicarRol();
  body.classList.remove("is-locked");
  body.classList.add("revealed");
  gallery.setAttribute("aria-hidden", "false");
}

document.getElementById("togglePass").addEventListener("click", () => {
  campoGate.type = campoGate.type === "password" ? "text" : "password";
});

async function consultarLlaves() {
  try {
    llavesRemotas = await Almacen.leerLlaves();
    llavesListas = true;
    return true;
  } catch (e) {
    return false;
  }
}

// Entra a la galería con la llave ya abierta
async function entrarConLlave(llave, nuevoRol) {
  Almacen.usarLlave(llave);
  rol = nuevoRol;
  guardar("rol", rol);
  await Seguridad.guardarEnDispositivo(llave, rol);
  await Almacen.iniciar();
  await dibujarLinea();
  gate.classList.add("leaving");
  setTimeout(mostrarGaleria, 500);
  setTimeout(() => gate.remove(), 1100);
}

// Crea la galería: llave maestra, puertas, lista cifrada vacía. Devuelve la clave de recuperación.
async function configurarTodo({ clave, claveVisitantes, token }) {
  if (token) Almacen.guardarToken(token);
  if (Almacen.necesitaToken()) throw new Error("Pega el código de subida para crear la galería.");
  const r = await Seguridad.crearLlaves({ padres: clave, visitantes: claveVisitantes || null });
  Almacen.usarLlave(r.maestra);
  await Almacen.sembrar();
  await Almacen.guardarLlaves(r.llaves);
  llavesRemotas = r.llaves;
  llavesListas = true;
  await Seguridad.guardarEnDispositivo(r.maestra, "dueno");
  rol = "dueno";
  guardar("rol", "dueno");
  return r.recuperacion;
}

document.getElementById("gateForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  errorGate.textContent = "";

  /* ---- Modo local: sin contraseñas reales (pruebas) ---- */
  if (!SEGURO) {
    rol = rolElegido;
    guardar("rol", rol);
    dibujarLinea();
    gate.classList.add("leaving");
    // Padres: la primera vez ven el regalo (crear contraseña y clave de recuperación)
    if (rol === "dueno" && window.Regalo && window.Regalo.debeMostrarse()) {
      setTimeout(() => {
        gate.remove();
        window.Regalo.iniciar(() => { guardar("acceso", "1"); mostrarGaleria(); });
      }, 500);
      return;
    }
    guardar("acceso", "1");
    setTimeout(mostrarGaleria, 500);
    setTimeout(() => gate.remove(), 1100);
    return;
  }

  /* ---- Modo seguro ---- */
  if (!llavesListas && !(await consultarLlaves())) {
    errorGate.textContent = "No hay conexión con la galería. Revisa tu internet e inténtalo otra vez.";
    return;
  }

  if (!llavesRemotas) {                                  // todavía no se ha creado
    if (rolElegido === "invitado") {
      errorGate.textContent = "La galería todavía no está lista. Los padres deben crearla primero.";
      return;
    }
    gate.classList.add("leaving");
    setTimeout(() => {
      gate.remove();
      window.Regalo.iniciar(async () => { await dibujarLinea(); mostrarGaleria(); }, configurarTodo);
    }, 500);
    return;
  }

  if (rolElegido === "invitado" && !llavesRemotas.visitantes) {
    errorGate.textContent = "Los padres todavía no han creado la contraseña de visitantes. Pídeles que lo hagan.";
    return;
  }

  botonGate.disabled = true;
  botonGate.textContent = "Entrando…";
  try {
    const llave = rolElegido === "dueno"
      ? await Seguridad.abrirPadres(llavesRemotas, campoGate.value)
      : await Seguridad.abrirVisitantes(llavesRemotas, campoGate.value);
    await entrarConLlave(llave, rolElegido);
  } catch (err) {
    errorGate.textContent = err.codigo === "clave"
      ? "Contraseña incorrecta."
      : "No se pudo entrar. Inténtalo otra vez.";
    botonGate.disabled = false;
    botonGate.textContent = "Entrar";
    return;
  }
  botonGate.disabled = false;
  botonGate.textContent = "Entrar";
  campoGate.value = "";
});

/* ---------- Ventanas de contraseña (modo seguro) ---------- */
function ponerReglas(lista, p1, p2, boton, distintaDe) {
  const revisar = () => {
    const reglas = Seguridad.reglasContrasena(p1.value, p2.value, distintaDe);
    lista.innerHTML = reglas.map((r) => `<li class="${r.cumple ? "ok" : ""}">${r.texto}</li>`).join("");
    if (boton) boton.disabled = !reglas.every((r) => r.cumple);
    return reglas.every((r) => r.cumple);
  };
  p1.addEventListener("input", revisar);
  p2.addEventListener("input", revisar);
  revisar();
  return revisar;
}

function cerrarAlTocarFuera(d) { d.addEventListener("click", (e) => { if (e.target === d) d.close(); }); }

/* -- Olvidé mi contraseña: clave de recuperación o llave de emergencia -- */
const recDialog = document.getElementById("recDialog");
const recForm = document.getElementById("recForm");
const recClave = document.getElementById("recClave");
const recPass = document.getElementById("recPass");
const recPass2 = document.getElementById("recPass2");
const recBoton = document.getElementById("recBoton");
const recError = document.getElementById("recError");
const recToken = document.getElementById("recToken");
const recTokenCampo = document.getElementById("recTokenCampo");
let recLlave = null;
const revisarRec = ponerReglas(document.getElementById("recReglas"), recPass, recPass2, null);

function pasoRec(p) {
  recDialog.querySelectorAll("[data-rec]").forEach((el) => { el.hidden = el.dataset.rec !== p; });
  recBoton.textContent = p === "a" ? "Continuar" : "Guardar y entrar";
  recError.textContent = "";
}

botonOlvide.addEventListener("click", () => {
  recLlave = null;
  recClave.value = recPass.value = recPass2.value = recTokenCampo.value = "";
  recToken.hidden = !Almacen.necesitaToken();
  revisarRec();
  pasoRec("a");
  recDialog.showModal();
});
document.getElementById("recCancelar").addEventListener("click", () => recDialog.close());
cerrarAlTocarFuera(recDialog);

recForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  recError.textContent = "";
  recBoton.disabled = true;
  const textoBoton = recBoton.textContent;
  recBoton.textContent = "Un momento…";
  try {
    if (!recLlave) {                                     // paso A: abrir con la clave
      recLlave = await Seguridad.abrirRecuperacion(llavesRemotas, recClave.value);
      pasoRec("b");
      recPass.focus();
      return;
    }
    // paso B: contraseña nueva
    if (!revisarRec()) { recError.textContent = "La contraseña nueva no cumple los requisitos."; return; }
    if (Almacen.necesitaToken()) {
      if (!recTokenCampo.value.trim()) { recError.textContent = "Pega el código de subida para guardar el cambio."; return; }
      Almacen.guardarToken(recTokenCampo.value);
    }
    const nuevas = await Seguridad.cambiarPadres(llavesRemotas, recLlave, recPass.value);
    await Almacen.guardarLlaves(nuevas);
    llavesRemotas = nuevas;
    recDialog.close();
    await entrarConLlave(recLlave, "dueno");
  } catch (err) {
    recError.textContent = err.codigo === "clave" || err.codigo === "formato" || err.codigo === "sin-puerta"
      ? (err.codigo === "sin-puerta" ? "Esta galería no tiene esa puerta." : err.message)
      : (err.message || "No se pudo completar. Inténtalo otra vez.");
    if (err.codigo === "token") { recToken.hidden = false; recTokenCampo.value = ""; }
  } finally {
    recBoton.disabled = false;
    if (recBoton.textContent === "Un momento…") recBoton.textContent = recLlave ? "Guardar y entrar" : textoBoton;
  }
});

/* -- Ajustes (solo padres): contraseña de visitantes y cerrar sesión -- */
const ajDialog = document.getElementById("ajustesDialog");
const ajForm = document.getElementById("ajustesForm");
const ajPass = document.getElementById("ajPass");
const ajPass2 = document.getElementById("ajPass2");
const ajError = document.getElementById("ajError");
const ajEstado = document.getElementById("ajVisEstado");
const ajToken = document.getElementById("ajToken");
const ajTokenCampo = document.getElementById("ajTokenCampo");
const ajQuitar = document.getElementById("ajQuitar");
const ajGuardar = document.getElementById("ajGuardar");
const revisarAj = ponerReglas(document.getElementById("ajReglas"), ajPass, ajPass2, null);

function estadoAjustes() {
  const hay = !!(llavesRemotas && llavesRemotas.visitantes);
  ajEstado.textContent = hay
    ? "Hay una contraseña para visitantes. Puedes cambiarla o quitarla."
    : "Todavía no hay contraseña para visitantes: nadie más puede entrar.";
  ajQuitar.hidden = !hay;
  ajGuardar.textContent = hay ? "Cambiar contraseña" : "Crear contraseña";
}

document.getElementById("openAjustes").addEventListener("click", async () => {
  ajPass.value = ajPass2.value = ajTokenCampo.value = "";
  ajError.textContent = "";
  try { const l = await Almacen.leerLlaves(); if (l) llavesRemotas = l; } catch (e) { /* se usa lo que ya hay */ }
  ajToken.hidden = !Almacen.necesitaToken();
  revisarAj();
  estadoAjustes();
  ajDialog.showModal();
});
document.getElementById("ajCerrar").addEventListener("click", () => ajDialog.close());
cerrarAlTocarFuera(ajDialog);

async function guardarVisitantes(nueva) {
  if (Almacen.necesitaToken()) {
    if (!ajTokenCampo.value.trim()) throw new Error("Pega el código de subida para guardar el cambio.");
    Almacen.guardarToken(ajTokenCampo.value);
  }
  const nuevas = await Seguridad.ponerVisitantes(llavesRemotas, Almacen.llaveMaestra(), nueva);
  await Almacen.guardarLlaves(nuevas);
  llavesRemotas = nuevas;
}

ajForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  ajError.textContent = "";
  if (!revisarAj()) { ajError.textContent = "La contraseña no cumple los requisitos."; return; }
  ajGuardar.disabled = true;
  const texto = ajGuardar.textContent;
  ajGuardar.textContent = "Guardando…";
  try {
    // no puede ser igual a la de los padres
    let igual = false;
    try { await Seguridad.abrirPadres(llavesRemotas, ajPass.value); igual = true; } catch (x) { /* distinta: bien */ }
    if (igual) throw new Error("Debe ser distinta a la contraseña de los padres.");
    await guardarVisitantes(ajPass.value);
    ajDialog.close();
    mostrarAviso("Contraseña de visitantes guardada.");
    setTimeout(() => { const a = document.getElementById("aviso"); if (a.textContent.startsWith("Contraseña de visitantes")) a.hidden = true; }, 4000);
  } catch (err) {
    ajError.textContent = err.message || "No se pudo guardar.";
    if (err.codigo === "token") ajToken.hidden = false;
  } finally {
    ajGuardar.disabled = false;
    ajGuardar.textContent = texto;
    estadoAjustes();
  }
});

ajQuitar.addEventListener("click", async () => {
  if (!confirm("¿Quitar la contraseña de visitantes? Nadie más podrá entrar hasta que crees otra.")) return;
  ajError.textContent = "";
  try {
    await guardarVisitantes(null);
    estadoAjustes();
  } catch (err) {
    ajError.textContent = err.message || "No se pudo quitar.";
  }
});

document.getElementById("ajSalir").addEventListener("click", async () => {
  await Seguridad.olvidarDelDispositivo();
  ["acceso", "rol"].forEach((k) => { try { localStorage.removeItem(k); } catch (e) { /* nada */ } });
  location.reload();
});

/* -- Cambiar la contraseña de los padres (desde Ajustes) -- */
const apDialog = document.getElementById("ajPadresDialog");
const apForm = document.getElementById("ajPadresForm");
const apActual = document.getElementById("apActual");
const apNueva = document.getElementById("apNueva");
const apNueva2 = document.getElementById("apNueva2");
const apError = document.getElementById("apError");
const apToken = document.getElementById("apToken");
const apTokenCampo = document.getElementById("apTokenCampo");
const apGuardar = document.getElementById("apGuardar");
const revisarAp = ponerReglas(document.getElementById("apReglas"), apNueva, apNueva2, null);

document.getElementById("ajPadresBtn").addEventListener("click", () => {
  apActual.value = apNueva.value = apNueva2.value = apTokenCampo.value = "";
  apError.textContent = "";
  apToken.hidden = !Almacen.necesitaToken();
  revisarAp();
  ajDialog.close();
  apDialog.showModal();
});
document.getElementById("apCerrar").addEventListener("click", () => apDialog.close());
cerrarAlTocarFuera(apDialog);

apForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  apError.textContent = "";
  if (!apActual.value) { apError.textContent = "Escribe tu contraseña actual."; return; }
  if (!revisarAp()) { apError.textContent = "La contraseña nueva no cumple los requisitos."; return; }
  apGuardar.disabled = true;
  const texto = apGuardar.textContent;
  apGuardar.textContent = "Guardando…";
  try {
    try { await Seguridad.abrirPadres(llavesRemotas, apActual.value); }
    catch (x) { throw new Error("La contraseña actual no es correcta."); }
    if (llavesRemotas.visitantes) {
      let igual = false;
      try { await Seguridad.abrirVisitantes(llavesRemotas, apNueva.value); igual = true; } catch (x) { /* distinta: bien */ }
      if (igual) throw new Error("Debe ser distinta a la contraseña de visitantes.");
    }
    if (Almacen.necesitaToken()) {
      if (!apTokenCampo.value.trim()) throw new Error("Pega el código de subida para guardar el cambio.");
      Almacen.guardarToken(apTokenCampo.value);
    }
    const nuevas = await Seguridad.cambiarPadres(llavesRemotas, Almacen.llaveMaestra(), apNueva.value);
    await Almacen.guardarLlaves(nuevas);
    llavesRemotas = nuevas;
    apDialog.close();
    mostrarAviso("Contraseña de los padres cambiada.");
    setTimeout(() => { const a = document.getElementById("aviso"); if (a.textContent.startsWith("Contraseña de los padres")) a.hidden = true; }, 4000);
  } catch (err) {
    apError.textContent = err.message || "No se pudo guardar.";
    if (err.codigo === "token") apToken.hidden = false;
  } finally {
    apGuardar.disabled = false;
    apGuardar.textContent = texto;
  }
});

/* ---------- Cambiar tema (crema / oscuro) ---------- */
document.getElementById("themeBtn").addEventListener("click", () => {
  html.dataset.theme = html.dataset.theme === "cream" ? "dark" : "cream";
  guardar("tema", html.dataset.theme);
});

/* ---------- Formulario "Agregar memoria" ---------- */
const dialogo = document.getElementById("addDialog");
const formulario = document.getElementById("addForm");
const zona = document.getElementById("dropzone");
const vista = document.getElementById("addPreview");
const campoFoto = document.getElementById("addFoto");
const campoFecha = document.getElementById("addDate");
const campoNota = document.getElementById("addNote");
const contador = document.getElementById("contador");
const botonGuardar = document.getElementById("guardarAdd");
const bloqueToken = document.getElementById("bloqueToken");
const campoToken = document.getElementById("addToken");
const botonOlvidar = document.getElementById("olvidarToken");
const errores = {
  token: document.getElementById("errToken"),
  foto: document.getElementById("errFoto"),
  fecha: document.getElementById("errFecha"),
  nota: document.getElementById("errNota"),
  general: document.getElementById("errGeneral")
};

let archivo = null;      // foto elegida
let vistaURL = null;     // dirección temporal de la vista previa
let guardando = false;

function marcar(campo, caja, texto) {
  caja.textContent = texto;
  if (campo) {
    if (texto) campo.setAttribute("aria-invalid", "true");
    else campo.removeAttribute("aria-invalid");
  }
}

function quitarVista() {
  if (vistaURL) URL.revokeObjectURL(vistaURL);
  vistaURL = null;
  vista.hidden = true;
  vista.removeAttribute("src");
  zona.classList.remove("con-foto");
}

function elegirArchivo(f) {
  quitarVista();
  archivo = null;
  if (!f) { marcar(zona, errores.foto, ""); return; }

  const problema = Fotos.validar(f);
  if (problema) { marcar(zona, errores.foto, problema); return; }

  archivo = f;
  vistaURL = URL.createObjectURL(f);
  vista.src = vistaURL;
  vista.hidden = false;
  zona.classList.add("con-foto");
  marcar(zona, errores.foto, "");
}

// Muestra el campo del token solo si hace falta; "Olvidar token" solo si ya hay uno guardado
function actualizarToken() {
  bloqueToken.hidden = !Almacen.necesitaToken();
  botonOlvidar.hidden = !(Almacen.modo === "github" && Almacen.tieneToken());
}

/* Selector de figura: "Al azar" o una de las 8 */
const cajaFiguras = document.getElementById("figuras");
function marcarFigura(nombre) {
  figuraElegida = nombre;
  cajaFiguras.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String((b.dataset.figura || null) === nombre)));
}
cajaFiguras.innerHTML =
  `<button type="button" class="figura azar" data-figura="" aria-pressed="true">Al azar</button>` +
  ADORNOS.map((n) => `<button type="button" class="figura" data-figura="${n}" aria-pressed="false" aria-label="${n}" title="${n}"><svg viewBox="0 0 100 100" aria-hidden="true"><use href="#a-${n}"/></svg></button>`).join("");
cajaFiguras.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (b) marcarFigura(b.dataset.figura || null);
});

function limpiarFormulario() {
  marcarFigura(null);
  elegirArchivo(null);
  campoFoto.value = "";
  campoFecha.value = "";
  campoNota.value = "";
  contador.textContent = "0/" + MAX_NOTA;
  marcar(campoFecha, errores.fecha, "");
  marcar(campoNota, errores.nota, "");
  marcar(null, errores.general, "");
  marcar(campoToken, errores.token, "");
  campoToken.value = "";
  actualizarToken();
  botonGuardar.disabled = false;
  botonGuardar.textContent = "Guardar memoria";
  guardando = false;
}

function abrirFormulario() {
  limpiarFormulario();
  campoFecha.max = hoyISO();
  campoFecha.value = hoyISO();                   // por defecto, hoy
  dialogo.showModal();
}

function validar() {
  let bien = true;

  if (!archivo) {
    if (!errores.foto.textContent) marcar(zona, errores.foto, "Elige una foto.");
    bien = false;
  }

  const fecha = campoFecha.value;
  if (!fecha) { marcar(campoFecha, errores.fecha, "Elige la fecha."); bien = false; }
  else if (fecha > hoyISO()) { marcar(campoFecha, errores.fecha, "La fecha no puede ser futura."); bien = false; }
  else if (fecha < "2000-01-01") { marcar(campoFecha, errores.fecha, "Revisa el año de la fecha."); bien = false; }
  else marcar(campoFecha, errores.fecha, "");

  if (campoNota.value.trim().length > MAX_NOTA) {
    marcar(campoNota, errores.nota, "La nota es muy larga (máximo " + MAX_NOTA + " caracteres).");
    bien = false;
  } else marcar(campoNota, errores.nota, "");

  return bien;
}

document.getElementById("openAdd").addEventListener("click", abrirFormulario);
document.getElementById("fab").addEventListener("click", abrirFormulario);
document.getElementById("cancelAdd").addEventListener("click", () => dialogo.close());

// Cerrar al tocar fuera de la tarjeta; al cerrar, se limpia todo
dialogo.addEventListener("click", (e) => { if (e.target === dialogo) dialogo.close(); });
dialogo.addEventListener("close", limpiarFormulario);

// Elegir la foto: tocando la zona o arrastrándola
zona.addEventListener("click", () => campoFoto.click());
zona.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") { e.preventDefault(); campoFoto.click(); }
});
campoFoto.addEventListener("change", () => {
  elegirArchivo(campoFoto.files[0]);
  campoFoto.value = "";                          // permite volver a elegir la misma foto
});
zona.addEventListener("dragover", (e) => { e.preventDefault(); zona.classList.add("arrastrando"); });
zona.addEventListener("dragleave", () => zona.classList.remove("arrastrando"));
zona.addEventListener("drop", (e) => {
  e.preventDefault();
  zona.classList.remove("arrastrando");
  elegirArchivo(e.dataTransfer.files[0]);
});

campoNota.addEventListener("input", () => {
  contador.textContent = campoNota.value.length + "/" + MAX_NOTA;
  if (campoNota.hasAttribute("aria-invalid")) marcar(campoNota, errores.nota, "");
});
campoFecha.addEventListener("input", () => marcar(campoFecha, errores.fecha, ""));

botonOlvidar.addEventListener("click", () => {
  Almacen.olvidarToken();
  campoToken.value = "";
  actualizarToken();
  dibujarLinea();                                // sin token ya no se muestran los botones de borrar
});

// Guardar
formulario.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (guardando) return;
  marcar(null, errores.general, "");
  if (!validar()) return;

  if (Almacen.necesitaToken()) {
    if (!campoToken.value.trim()) { marcar(campoToken, errores.token, "Pega el token para poder subir la foto."); return; }
    Almacen.guardarToken(campoToken.value);
  }

  guardando = true;
  botonGuardar.disabled = true;
  botonGuardar.textContent = "Guardando…";
  try {
    const foto = await Fotos.reducir(archivo);
    const esLaPrimera = memoriasActuales.length === 0 && !leer("globos");
    const id = await Almacen.agregar({ fecha: campoFecha.value, nota: campoNota.value.trim(), foto, ...elegirAdorno() });
    dialogo.close();
    await dibujarLinea(id);
    if (esLaPrimera && window.Globos) { guardar("globos", "1"); Globos.lanzar(); }   // momento memorable
  } catch (err) {
    actualizarToken();                           // si el token falló, vuelve a pedirlo
    if (Almacen.necesitaToken()) campoToken.value = "";
    marcar(null, errores.general, (err && err.message) || "No se pudo guardar. Inténtalo otra vez.");
    guardando = false;
    botonGuardar.disabled = false;
    botonGuardar.textContent = "Guardar memoria";
  }
});

/* ---------- Subida en segundo plano (GitHub) ---------- */
Almacen.alCambiar = async (err) => {
  await dibujarLinea();
  if (err) {
    mostrarAviso("No se pudo subir la foto: " + err.message);
  }
};

/* ---------- Inicio ---------- */
async function arrancarSeguro() {
  // ¿Este dispositivo ya entró antes? Entonces tiene la llave guardada.
  const guardado = await Seguridad.cargarDelDispositivo();
  if (guardado && guardado.llave) {
    Almacen.usarLlave(guardado.llave);
    rol = guardado.rol === "invitado" ? "invitado" : "dueno";
    try {
      await Almacen.iniciar();
      await dibujarLinea();
      gate.remove();
      mostrarGaleria();
      return;
    } catch (err) {
      Almacen.usarLlave(null);
      if (err.codigo === "llave") await Seguridad.olvidarDelDispositivo();   // la llave ya no sirve: pedir contraseña
    }
  }
  await consultarLlaves();
  elegirRol(rolElegido);
}

if (SEGURO) {
  arrancarSeguro();
} else {
  Almacen.iniciar().then(() => dibujarLinea());
  if (leer("acceso") === "1") {
    // Ya entró antes desde este dispositivo: directo a la galería
    gate.remove();
    mostrarGaleria();
  }
  // Si no, queda la pantalla de acceso: invitado o padres (los padres ven el regalo la primera vez)
}
