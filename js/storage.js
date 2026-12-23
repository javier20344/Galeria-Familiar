/* =====================================================
   ALMACÉN · dónde viven las memorias
   -----------------------------------------------------
   Es el ÚNICO archivo que sabe dónde se guardan los datos.
   El resto de la página solo usa estas funciones:

     Almacen.iniciar()            -> prepara el almacén
     Almacen.listar()             -> [{ id, fecha, nota, url }]   (fecha: "AAAA-MM-DD")
     Almacen.agregar({fecha, nota, foto, adorno, giro, escala})  -> id   (foto: Blob ya reducido;
                                     adorno/giro/escala: el animalito de esa memoria, se guarda con ella)
     Almacen.eliminar(id)
     Almacen.puedeEliminar        -> true / false
     Almacen.modo                 -> "local" | "github"
     Almacen.necesitaToken()      -> true si falta pegar el token para subir
     Almacen.tieneToken()         -> true si este dispositivo ya lo tiene
     Almacen.guardarToken(texto) / Almacen.olvidarToken()
     Almacen.errorLectura         -> true si no se pudo leer la galería
     Almacen.alCambiar            -> función (error|null) que se llama al terminar una subida
                                     (en GitHub, agregar() responde al instante y sube por detrás)
     Almacen.persistente          -> false si el navegador no deja guardar (modo local)

   DOS MODOS
   - "local":  GITHUB.dueno y GITHUB.repo vacíos. Todo se guarda en este
               dispositivo (IndexedDB). Nada sale a internet.
   - "github": se completa GITHUB abajo. Las fotos y la lista viven en el
               repositorio, así que se ven desde cualquier dispositivo.

   CÓMO SE GUARDA EN GITHUB
     data/llaves.json           -> la llave maestra "envuelta" por cada puerta (ver js/seguridad.js)
     data/recuerdos.json        -> { "version": 2, "datos": "<lista cifrada>" }  (fecha, nota, adorno, etc. van DENTRO, cifrados)
     fotos/<id>.enc             -> cada foto, cifrada (AES-256-GCM)
   - Ver la galería NO necesita token (el repositorio es público).
   - Subir o borrar SÍ: el token se pega una sola vez en el formulario y
     queda guardado solo en ese navegador (localStorage). NUNCA va en el código.
   - Token recomendado: "fine-grained", limitado a ESTE repositorio y con
     permiso "Contents: Read and write" únicamente.

   En modo GitHub todo se cifra en el navegador antes de subirse (js/seguridad.js).
   Con modo local no hay cifrado ni contraseñas reales (es solo para probar).
   Si el repositorio se llena: una lista de repositorios y leer de todos
   (ver comentario en js/app.js).
   ===================================================== */

// ---- CONFIGURACIÓN (completar al publicar) ----
// Ejemplo: { dueno: "mi-usuario", repo: "Regalo", rama: "main" }
const GITHUB = { dueno: "javier20344", repo: "Galeria-Familiar", rama: "main" };

