/* =====================================================
   PROTOTIPO - Galería familiar (solo frontend)
   - El formulario "Agregar memoria" es solo visual: no guarda nada.
   - Los datos salen de obtenerMemorias(): cuando exista una
     fuente real (GitHub u otra), solo se cambia esa función.
   - Módulos aparte: js/seguridad.js, js/cielo.js, js/regalo.js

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
function obtenerMemorias() {
  return [
    { mes: 1, fecha: "14 de enero, 2027", nota: "Test", imagen: "luna" },
    { mes: 2, fecha: "14 de febrero, 2027", nota: "Test", imagen: "sonajero" },
    { mes: 3, fecha: "14 de marzo, 2027", nota: "DTest", imagen: "medias" },
    { mes: 4, fecha: "14 de abril, 2027", nota: "Test", imagen: "estrella" },
    { mes: 5, fecha: "14 de mayo, 2027", nota: "Test", imagen: "hojas" },
    { mes: 6, fecha: "14 de junio, 2027", nota: "Test", imagen: "corazon" }
  ];
}

/* ---------- Dibujar la línea de tiempo ---------- */
function dibujarLinea() {
  const lista = document.getElementById("timeline");
  lista.innerHTML = "";

  obtenerMemorias().forEach((m, i) => {
    const adorno = ADORNOS[i % ADORNOS.length];
    const giro = i % 2 === 0 ? 5 : -6;
    const li = document.createElement("li");
    li.className = "memory";
    li.style.setProperty("--i", i);
    li.innerHTML = `
      <svg class="adorno" viewBox="0 0 100 100" aria-hidden="true" style="--giro:${giro}deg"><use href="#a-${adorno}"/></svg>
      <h4>Mes ${m.mes}</h4>
      <time>${m.fecha}</time>
      <div class="bloque">
        <svg class="ramo" viewBox="0 0 260 72" aria-hidden="true"><use href="#ramo"/></svg>
        <article class="card">
          <div class="thumb">${ILUSTRACIONES[m.imagen] || ""}</div>
          <p>${m.nota}</p>
        </article>
      </div>`;
    lista.appendChild(li);
  });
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

/* ---------- Formulario "Agregar memoria" (solo visual) ---------- */
const dialogo = document.getElementById("addDialog");

function abrirFormulario() { dialogo.showModal(); }

document.getElementById("openAdd").addEventListener("click", abrirFormulario);
document.getElementById("fab").addEventListener("click", abrirFormulario);
document.getElementById("cancelAdd").addEventListener("click", () => dialogo.close());

// Cerrar al tocar fuera de la tarjeta
dialogo.addEventListener("click", (e) => {
  if (e.target === dialogo) dialogo.close();
});

// La zona de fotos no recibe nada: solo evitamos que el navegador abra el archivo soltado
["dragover", "drop"].forEach((evento) => {
  document.getElementById("dropzone").addEventListener(evento, (e) => e.preventDefault());
});

/* ---------- Inicio ---------- */
dibujarLinea();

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
