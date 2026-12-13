/* =====================================================
   ALMACÉN · dónde viven las memorias
   -----------------------------------------------------
   Es el ÚNICO archivo que sabe dónde se guardan los datos.
   El resto de la página solo usa estas funciones:

     Almacen.iniciar()            -> prepara el almacén
     Almacen.listar()             -> [{ id, fecha, nota, url }]   (fecha: "AAAA-MM-DD")
     Almacen.agregar({fecha, nota, foto})  -> id   (foto: Blob ya reducido)
     Almacen.eliminar(id)
     Almacen.puedeEliminar        -> true / false
     Almacen.persistente          -> false si el navegador no deja guardar

   AHORA (prototipo): se guarda en este dispositivo, dentro del
   navegador (IndexedDB). Nada sale a internet. Cada celular o
   navegador ve solo lo que agregó él mismo.

   FUTURO (GitHub): bastará con reemplazar el contenido de este
   archivo manteniendo las mismas funciones:
     - listar():  leer data/recuerdos.json del propio sitio (lo ve
                  cualquiera, sin token).
     - agregar(): con el token guardado en el dispositivo, subir la
                  foto a  fotos/AAAA/  y actualizar recuerdos.json
                  con la API de GitHub (PUT /repos/{dueño}/{repo}/contents/{ruta}).
     - puedeEliminar: true solo si hay token.
     - Antes de subir fotos reales, cifrar (ver js/seguridad.js).
     - Si el repositorio se llena: una lista de repositorios y leer
       de todos (ver comentario en js/app.js).
   ===================================================== */

const Almacen = (function () {
  "use strict";

  const NOMBRE_BD = "galeria-familiar";
  const TIENDA = "memorias";

  let bd = null;
  let enMemoria = [];          // respaldo si el navegador no deja usar IndexedDB
  let urls = [];               // direcciones temporales de las fotos mostradas

  const api = { persistente: true, puedeEliminar: true };

  function nuevoId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  }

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

  api.iniciar = async function () {
    try {
      bd = await abrirBD();
      api.persistente = true;
    } catch (e) {
      bd = null;
      api.persistente = false;   // se usa la memoria de esta pestaña
    }
  };

  api.listar = async function () {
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
      return { id: r.id, fecha: r.fecha, nota: r.nota, creado: r.creado, url };
    });

    // Las direcciones de la lista anterior ya no se necesitan
    setTimeout(() => anteriores.forEach((u) => URL.revokeObjectURL(u)), 2000);
    return lista;
  };

  api.agregar = async function ({ fecha, nota, foto }) {
    const registro = { id: nuevoId(), fecha, nota: nota || "", foto, creado: Date.now() };
    if (bd) {
      const tx = bd.transaction(TIENDA, "readwrite");
      tx.objectStore(TIENDA).put(registro);
      await terminar(tx);
    } else {
      enMemoria.push(registro);
    }
    return registro.id;
  };

  api.eliminar = async function (id) {
    if (bd) {
      const tx = bd.transaction(TIENDA, "readwrite");
      tx.objectStore(TIENDA).delete(id);
      await terminar(tx);
    } else {
      enMemoria = enMemoria.filter((r) => r.id !== id);
    }
  };

  return api;
})();
