/* =====================================================
   SEGURIDAD · cifrado real (Web Crypto, en el navegador)
   -----------------------------------------------------
   Las fotos, las notas y las fechas se cifran con una LLAVE MAESTRA
   al azar (AES-256-GCM) ANTES de subirse a GitHub. En el repositorio
   solo hay datos ilegibles. La llave maestra nunca se sube tal cual:
   se guarda "envuelta" en data/llaves.json, una vez por cada PUERTA:

     1. padres ........... contraseña de los padres (uso diario)
     2. visitantes ....... contraseña que los padres dan a familiares
                           y amigos (solo ven; no tienen el token para escribir)
     3. recuperación ..... clave larga que se muestra una sola vez al crear
                           la galería (24 símbolos). La guardan los padres
                           y/o el amigo secreto.
     4. administrador .... llave de emergencia, solo del amigo secreto.
                           Se crea con admin-llave.html. Dentro de la página
                           solo va la parte PÚBLICA (ADMIN_PUBLICA, abajo);
                           la parte secreta (52 símbolos) NUNCA se sube.

   Olvidó la contraseña: con la puerta 3 o 4 se abre la llave maestra y se
   cambia SOLO la envoltura de la contraseña de los padres. Las fotos no se
   vuelven a cifrar y la clave de recuperación sigue siendo la misma.

   Las contraseñas se convierten en llave con PBKDF2-SHA256 (600 000 vueltas),
   lo que hace lento adivinarlas. AUN ASÍ: como el repositorio es público,
   la seguridad depende de que las contraseñas sean LARGAS y no obvias.

   ADVERTENCIAS
   - Si se pierden la contraseña, la clave de recuperación Y la llave del
     administrador, las fotos NO se pueden recuperar. Nadie puede.
   - Lo que sigue visible en GitHub: cuántos archivos hay, su tamaño y
     cuándo se subieron.
   ===================================================== */