const Almacen = (function () {
  "use strict";

  const modoGithub = !!(GITHUB.dueno && GITHUB.repo);
  const CLAVE_TOKEN = "ghToken";
  const RUTA_JSON = "data/recuerdos.json";
  const API = "https://api.github.com/repos/" + GITHUB.dueno + "/" + GITHUB.repo + "/contents/";
  const RAW = "https://raw.githubusercontent.com/" + GITHUB.dueno + "/" + GITHUB.repo + "/" + GITHUB.rama + "/";

  const api = {
    modo: modoGithub ? "github" : "local",
    persistente: true,
    errorLectura: false,
    alCambiar: null      // la página pone aquí una función: se llama al terminar o fallar una subida
  };

  function nuevoId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  }

  /* ===================================================
     MODO LOCAL (IndexedDB)
     =================================================== */
  const NOMBRE_BD = "galeria-familiar";
  const TIENDA = "memorias";
  let bd = null;
  let enMemoria = [];          // respaldo si el navegador no deja usar IndexedDB
  let urls = [];               // direcciones temporales de las fotos mostradas

  function pedir(solicitud) {
    return new Promise((ok, mal) => {
      solicitud.onsuccess = () => ok(solicitud.result);
      solicitud.onerror = () => mal(solicitud.error);
    });
  }

  function terminar(transaccion) {
    return new Promise((ok, mal) => {
      transaccion.oncomplete = () => ok();
      transaccion.onerror = () => mal(transaccion.error);
      transaccion.onabort = () => mal(transaccion.error || new Error("Se canceló el guardado."));
    });
  }

  function abrirBD() {
    return new Promise((ok, mal) => {
      if (!window.indexedDB) { mal(new Error("Sin IndexedDB")); return; }
      let solicitud;
      try { solicitud = indexedDB.open(NOMBRE_BD, 1); } catch (e) { mal(e); return; }
      solicitud.onupgradeneeded = () => {
        solicitud.result.createObjectStore(TIENDA, { keyPath: "id" });
      };
      solicitud.onsuccess = () => ok(solicitud.result);
      solicitud.onerror = () => mal(solicitud.error);
      solicitud.onblocked = () => mal(new Error("Base de datos bloqueada"));
    });
  }

  const local = {
    async iniciar() {
      try {
        bd = await abrirBD();
        api.persistente = true;
      } catch (e) {
        bd = null;
        api.persistente = false;   // se usa la memoria de esta pestaña
      }
    },

    async listar() {
      const anteriores = urls;
      urls = [];
      let registros;
      if (bd) {
        registros = await pedir(bd.transaction(TIENDA, "readonly").objectStore(TIENDA).getAll());
      } else {
        registros = enMemoria.slice();
      }
      const lista = registros.map((r) => {
        const url = URL.createObjectURL(r.foto);
        urls.push(url);
        return { id: r.id, fecha: r.fecha, nota: r.nota, creado: r.creado, url, adorno: r.adorno, giro: r.giro, escala: r.escala };
      });
      setTimeout(() => anteriores.forEach((u) => URL.revokeObjectURL(u)), 2000);
      return lista;
    },

    async agregar({ fecha, nota, foto, adorno, giro, escala }) {
      const registro = { id: nuevoId(), fecha, nota: nota || "", foto, creado: Date.now(), adorno, giro, escala };
      if (bd) {
        const tx = bd.transaction(TIENDA, "readwrite");
        tx.objectStore(TIENDA).put(registro);
        await terminar(tx);
      } else {
        enMemoria.push(registro);
      }
      return registro.id;
    },

    async eliminar(id) {
      if (bd) {
        const tx = bd.transaction(TIENDA, "readwrite");
        tx.objectStore(TIENDA).delete(id);
        await terminar(tx);
      } else {
        enMemoria = enMemoria.filter((r) => r.id !== id);
      }
    }
  };

  /* ===================================================
     MODO GITHUB
     =================================================== */
  const fotosLocales = new Map();   // id -> dirección temporal (para verla al instante tras subirla)
  const pendientes = [];            // memorias que se están subiendo en segundo plano
  const avisarAntesDeSalir = (e) => { e.preventDefault(); e.returnValue = ""; };

  function terminarPendiente(id) {
    const i = pendientes.findIndex((p) => p.id === id);
    if (i >= 0) pendientes.splice(i, 1);
    if (!pendientes.length) window.removeEventListener("beforeunload", avisarAntesDeSalir);
  }

  function leerToken() {
    try { return localStorage.getItem(CLAVE_TOKEN) || ""; } catch (e) { return ""; }
  }

  function error(texto, codigo) {
    const e = new Error(texto);
    e.codigo = codigo;
    return e;
  }

  function cabeceras(conToken, extra) {
    const h = Object.assign({
      "Accept": "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28"
    }, extra || {});
    const t = conToken ? leerToken() : "";
    if (t) h.Authorization = "Bearer " + t;
    return h;
  }

  function limiteAgotado(r) {
    return r.status === 429 || (r.status === 403 && r.headers.get("x-ratelimit-remaining") === "0");
  }

  // Convierte una respuesta de error de ESCRITURA en un mensaje claro
  function errorEscritura(r) {
    if (limiteAgotado(r)) return error("GitHub pide esperar un momento. Inténtalo de nuevo en unos minutos.", "limite");
    if (r.status === 401 || r.status === 403 || r.status === 404) {
      api.olvidarToken();
      return error("El token no es válido o no tiene permiso para este repositorio. Pega uno nuevo.", "token");
    }
    if (r.status === 409 || r.status === 422) return error("Hubo un cruce al guardar.", "conflicto");
    if (r.status === 413) return error("La foto es demasiado grande para subirla.", "grande");
    return error("No se pudo guardar (error " + r.status + "). Inténtalo otra vez.", "otro");
  }

  async function llamar(url, opciones) {
    try {
      return await fetch(url, opciones);
    } catch (e) {
      throw error("No hay conexión con GitHub. Revisa tu internet e inténtalo otra vez.", "red");
    }
  }

  function textoABase64(txt) {
    const bytes = new TextEncoder().encode(txt);
    let bin = "";
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }

  function base64ATexto(b64) {
    const bin = atob(b64.replace(/\s/g, ""));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  function blobABase64(blob) {
    return new Promise((ok, mal) => {
      const lector = new FileReader();
      lector.onload = () => ok(String(lector.result).split(",")[1] || "");
      lector.onerror = () => mal(error("No se pudo leer la foto.", "otro"));
      lector.readAsDataURL(blob);
    });
  }

  function normalizar(datos) {
    const lista = datos && Array.isArray(datos.memorias) ? datos.memorias : [];
    return lista.filter((m) => m && m.id && m.fecha && m.foto);
  }

  /* ---- Cifrado: la llave maestra vive solo en la memoria de la página ---- */
  let maestra = null;

  function exigirLlave() {
    if (!maestra) throw error("La galería está bloqueada.", "llave");
    return maestra;
  }

  // Convierte el archivo recuerdos.json (cifrado) en la lista de memorias
  async function abrirLista(datos) {
    if (!datos || datos.version !== 2 || !datos.datos) return [];     // formato viejo o vacío
    const k = exigirLlave();
    let txt;
    try { txt = await Seguridad.descifrarTexto(k, datos.datos); }
    catch (e) { throw error("La llave no abre esta galería.", "llave"); }
    let plano = {};
    try { plano = JSON.parse(txt); } catch (e) { plano = {}; }
    return normalizar(plano);
  }

  async function cerrarLista(memorias) {
    const k = exigirLlave();
    const datos = await Seguridad.cifrarTexto(k, JSON.stringify({ memorias }));
    return JSON.stringify({ version: 2, datos }) + "\n";
  }

  // Lectura pública de un archivo JSON (sin token obligatorio). null si no existe.
  async function leerJSON(ruta) {
    const url = API + ruta + "?ref=" + encodeURIComponent(GITHUB.rama);
    for (const conToken of [true, false]) {                 // primero con token (más cupo), luego sin él
      if (conToken && !leerToken()) continue;
      let r;
      try {
        r = await fetch(url, { cache: "no-store", headers: cabeceras(conToken, { "Accept": "application/vnd.github.raw+json" }) });
      } catch (e) { break; }
      if (r.status === 404) return null;
      if (r.status === 401 && conToken) continue;           // token malo: reintentar sin él
      if (r.ok) return await r.json();
      break;
    }
    try {                                                   // Plan B: archivo publicado junto con la página
      const r = await fetch(ruta, { cache: "no-store" });
      if (r.status === 404) return null;
      if (r.ok) return await r.json();
    } catch (e) { /* nada */ }
    throw error("No se pudo leer la galería.", "lectura");
  }

  async function leerLista() { return abrirLista(await leerJSON(RUTA_JSON)); }

  // Lectura para escribir: necesita el "sha" actual del archivo
  async function leerConSha(ruta) {
    const r = await llamar(API + ruta + "?ref=" + encodeURIComponent(GITHUB.rama), { cache: "no-store", headers: cabeceras(true) });
    if (r.status === 404) {
      if (!leerToken()) throw errorEscritura(r);
      return { datos: null, sha: undefined };
    }
    if (!r.ok) throw errorEscritura(r);
    const d = await r.json();
    let datos = null;
    try { datos = JSON.parse(base64ATexto(d.content || "")); } catch (e) { datos = null; }
    return { datos, sha: d.sha };
  }

  async function escribirArchivo(ruta, textoJSON, sha, mensaje) {
    const cuerpo = { message: mensaje, content: textoABase64(textoJSON), branch: GITHUB.rama };
    if (sha) cuerpo.sha = sha;
    const r = await llamar(API + ruta, {
      method: "PUT",
      headers: cabeceras(true, { "Content-Type": "application/json" }),
      body: JSON.stringify(cuerpo)
    });
    if (!r.ok) throw errorEscritura(r);
  }

  // Cambia la lista con reintentos si alguien más guardó al mismo tiempo
  async function modificarLista(cambiar, mensaje) {
    for (let i = 0; i < 4; i++) {
      const { datos, sha } = await leerConSha(RUTA_JSON);
      const memorias = await abrirLista(datos);
      try {
        await escribirArchivo(RUTA_JSON, await cerrarLista(cambiar(memorias)), sha, mensaje);
        return;
      } catch (e) {
        if (e.codigo !== "conflicto") throw e;
        await new Promise((ok) => setTimeout(ok, 400 * (i + 1)));
      }
    }
    throw error("No se pudo guardar porque hubo muchos cambios a la vez. Inténtalo otra vez.", "conflicto");
  }

  async function borrarArchivo(ruta) {
    try {
      const g = await fetch(API + ruta + "?ref=" + encodeURIComponent(GITHUB.rama), { cache: "no-store", headers: cabeceras(true) });
      if (!g.ok) return;
      const { sha } = await g.json();
      await fetch(API + ruta, {
        method: "DELETE",
        headers: cabeceras(true, { "Content-Type": "application/json" }),
        body: JSON.stringify({ message: "Quitar foto", sha, branch: GITHUB.rama })
      });
    } catch (e) { /* mejor esfuerzo: si queda un archivo suelto no pasa nada */ }
  }

  async function subir(id, fecha, nota, foto, extra) {
    const k = exigirLlave();
    const ruta = "fotos/" + id + ".enc";
    const cifrada = await Seguridad.cifrarBytes(k, new Uint8Array(await foto.arrayBuffer()));

    // 1) la foto (cifrada)
    const r = await llamar(API + ruta, {
      method: "PUT",
      headers: cabeceras(true, { "Content-Type": "application/json" }),
      body: JSON.stringify({ message: "Agregar foto", content: Seguridad.aB64(cifrada), branch: GITHUB.rama })
    });
    if (!r.ok) {
      const e = errorEscritura(r);
      if (e.codigo === "conflicto") throw error("No se pudo guardar la foto. Inténtalo otra vez.", "otro");
      throw e;
    }

    // 2) la lista (si falla, se intenta quitar la foto para no dejarla huérfana)
    try {
      await modificarLista((memorias) => {
        memorias.push({ id, fecha, nota, foto: ruta, tipo: foto.type || "image/webp", creado: Date.now(), adorno: extra.adorno, giro: extra.giro, escala: extra.escala });
        return memorias;
      }, "Agregar memoria");
    } catch (e) {
      await borrarArchivo(ruta);
      throw e;
    }
  }

  // Baja una foto cifrada, la abre y devuelve una dirección temporal para mostrarla
  const cacheFotos = new Map();     // id -> Promise<url>
  function cargarFoto(m) {
    if (fotosLocales.has(m.id)) return Promise.resolve(fotosLocales.get(m.id));
    if (cacheFotos.has(m.id)) return cacheFotos.get(m.id);
    const k = exigirLlave();
    const url = RAW + m.foto.split("/").map(encodeURIComponent).join("/");
    const p = (async () => {
      let ultimo;
      for (let i = 0; i < 7; i++) {
        try {
          const r = await fetch(url, { cache: "no-store" });
          if (r.ok) {
            const claro = await Seguridad.descifrarBytes(k, new Uint8Array(await r.arrayBuffer()));
            return URL.createObjectURL(new Blob([claro], { type: m.tipo || "image/webp" }));
          }
          ultimo = error("Foto no disponible todavía.", "foto");
        } catch (e) { ultimo = e; if (e.codigo === "llave") break; }
        await new Promise((ok) => setTimeout(ok, 4000));
      }
      throw ultimo || error("No se pudo cargar la foto.", "foto");
    })();
    cacheFotos.set(m.id, p);
    p.catch(() => cacheFotos.delete(m.id));
    return p;
  }

  const remoto = {
    async iniciar() { /* nada que preparar */ },

    async listar() {
      api.errorLectura = false;
      let lista = [];
      try {
        lista = await leerLista();
      } catch (e) {
        if (e.codigo === "llave") throw e;      // la página decide: pedir contraseña de nuevo
        api.errorLectura = true;
      }
      const ids = new Set(lista.map((m) => m.id));
      const enSubida = pendientes.filter((p) => !ids.has(p.id)).map((p) => ({
        id: p.id, fecha: p.fecha, nota: p.nota, creado: p.creado, url: p.url, pendiente: true,
        adorno: p.adorno, giro: p.giro, escala: p.escala
      }));
      return enSubida.concat(lista.map((m) => ({
        id: m.id,
        fecha: m.fecha,
        nota: m.nota || "",
        creado: m.creado || 0,
        adorno: m.adorno, giro: m.giro, escala: m.escala,
        url: fotosLocales.get(m.id) || null,
        cargar: () => cargarFoto(m)
      })));
    },

    // Devuelve el id AL INSTANTE: la foto se ve enseguida (copia local) y se sube por detrás.
    // Al terminar, o si falla, se llama a Almacen.alCambiar(error | null).
    async agregar({ fecha, nota, foto, adorno, giro, escala }) {
      if (!leerToken()) throw error("Pega el token de GitHub para poder subir fotos.", "token");
      exigirLlave();

      const id = nuevoId();
      const url = URL.createObjectURL(foto);
      fotosLocales.set(id, url);
      const extra = { adorno, giro, escala };
      pendientes.push({ id, fecha, nota: nota || "", creado: Date.now(), url, adorno, giro, escala });
      window.addEventListener("beforeunload", avisarAntesDeSalir);

      subir(id, fecha, nota || "", foto, extra).then(
        () => { terminarPendiente(id); if (api.alCambiar) api.alCambiar(null); },
        (e) => {
          terminarPendiente(id);
          fotosLocales.delete(id);
          URL.revokeObjectURL(url);
          if (api.alCambiar) api.alCambiar(e);
        }
      );
      return id;
    },

    async eliminar(id) {
      let ruta = null;
      await modificarLista((memorias) => {
        const m = memorias.find((x) => x.id === id);
        ruta = m ? m.foto : null;
        return memorias.filter((x) => x.id !== id);
      }, "Quitar memoria");
      if (ruta) await borrarArchivo(ruta);
      const u = fotosLocales.get(id);
      if (u) { URL.revokeObjectURL(u); fotosLocales.delete(id); }
      cacheFotos.delete(id);
    }
  };

  /* ---- Llaves y puesta en marcha (solo modo GitHub) ---- */
  const RUTA_LLAVES = "data/llaves.json";

  async function leerLlaves() { return modoGithub ? await leerJSON(RUTA_LLAVES) : null; }

  async function guardarLlaves(llaves) {
    for (let i = 0; i < 4; i++) {
      const { sha } = await leerConSha(RUTA_LLAVES);
      try {
        await escribirArchivo(RUTA_LLAVES, JSON.stringify(llaves, null, 2) + "\n", sha, "Actualizar llaves");
        return;
      } catch (e) {
        if (e.codigo !== "conflicto") throw e;
        await new Promise((ok) => setTimeout(ok, 400 * (i + 1)));
      }
    }
    throw error("No se pudieron guardar las llaves. Inténtalo otra vez.", "conflicto");
  }

  // Crea la lista cifrada vacía (reemplaza cualquier lista vieja)
  async function sembrar() {
    const { sha } = await leerConSha(RUTA_JSON);
    await escribirArchivo(RUTA_JSON, await cerrarLista([]), sha, "Crear galería");
  }

  /* ===================================================
     API PÚBLICA
     =================================================== */
  const motor = modoGithub ? remoto : local;

  api.iniciar = () => motor.iniciar();
  api.listar = () => motor.listar();
  api.agregar = (datos) => motor.agregar(datos);
  api.eliminar = (id) => motor.eliminar(id);

  // Cifrado (solo tiene efecto en modo GitHub)
  api.usarLlave = (k) => { maestra = k; };
  api.llaveMaestra = () => maestra;
  api.leerLlaves = leerLlaves;
  api.guardarLlaves = guardarLlaves;
  api.sembrar = sembrar;

  api.tieneToken = () => !!leerToken();
  api.necesitaToken = () => modoGithub && !leerToken();
  api.guardarToken = function (texto) {
    try { localStorage.setItem(CLAVE_TOKEN, String(texto || "").trim()); } catch (e) { /* sin memoria */ }
  };
  api.olvidarToken = function () {
    try { localStorage.removeItem(CLAVE_TOKEN); } catch (e) { /* nada */ }
  };

  // En modo local siempre; en GitHub solo si este dispositivo tiene el token
  Object.defineProperty(api, "puedeEliminar", {
    get() { return !modoGithub || !!leerToken(); }
  });

  return api;
})();
