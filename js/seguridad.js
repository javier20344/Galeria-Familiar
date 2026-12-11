/* =====================================================
   SEGURIDAD · módulo aparte (PROTOTIPO: solo visual)
   -----------------------------------------------------
   Hoy NO cifra nada ni guarda contraseñas: solo ofrece
   dos ayudas para la pantalla de "crear contraseña":
     - reglasContrasena(): qué reglas cumple una contraseña
     - generarClaveRecuperacion(): una clave larga y al azar

   PLAN PARA LA VERSIÓN FINAL (cifrado real, va al último)
   Las fotos y notas se cifran con una LLAVE MAESTRA al azar.
   Esa llave se guarda protegida TRES veces:
     1. Contraseña .............. la de los papás, uso diario.
     2. Clave de recuperación ... se genera al crear la contraseña
                                  (la de esta pantalla). La maneja
                                  el amigo secreto.
     3. Llave de administrador .. solo la tiene el amigo secreto,
                                  nunca va dentro del repositorio.
                                  Idea: frase larga de ~6 palabras
                                  generada al azar, guardada en dos
                                  lugares distintos.
   Si olvidan la contraseña: con la puerta 2 o 3 se reinicia SOLO
   la envoltura de la contraseña (las fotos no se vuelven a
   cifrar) y la clave de recuperación sigue siendo la misma.

   PENDIENTES para ese momento:
     - Cifrar con la API Web Crypto (PBKDF2 o Argon2 + AES-GCM).
     - Simulacro: abrir las fotos con cada una de las 3 puertas
       ANTES de subir fotos reales.
     - Avisar a los papás de que existe una llave de emergencia.
     - Mantener una copia con git clone / git pull.
   ===================================================== */

/** window.Seguridad = (function () {
  "use strict";

  // 32 símbolos sin I ni O para no confundir con 1 ni 0 (32 = 2^5, sin sesgo)
  const ALFABETO = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

  /** Devuelve la lista de reglas y si cada una se cumple. 
  function reglasContrasena(pw, pw2) {
    pw = pw || "";
    pw2 = pw2 || "";
    return [
      { id: "largo",     texto: "Mínimo 8 caracteres",             cumple: pw.length >= 8 },
      { id: "mayuscula", texto: "Una letra mayúscula",             cumple: /\p{Lu}/u.test(pw) },
      { id: "minuscula", texto: "Una letra minúscula",             cumple: /\p{Ll}/u.test(pw) },
      { id: "numero",    texto: "Un número",                       cumple: /\d/.test(pw) },
      { id: "igual",     texto: "Las dos contraseñas coinciden",   cumple: pw.length > 0 && pw === pw2 }
    ];
  }

  /** Clave de recuperación al azar: 24 símbolos (120 bits) en grupos de 4.
  function generarClaveRecuperacion() {
    const bytes = new Uint8Array(24);
    crypto.getRandomValues(bytes);
    let clave = "";
    for (let i = 0; i < bytes.length; i++) {
      clave += ALFABETO[bytes[i] & 31];
      if ((i + 1) % 4 === 0 && i < bytes.length - 1) clave += "-";
    }
    return clave;
  }

  return { reglasContrasena, generarClaveRecuperacion };
})();*/