window.Seguridad = (function () {
  "use strict";

  // 32 símbolos sin I, O, 0 ni 1 para no confundirlos (32 = 2^5, sin sesgo)
  const ALFABETO = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const ITERACIONES = 600000;

  // Parte PÚBLICA de la llave del administrador. La genera admin-llave.html.
  // Ejemplo: { "kty": "EC", "crv": "P-256", "x": "...", "y": "..." }
  // Si queda en null, la galería se crea SIN la puerta 4.
  const ADMIN_PUBLICA = {
    kty: "EC",
    crv: "P-256",
    x: "Y35KMg2rTWuEW5G5UtTxqMqXePbRdUixth9TVgO5caY",
    y: "p61cBqQKIknbNfNeYEm5F0ovUqyfv74A06EQ4k_JYxY",
  };

  const enc = new TextEncoder();
  const dec = new TextDecoder();
  const subtle = () => crypto.subtle;

  function fallo(texto, codigo) {
    const e = new Error(texto);
    e.codigo = codigo;
    return e;
  }

  /* ---------- Utilidades ---------- */
  function aB64(bytes) {
    bytes = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    let bin = "";
    for (let i = 0; i < bytes.length; i += 0x8000)
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }
  function deB64(txt) {
    const bin = atob(String(txt).replace(/\s/g, ""));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }
  function aleatorio(n) {
    return crypto.getRandomValues(new Uint8Array(n));
  }

  // Bytes <-> texto con el alfabeto de 32 símbolos (5 bits por símbolo)
  function aSimbolos(bytes) {
    let bits = 0,
      acum = 0,
      salida = "";
    for (const b of bytes) {
      acum = (acum << 8) | b;
      bits += 8;
      while (bits >= 5) {
        salida += ALFABETO[(acum >> (bits - 5)) & 31];
        bits -= 5;
      }
      acum &= (1 << bits) - 1;
    }
    if (bits > 0) salida += ALFABETO[(acum << (5 - bits)) & 31];
    return salida;
  }
  function deSimbolos(txt, largo) {
    const bytes = new Uint8Array(largo);
    let bits = 0,
      acum = 0,
      k = 0;
    for (const c of txt) {
      const v = ALFABETO.indexOf(c);
      if (v < 0)
        throw fallo("La clave tiene caracteres que no son válidos.", "formato");
      acum = (acum << 5) | v;
      bits += 5;
      if (bits >= 8) {
        bytes[k++] = (acum >> (bits - 8)) & 255;
        bits -= 8;
        acum &= (1 << bits) - 1;
        if (k === largo) break;
      }
    }
    return bytes;
  }
  function agrupar(txt, n) {
    return txt.match(new RegExp(".{1," + n + "}", "g")).join("-");
  }
  function normalizarClave(txt) {
    return String(txt || "")
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "");
  }

  /* ---------- Reglas de contraseña ---------- */
  function reglasContrasena(pw, pw2, distintaDe) {
    pw = pw || "";
    pw2 = pw2 || "";
    const reglas = [
      { id: "largo", texto: "Mínimo 10 caracteres", cumple: pw.length >= 10 },
      {
        id: "mayuscula",
        texto: "Una letra mayúscula",
        cumple: /\p{Lu}/u.test(pw),
      },
      {
        id: "minuscula",
        texto: "Una letra minúscula",
        cumple: /\p{Ll}/u.test(pw),
      },
      { id: "numero", texto: "Un número", cumple: /\d/.test(pw) },
      {
        id: "igual",
        texto: "Las dos contraseñas coinciden",
        cumple: pw.length > 0 && pw === pw2,
      },
    ];
    if (typeof distintaDe === "string") {
      reglas.push({
        id: "distinta",
        texto: "Distinta a la de los padres",
        cumple: pw.length > 0 && pw !== distintaDe,
      });
    }
    return reglas;
  }

  /** Clave de recuperación al azar: 24 símbolos (120 bits) en grupos de 4. */
  function generarClaveRecuperacion() {
    return agrupar(aSimbolos(aleatorio(15)).slice(0, 24), 4);
  }

  /* ---------- Llaves a partir de textos ---------- */
  async function derivar(texto, sal, iteraciones) {
    const base = await subtle().importKey(
      "raw",
      enc.encode(String(texto).normalize("NFKC")),
      "PBKDF2",
      false,
      ["deriveKey"],
    );
    return subtle().deriveKey(
      { name: "PBKDF2", hash: "SHA-256", salt: sal, iterations: iteraciones },
      base,
      { name: "AES-GCM", length: 256 },
      false,
      ["wrapKey", "unwrapKey"],
    );
  }

  async function envolver(maestra, texto, iteraciones) {
    const sal = aleatorio(16),
      iv = aleatorio(12);
    const k = await derivar(texto, sal, iteraciones);
    const llave = await subtle().wrapKey("raw", maestra, k, {
      name: "AES-GCM",
      iv,
    });
    return { sal: aB64(sal), iv: aB64(iv), llave: aB64(llave) };
  }

  async function abrirEnvoltura(env, texto, iteraciones) {
    if (!env) throw fallo("Esta puerta no está disponible.", "sin-puerta");
    try {
      const k = await derivar(texto, deB64(env.sal), iteraciones);
      return await subtle().unwrapKey(
        "raw",
        deB64(env.llave),
        k,
        { name: "AES-GCM", iv: deB64(env.iv) },
        { name: "AES-GCM", length: 256 },
        true,
        ["encrypt", "decrypt"],
      );
    } catch (e) {
      throw fallo("Clave incorrecta.", "clave");
    }
  }

  /* ---------- Puerta 4: llave del administrador (curva elíptica) ---------- */
  const CURVA = { name: "ECDH", namedCurve: "P-256" };
  const bufB64u = (b) =>
    aB64(b).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const b64uBuf = (t) =>
    deB64(
      t.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((t.length + 3) % 4),
    );

  /** Crea un par de llaves de administrador. publica va en ADMIN_PUBLICA; secreta se guarda aparte. */
  async function generarLlaveAdmin() {
    const par = await subtle().generateKey(CURVA, true, ["deriveKey"]);
    const jwk = await subtle().exportKey("jwk", par.privateKey);
    const publica = { kty: "EC", crv: "P-256", x: jwk.x, y: jwk.y };
    const secreta = agrupar(aSimbolos(b64uBuf(jwk.d)).slice(0, 52), 4);
    return { publica, secreta };
  }

  async function envolverAdmin(maestra, publicaJwk) {
    const pub = await subtle().importKey(
      "jwk",
      Object.assign({ ext: true }, publicaJwk),
      CURVA,
      false,
      [],
    );
    const efimera = await subtle().generateKey(CURVA, true, ["deriveKey"]);
    const k = await subtle().deriveKey(
      { name: "ECDH", public: pub },
      efimera.privateKey,
      { name: "AES-GCM", length: 256 },
      false,
      ["wrapKey", "unwrapKey"],
    );
    const iv = aleatorio(12);
    const llave = await subtle().wrapKey("raw", maestra, k, {
      name: "AES-GCM",
      iv,
    });
    const ef = await subtle().exportKey("jwk", efimera.publicKey);
    return { x: ef.x, y: ef.y, iv: aB64(iv), llave: aB64(llave) };
  }

  async function abrirAdmin(env, secretaNormalizada, publicaJwk) {
    if (!env || !publicaJwk)
      throw fallo("Esta puerta no está disponible.", "sin-puerta");
    try {
      const d = bufB64u(deSimbolos(secretaNormalizada, 32));
      const priv = await subtle().importKey(
        "jwk",
        Object.assign({ ext: true, d }, publicaJwk),
        CURVA,
        false,
        ["deriveKey"],
      );
      const ef = await subtle().importKey(
        "jwk",
        { kty: "EC", crv: "P-256", x: env.x, y: env.y, ext: true },
        CURVA,
        false,
        [],
      );
      const k = await subtle().deriveKey(
        { name: "ECDH", public: ef },
        priv,
        { name: "AES-GCM", length: 256 },
        false,
        ["wrapKey", "unwrapKey"],
      );
      return await subtle().unwrapKey(
        "raw",
        deB64(env.llave),
        k,
        { name: "AES-GCM", iv: deB64(env.iv) },
        { name: "AES-GCM", length: 256 },
        true,
        ["encrypt", "decrypt"],
      );
    } catch (e) {
      throw fallo("Clave incorrecta.", "clave");
    }
  }

  /* ---------- Crear y abrir la galería ---------- */
  /** Crea la llave maestra y las envolturas. padres: texto. visitantes: texto o null. */
  async function crearLlaves({ padres, visitantes, adminPublica }) {
    const maestra = await subtle().generateKey(
      { name: "AES-GCM", length: 256 },
      true,
      ["encrypt", "decrypt"],
    );
    const recuperacion = generarClaveRecuperacion();
    const pub = adminPublica === undefined ? ADMIN_PUBLICA : adminPublica;
    const llaves = {
      version: 1,
      kdf: { nombre: "PBKDF2", hash: "SHA-256", iteraciones: ITERACIONES },
      padres: await envolver(maestra, padres, ITERACIONES),
      visitantes: visitantes
        ? await envolver(maestra, visitantes, ITERACIONES)
        : null,
      recuperacion: await envolver(
        maestra,
        normalizarClave(recuperacion),
        ITERACIONES,
      ),
      admin: pub ? await envolverAdmin(maestra, pub) : null,
    };
    return { llaves, maestra, recuperacion };
  }

  const vueltas = (llaves) =>
    (llaves && llaves.kdf && llaves.kdf.iteraciones) || ITERACIONES;
  const abrirPadres = (llaves, texto) =>
    abrirEnvoltura(llaves.padres, texto, vueltas(llaves));
  const abrirVisitantes = (llaves, texto) =>
    abrirEnvoltura(llaves.visitantes, texto, vueltas(llaves));

  /** Abre con la clave de recuperación (24 símbolos) o con la llave de emergencia (52). */
  async function abrirRecuperacion(llaves, texto) {
    const n = normalizarClave(texto);
    if (n.length === 24)
      return abrirEnvoltura(llaves.recuperacion, n, vueltas(llaves));
    if (n.length === 52) return abrirAdmin(llaves.admin, n, ADMIN_PUBLICA);
    throw fallo("La clave no tiene el largo correcto.", "formato");
  }

  /** Devuelve las llaves con otra contraseña de padres (lo demás queda igual). */
  async function cambiarPadres(llaves, maestra, nueva) {
    return Object.assign({}, llaves, {
      padres: await envolver(maestra, nueva, vueltas(llaves)),
    });
  }
  /** Pone, cambia o quita (null) la contraseña de visitantes. */
  async function ponerVisitantes(llaves, maestra, nueva) {
    return Object.assign({}, llaves, {
      visitantes: nueva
        ? await envolver(maestra, nueva, vueltas(llaves))
        : null,
    });
  }

  /* ---------- Cifrar y descifrar datos ---------- */
  async function cifrarBytes(maestra, bytes) {
    // devuelve iv (12) + datos cifrados
    const iv = aleatorio(12);
    const c = new Uint8Array(
      await subtle().encrypt({ name: "AES-GCM", iv }, maestra, bytes),
    );
    const salida = new Uint8Array(12 + c.length);
    salida.set(iv);
    salida.set(c, 12);
    return salida;
  }
  async function descifrarBytes(maestra, bytes) {
    bytes = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    try {
      return new Uint8Array(
        await subtle().decrypt(
          { name: "AES-GCM", iv: bytes.slice(0, 12) },
          maestra,
          bytes.slice(12),
        ),
      );
    } catch (e) {
      throw fallo("No se pudo abrir el contenido con esta llave.", "llave");
    }
  }
  async function cifrarTexto(maestra, texto) {
    return aB64(await cifrarBytes(maestra, enc.encode(texto)));
  }
  async function descifrarTexto(maestra, b64) {
    return dec.decode(await descifrarBytes(maestra, deB64(b64)));
  }

  /* ---------- Llavero del dispositivo (para no pedir la contraseña cada vez) ---------- */
  // Se guarda la llave maestra en este navegador (IndexedDB). Quien tenga acceso al
  // dispositivo desbloqueado podría verla: es lo mismo que "recordar contraseña".
  function abrirLlavero() {
    return new Promise((ok, mal) => {
      if (!window.indexedDB) {
        mal(new Error("Sin IndexedDB"));
        return;
      }
      const r = indexedDB.open("galeria-llavero", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("k");
      r.onsuccess = () => ok(r.result);
      r.onerror = () => mal(r.error);
    });
  }
  async function guardarEnDispositivo(llave, rol) {
    try {
      const bd = await abrirLlavero();
      await new Promise((ok, mal) => {
        const tx = bd.transaction("k", "readwrite");
        tx.objectStore("k").put({ llave, rol }, "actual");
        tx.oncomplete = ok;
        tx.onerror = () => mal(tx.error);
      });
    } catch (e) {
      /* sin almacenamiento: tendrá que escribir la contraseña cada vez */
    }
  }
  async function cargarDelDispositivo() {
    try {
      const bd = await abrirLlavero();
      return await new Promise((ok, mal) => {
        const q = bd.transaction("k").objectStore("k").get("actual");
        q.onsuccess = () => ok(q.result || null);
        q.onerror = () => mal(q.error);
      });
    } catch (e) {
      return null;
    }
  }
  async function olvidarDelDispositivo() {
    try {
      const bd = await abrirLlavero();
      await new Promise((ok) => {
        const tx = bd.transaction("k", "readwrite");
        tx.objectStore("k").delete("actual");
        tx.oncomplete = ok;
        tx.onerror = ok;
      });
    } catch (e) {
      /* nada */
    }
  }

  return {
    reglasContrasena,
    generarClaveRecuperacion,
    generarLlaveAdmin,
    crearLlaves,
    abrirPadres,
    abrirVisitantes,
    abrirRecuperacion,
    cambiarPadres,
    ponerVisitantes,
    cifrarBytes,
    descifrarBytes,
    cifrarTexto,
    descifrarTexto,
    guardarEnDispositivo,
    cargarDelDispositivo,
    olvidarDelDispositivo,
    aB64,
    deB64,
    ITERACIONES,
    get adminDisponible() {
      return !!ADMIN_PUBLICA;
    },
  };
})();
