/* =====================================================
   REGALO DE LA PRIMERA VEZ · módulo aparte
   Flujo: regalo que se abre → "Feliz Navidad, de parte de tu amigo secreto" →
   crear contraseña → clave de recuperación → galería.
   Solo se ve una vez por dispositivo.

   PARA DESACTIVARLO cuando los papás ya lo hayan visto:
   en index.html borra o comenta la línea
       <script src="js/regalo.js"></script>
   y sube el cambio a GitHub. Nada más depende de este archivo.

   Con configurar (modo GitHub) el regalo CREA la galería de verdad: contraseña de los
   padres, contraseña de visitantes (opcional), código de subida y clave de recuperación.
   Sin configurar (modo local de pruebas) solo enseña el recorrido.
   Después de que los padres lo abran y suban la primera foto, se puede quitar la línea de
   regalo.js de index.html: en modo GitHub solo aparece mientras la galería no está creada.
   ===================================================== */
(function () {
  "use strict";

  const COLORES_CONFETI = ["#8fa58a", "#efd59a", "#e3bba6", "#f7f0e3", "#c9b48f"];

  function leer(clave) {
    try { return localStorage.getItem(clave); } catch (e) { return null; }
  }
  function guardar(clave, valor) {
    try { localStorage.setItem(clave, valor); } catch (e) { /* sin memoria: no pasa nada */ }
  }

  function plantilla() {
    return `
      <div class="paso paso-caja">
        <button type="button" class="caja-btn" aria-label="Toca para abrir el regalo">
          <div class="brillo"></div>
          <svg class="caja" viewBox="0 0 200 200" aria-hidden="true">
            <ellipse cx="100" cy="186" rx="62" ry="8" fill="#000" opacity=".18"/>
            <rect x="40" y="92" width="120" height="88" rx="8" fill="#8fa58a"/>
            <rect class="interior" x="44" y="92" width="112" height="10"/>
            <rect x="92" y="92" width="16" height="88" fill="#efd59a"/>
            <g class="tapa">
              <rect x="32" y="64" width="136" height="34" rx="8" fill="#a3b79e"/>
              <rect x="92" y="64" width="16" height="34" fill="#efd59a"/>
              <ellipse cx="84" cy="56" rx="16" ry="10" transform="rotate(-24 84 56)" fill="#efd59a"/>
              <ellipse cx="116" cy="56" rx="16" ry="10" transform="rotate(24 116 56)" fill="#efd59a"/>
              <circle cx="100" cy="60" r="7" fill="#e3c57e"/>
            </g>
          </svg>
          <div class="confeti"></div>
        </button>

        <div class="textos">
          <p class="toca">Toca para abrir</p>
          <p class="mensaje">Feliz Navidad<span>de parte de tu amigo secreto</span></p>
        </div>

        <button type="button" class="btn btn-accent continuar">Continuar</button>
      </div>

      <form class="paso paso-clave tarjeta" novalidate autocomplete="off">
        <h2>Crea la contraseña</h2>
        <p class="muted">Las contraseñas son seguras.</p>

        <div class="field-pass">
          <input id="rgPass" type="password" placeholder="Contraseña" autocomplete="new-password" aria-label="Contraseña">
          <button type="button" class="icon-btn" data-ver aria-label="Mostrar u ocultar contraseña">
            <svg class="ico"><use href="#i-eye"/></svg>
          </button>
        </div>
        <div class="field-pass">
          <input id="rgPass2" type="password" placeholder="Repite la contraseña" autocomplete="new-password" aria-label="Repite la contraseña">
        </div>

        <ul class="reglas" aria-live="polite"></ul>

        <button type="submit" class="btn btn-accent" disabled>Continuar</button>
      </form>

      <form class="paso paso-visit tarjeta" novalidate autocomplete="off">
        <h2>Contraseña para visitantes</h2>
        <p class="muted">Es la que darás a familiares y amigos para que solo puedan mirar. Puedes crearla ahora o después, desde Ajustes.</p>

        <div class="field-pass">
          <input id="rgVis" type="password" placeholder="Contraseña de visitantes" autocomplete="new-password" aria-label="Contraseña de visitantes">
          <button type="button" class="icon-btn" data-ver-vis aria-label="Mostrar u ocultar contraseña">
            <svg class="ico"><use href="#i-eye"/></svg>
          </button>
        </div>
        <div class="field-pass">
          <input id="rgVis2" type="password" placeholder="Repite la contraseña" autocomplete="new-password" aria-label="Repite la contraseña de visitantes">
        </div>
        <ul class="reglas" aria-live="polite"></ul>

        <button type="submit" class="btn btn-accent" disabled>Continuar</button>
        <button type="button" class="btn-link" data-omitir>Omitir por ahora</button>
      </form>

      <form class="paso paso-token tarjeta" novalidate autocomplete="off">
        <h2 data-titulo-token>Crear la galería</h2>
        <p class="muted" data-texto-token>Necesitamos el código de subida (te lo da tu amigo secreto). Se guarda solo en este dispositivo.</p>
        <div class="field-pass" data-campo-token>
          <input id="rgToken" type="password" placeholder="Código de subida" autocomplete="off" spellcheck="false" aria-label="Código de subida">
        </div>
        <p class="error" data-error-token role="alert"></p>
        <button type="submit" class="btn btn-accent">Crear la galería</button>
      </form>

      <div class="paso paso-creando tarjeta">
        <h2>Creando la galería…</h2>
        <p class="muted">Un momento, estamos cerrando todo con llave.</p>
      </div>

      <div class="paso paso-recuperacion tarjeta">
        <h2>Tu clave de recuperación</h2>
        <p class="muted">Guarda esto, es más importante que la contraseña, porque sin ella se jodió todo, jefe.</p>
        <p class="tiny muted">Guárdala en dos lugares. Si se pierden la contraseña y esta clave, las fotos no se pueden recuperar.</p>

        <p class="codigo" data-codigo></p>

        <div class="fila">
          <button type="button" class="btn-suave" data-copiar>Copiar</button>
          <button type="button" class="btn-suave" data-descargar>Descargar</button>
        </div>

        <label class="chk"><input type="checkbox" data-guardada> He guardado la clave de recuperación</label>

        <button type="button" class="btn btn-accent" data-entrar disabled>Entrar a la galería</button>
      </div>`;
  }

  const Regalo = {
    /** ¿Este dispositivo todavía no ha visto el regalo? */
    debeMostrarse() {
      return leer("regalo") !== "1";
    },

    /** Muestra el regalo y llama a alTerminar() cuando se debe abrir la galería. */
    iniciar(alTerminar, configurar) {
      const raiz = document.createElement("section");
      raiz.className = "regalo";
      raiz.dataset.paso = "caja";
      raiz.setAttribute("aria-label", "Regalo");
      raiz.innerHTML = plantilla();
      document.body.appendChild(raiz);

      const S = window.Seguridad;
      const q = (sel) => raiz.querySelector(sel);

      /* ---- Paso 1: abrir el regalo ---- */
      function lanzarConfeti() {
        const cont = q(".confeti");
        const alcance = Math.min(window.innerWidth, window.innerHeight);
        for (let i = 0; i < 26; i++) {
          const p = document.createElement("i");
          const angulo = (-170 + Math.random() * 160) * Math.PI / 180; // hacia arriba
          const distancia = alcance * (0.2 + Math.random() * 0.32);
          p.className = ["", "rombo", "barra"][i % 3];
          p.style.setProperty("--c", COLORES_CONFETI[i % COLORES_CONFETI.length]);
          p.style.setProperty("--x", Math.round(Math.cos(angulo) * distancia) + "px");
          p.style.setProperty("--y", Math.round(Math.sin(angulo) * distancia) + "px");
          p.style.setProperty("--rot", Math.round(-200 + Math.random() * 400) + "deg");
          p.style.setProperty("--ret", (0.1 + Math.random() * 0.4).toFixed(2) + "s");
          p.style.setProperty("--dur", (1.8 + Math.random() * 1).toFixed(2) + "s");
          cont.appendChild(p);
        }
      }

      function abrir() {
        raiz.classList.add("abierto");
        lanzarConfeti();
        setTimeout(() => raiz.classList.add("listo"), 2200);
      }
      q(".caja-btn").addEventListener("click", abrir, { once: true });

      /* ---- Paso 2: crear contraseña ---- */
      function irAPaso(nombre) {
        raiz.dataset.paso = nombre;
      }

      q(".continuar").addEventListener("click", () => {
        if (!S) { terminar(); return; }          // sin módulo de seguridad: directo a la galería
        irAPaso("clave");
        q("#rgPass").focus();
      });

      function ponerReglas(form, p1, p2, distintaDe) {
        const lista = form.querySelector(".reglas");
        const boton = form.querySelector("button[type=submit]");
        const revisar = () => {
          const reglas = S.reglasContrasena(p1.value, p2.value, distintaDe ? distintaDe() : undefined);
          lista.innerHTML = reglas.map((r) => `<li class="${r.cumple ? "ok" : ""}">${r.texto}</li>`).join("");
          boton.disabled = !reglas.every((r) => r.cumple);
        };
        p1.addEventListener("input", revisar);
        p2.addEventListener("input", revisar);
        revisar();
      }

      const formClave = q(".paso-clave");
      const pass1 = q("#rgPass");
      const pass2 = q("#rgPass2");
      const botonClave = formClave.querySelector("button[type=submit]");

      ponerReglas(formClave, pass1, pass2);

      q("[data-ver]").addEventListener("click", () => {
        const tipo = pass1.type === "password" ? "text" : "password";
        pass1.type = tipo;
        pass2.type = tipo;
      });

      /* ---- Paso 3 (solo con configurar): contraseña de visitantes ---- */
      const formVisit = q(".paso-visit");
      const vis1 = q("#rgVis");
      const vis2 = q("#rgVis2");
      ponerReglas(formVisit, vis1, vis2, () => pass1.value);
      q("[data-ver-vis]").addEventListener("click", () => {
        const tipo = vis1.type === "password" ? "text" : "password";
        vis1.type = tipo;
        vis2.type = tipo;
      });

      /* ---- Paso 4: código de subida y creación ---- */
      const formToken = q(".paso-token");
      const campoToken = q("#rgToken");
      const errorToken = q("[data-error-token]");
      let claveVisitantes = null;
      let clave = "";

      function mostrarRecuperacion(codigo) {
        clave = codigo;
        q("[data-codigo]").textContent = clave;
        pass1.value = "";
        pass2.value = "";
        vis1.value = "";
        vis2.value = "";
        irAPaso("recuperacion");
      }

      async function crear() {
        errorToken.textContent = "";
        irAPaso("creando");
        try {
          const codigo = await configurar({ clave: pass1.value, claveVisitantes, token: campoToken.value.trim() });
          campoToken.value = "";
          mostrarRecuperacion(codigo);
        } catch (err) {
          irAPaso("token");
          const pideToken = typeof Almacen !== "undefined" && Almacen.necesitaToken();   // Almacen es "const": no cuelga de window
          q("[data-campo-token]").hidden = !pideToken;
          errorToken.textContent = (err && err.message) || "No se pudo crear la galería. Inténtalo otra vez.";
          campoToken.value = "";
        }
      }

      function despuesDeContrasenas() {
        if (typeof Almacen !== "undefined" && Almacen.necesitaToken()) {
          q("[data-campo-token]").hidden = false;
          errorToken.textContent = "";
          irAPaso("token");
          campoToken.focus();
        } else {
          crear();
        }
      }

      formVisit.addEventListener("submit", (e) => {
        e.preventDefault();
        if (formVisit.querySelector("button[type=submit]").disabled) return;
        claveVisitantes = vis1.value;
        despuesDeContrasenas();
      });
      q("[data-omitir]").addEventListener("click", () => {
        claveVisitantes = null;
        despuesDeContrasenas();
      });
      formToken.addEventListener("submit", (e) => {
        e.preventDefault();
        if (!q("[data-campo-token]").hidden && !campoToken.value.trim()) {
          errorToken.textContent = "Pega el código de subida.";
          return;
        }
        crear();
      });

      formClave.addEventListener("submit", (e) => {
        e.preventDefault();
        if (botonClave.disabled) return;
        if (configurar) {                          // modo GitHub: crear la galería de verdad
          irAPaso("visit");
          vis1.focus();
          return;
        }
        mostrarRecuperacion(S.generarClaveRecuperacion());   // modo local: solo el recorrido
      });

      const botonCopiar = q("[data-copiar]");
      botonCopiar.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(clave);
          botonCopiar.textContent = "¡Copiada!";
        } catch (e) {
          botonCopiar.textContent = "Selecciónala y cópiala";
        }
        setTimeout(() => (botonCopiar.textContent = "Copiar"), 2200);
      });

      q("[data-descargar]").addEventListener("click", () => {
        const texto = "Clave de recuperación: " + clave + "\n\nGuárdala en un lugar seguro.\n";
        const enlace = document.createElement("a");
        enlace.href = URL.createObjectURL(new Blob([texto], { type: "text/plain" }));
        enlace.download = "clave-de-recuperacion.txt";
        enlace.click();
        setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
      });

      const casilla = q("[data-guardada]");
      const botonEntrar = q("[data-entrar]");
      casilla.addEventListener("change", () => { botonEntrar.disabled = !casilla.checked; });
      botonEntrar.addEventListener("click", terminar);

      /* ---- Final: se desvanece y abre la galería ---- */
      function terminar() {
        guardar("regalo", "1");
        raiz.classList.add("leaving");
        setTimeout(alTerminar, 500);
        setTimeout(() => raiz.remove(), 1100);
      }
    }
  };

  window.Regalo = Regalo;
})();
