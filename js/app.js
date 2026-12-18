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
   - Animación opcional: que la enredadera se "dibuje" al bajar.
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
// Cuando el bebé nazca, pon aquí su fecha: "AAAA-MM-DD". Con ella, "Mes 1" empieza el día
// del nacimiento y las memorias anteriores quedan en "Antes de nacer".
// Mientras sea null, el Mes 1 se cuenta desde la memoria más antigua que exista.
const FECHA_NACIMIENTO = null;           // ejemplo: "2027-03-15"

// Mientras no haya ninguna memoria, se muestran estas de ejemplo; al guardar la primera desaparecen.
const MOSTRAR_EJEMPLOS_SI_VACIO = true;

const MAX_NOTA = 280;                    // caracteres máximos de una nota

/* ---------- Memorias de ejemplo (solo para enseñar el diseño) ---------- */
const EJEMPLOS = [
  { id: "ej-1", fecha: "2027-01-14", nota: "Primeras semanas en casa, bostezos diminutos y muchos abrazos…", ilustracion: "luna" },
  { id: "ej-2", fecha: "2027-02-14", nota: "¡Las primeras sonrisas grandes bajo el sol de la mañana!", ilustracion: "sonajero" },
  { id: "ej-3", fecha: "2027-03-14", nota: "Durmió cinco horas seguidas. Qué pequeño explorador.", ilustracion: "medias" },
  { id: "ej-4", fecha: "2027-04-14", nota: "Descubrió sus manitos y no las suelta.", ilustracion: "estrella" },
  { id: "ej-5", fecha: "2027-05-14", nota: "Primera carcajada de verdad. Se nos derritió el corazón.", ilustracion: "hojas" },
  { id: "ej-6", fecha: "2027-06-14", nota: "Medio año de vida. ¡Cuánto ha crecido!", ilustracion: "corazon" }
].map((m) => ({ ...m, ejemplo: true }));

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
async function obtenerMemorias() {
  const reales = await Almacen.listar();
  const aviso = document.getElementById("aviso");
  aviso.hidden = !Almacen.errorLectura;
  if (Almacen.errorLectura) aviso.textContent = "No se pudo cargar la galería. Revisa tu internet y vuelve a abrir la página.";
  if (reales.length === 0 && MOSTRAR_EJEMPLOS_SI_VACIO && !Almacen.errorLectura) return EJEMPLOS.slice();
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

// En qué año y mes de vida cae una fecha
function posicion(referencia, fecha) {
  const m = mesesEntre(referencia, fecha);
  if (m < 0) return { grupo: "antes", titulo: "Antes de nacer", etiqueta: "Recuerdo" };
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

function crearMemoria(m, i, etiqueta) {
  const adorno = ADORNOS[i % ADORNOS.length];
  const giro = i % 2 === 0 ? 5 : -6;
  const li = document.createElement("li");
  li.className = "memory";
  li.style.setProperty("--i", i);
  li.dataset.id = m.id;
  if (m.pendiente) li.classList.add("subiendo");
  li.innerHTML = `
    <svg class="adorno" viewBox="0 0 100 100" aria-hidden="true" style="--giro:${giro}deg"><use href="#a-${adorno}"/></svg>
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
  if (m.url) {                                   // foto real
    const img = new Image();
    img.src = m.url;
    img.alt = m.nota ? "Foto: " + m.nota : "Foto de la memoria";
    img.decoding = "async";
    // GitHub tarda un poco en publicar una foto nueva: si aún no carga, se reintenta unas veces
    let intentos = 0;
    img.addEventListener("error", () => {
      if (m.url.startsWith("blob:") || intentos >= 6) return;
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

  if (!m.ejemplo && !m.pendiente && Almacen.puedeEliminar) {
    const borrar = document.createElement("button");
    borrar.type = "button";
    borrar.className = "borrar";
    borrar.setAttribute("aria-label", "Eliminar esta memoria");
    borrar.innerHTML = '<svg class="ico"><use href="#i-trash"/></svg>';
    borrar.addEventListener("click", async () => {
      if (!confirm("¿Eliminar esta memoria? No se puede deshacer.")) return;
      await Almacen.eliminar(m.id);
      await dibujarLinea();
    });
    li.querySelector(".card").appendChild(borrar);
  }
  return li;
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

let primeraVez = true;

async function dibujarLinea(idNuevo) {
  const lista = document.getElementById("timeline");
  const memorias = await obtenerMemorias();
  memorias.sort((x, y) => x.fecha.localeCompare(y.fecha) || (x.creado || 0) - (y.creado || 0));

  const referencia = FECHA_NACIMIENTO || (memorias[0] && memorias[0].fecha);

  lista.textContent = "";
  lista.classList.toggle("estatica", !primeraVez);   // después de la primera vez, sin la animación de entrada
  primeraVez = false;

  let grupo = null;
  let n = 0;                                          // el zigzag cuenta solo memorias, no los años
  memorias.forEach((m) => {
    const pos = posicion(referencia, m.fecha);
    if (pos.grupo !== grupo) {
      lista.appendChild(crearAnio(pos.titulo));
      grupo = pos.grupo;
    }
    const li = crearMemoria(m, n, pos.etiqueta);
    if (n % 2 === 1) li.classList.add("der");
    if (m.id === idNuevo) li.classList.add("nuevo");
    lista.appendChild(li);
    n++;
  });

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
  ["acceso", "tema", "regalo"].forEach((k) => {
    try { localStorage.removeItem(k); } catch (e) { /* nada */ }
  });
  history.replaceState(null, "", location.pathname);
}

/* ---------- Entrada ---------- */
const html = document.documentElement;
const body = document.body;
const gate = document.getElementById("gate");
const gallery = document.getElementById("gallery");

function mostrarGaleria() {
  html.dataset.theme = leer("tema") || "cream";   // la galería abre en crema
  body.classList.remove("is-locked");
  body.classList.add("revealed");
  gallery.setAttribute("aria-hidden", "false");
}

// Pantalla de contraseña simple (solo aparece si el regalo está desactivado). Sin validación.
document.getElementById("togglePass").addEventListener("click", () => {
  const campo = document.getElementById("gatePass");
  campo.type = campo.type === "password" ? "text" : "password";
});

document.getElementById("gateForm").addEventListener("submit", (e) => {
  e.preventDefault();
  guardar("acceso", "1");                       // recuerda este dispositivo
  gate.classList.add("leaving");
  setTimeout(mostrarGaleria, 500);
  setTimeout(() => gate.remove(), 1100);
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

function limpiarFormulario() {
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
    const id = await Almacen.agregar({ fecha: campoFecha.value, nota: campoNota.value.trim(), foto });
    dialogo.close();
    await dibujarLinea(id);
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
    const aviso = document.getElementById("aviso");
    aviso.textContent = "No se pudo subir la foto: " + err.message;
    aviso.hidden = false;
  }
};

/* ---------- Inicio ---------- */
Almacen.iniciar().then(() => dibujarLinea());

if (leer("acceso") === "1") {
  // Ya entró antes desde este dispositivo: directo a la galería
  gate.remove();
  mostrarGaleria();
} else if (window.Regalo && window.Regalo.debeMostrarse()) {
  // Primera vez: regalo, contraseña y clave de recuperación
  gate.remove();
  window.Regalo.iniciar(() => {
    guardar("acceso", "1");
    mostrarGaleria();
  });
}
// Si el regalo está desactivado, queda la pantalla de contraseña simple
