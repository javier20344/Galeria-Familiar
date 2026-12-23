/* =====================================================
   FOTOS · validar y reducir antes de guardar
   -----------------------------------------------------
   - Solo fotos JPG, PNG o WebP, de hasta 20 MB (las del celular).
   - Se reducen en el navegador a un máximo de 1600 px por lado y
     se guardan en WebP (o JPG si el navegador no sabe WebP),
     buscando unos 300-500 KB y nunca más de ~800 KB.
   - Se respeta la orientación de la foto (vertical u horizontal).
   Nada de videos ni GIF.
   ===================================================== */

const Fotos = (function () {
  "use strict";

  const TIPOS = ["image/jpeg", "image/png", "image/webp"];
  const MAX_ENTRADA = 20 * 1024 * 1024;   // 20 MB
  const MAX_LADO = 1600;                  // píxeles
  const TOPE = 800 * 1024;                // 800 KB

  /** Devuelve un texto de error, o "" si el archivo sirve. */
  function validar(archivo) {
    if (!archivo) return "Elige una foto.";
    if (!TIPOS.includes(archivo.type)) return "Solo se aceptan fotos JPG, PNG o WebP.";
    if (archivo.size > MAX_ENTRADA) return "La foto pesa más de 20 MB. Elige una más liviana.";
    return "";
  }

  function aBlob(lienzo, tipo, calidad) {
    return new Promise((ok) => lienzo.toBlob(ok, tipo, calidad));
  }

  async function abrirImagen(archivo) {
    try { return await createImageBitmap(archivo, { imageOrientation: "from-image" }); } catch (e) { /* sigue */ }
    try { return await createImageBitmap(archivo); } catch (e) { /* sigue */ }
    throw new Error("No pude leer esa foto. Prueba con otra.");
  }

  /** Devuelve un Blob reducido. */
  async function reducir(archivo) {
    const imagen = await abrirImagen(archivo);
    const escala = Math.min(1, MAX_LADO / Math.max(imagen.width, imagen.height));
    const ancho = Math.max(1, Math.round(imagen.width * escala));
    const alto = Math.max(1, Math.round(imagen.height * escala));

    const lienzo = document.createElement("canvas");
    lienzo.width = ancho;
    lienzo.height = alto;
    const ctx = lienzo.getContext("2d");
    ctx.fillStyle = "#ffffff";               // fondo para PNG con transparencia
    ctx.fillRect(0, 0, ancho, alto);
    ctx.drawImage(imagen, 0, 0, ancho, alto);
    if (imagen.close) imagen.close();

    let tipo = "image/webp";
    let calidad = 0.82;
    let blob = await aBlob(lienzo, tipo, calidad);
    if (!blob || blob.type !== "image/webp") {   // navegador sin WebP: usa JPG
      tipo = "image/jpeg";
      blob = await aBlob(lienzo, tipo, calidad);
    }
    while (blob && blob.size > TOPE && calidad > 0.5) {
      calidad = Math.round((calidad - 0.1) * 100) / 100;
      blob = await aBlob(lienzo, tipo, calidad);
    }
    if (!blob) throw new Error("No pude preparar la foto. Prueba con otra.");
    return blob;
  }

  return { validar, reducir, TIPOS, MAX_ENTRADA };
})();
