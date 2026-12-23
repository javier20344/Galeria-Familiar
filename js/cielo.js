/* =====================================================
   CIELO · módulo aparte
   De día (6:00 a 18:00 según la hora del dispositivo):
   sol y nubes. De noche: luna y estrellas.
   Independiente del tema crema/oscuro.

   Para probar sin esperar la hora, agrega a la dirección:
     ?cielo=dia     o     ?cielo=noche
   ===================================================== */
(function () {
  "use strict";

  // [x en %, y en %, tamaño en px] de cada estrella
  const ESTRELLAS = [
    [8, 12, 14], [16, 30, 10], [26, 8, 12], [34, 22, 9], [44, 14, 13], [52, 34, 9],
    [61, 9, 11], [70, 26, 14], [79, 15, 10], [86, 38, 9], [93, 10, 12], [12, 46, 9],
    [38, 44, 10], [66, 48, 9], [88, 54, 11], [4, 26, 9]
  ];

  // [altura, ancho, duración, retraso, posición fija si reduce movimiento]
  const NUBES = [
    ["14vh", "clamp(100px, 15vw, 190px)", "150s", "-30s", "10vw"],
    ["30vh", "clamp(80px, 11vw, 140px)",  "210s", "-120s", "52vw"],
    ["46vh", "clamp(110px, 17vw, 210px)", "120s", "-70s",  "78vw"]
  ];

  const cielo = document.createElement("div");
  cielo.id = "cielo";
  cielo.className = "cielo";
  cielo.setAttribute("aria-hidden", "true");

  let rayos = "";
  for (let k = 0; k < 12; k++) {
    rayos += `<line x1="60" y1="18" x2="60" y2="10" transform="rotate(${k * 30} 60 60)"/>`;
  }

  const nubes = NUBES.map(([arriba, ancho, dur, ret, est]) => `
    <svg class="nube" viewBox="0 0 120 60" style="--arriba:${arriba};--w:${ancho};--dur:${dur};--ret:${ret};--est:${est}">
      <circle cx="35" cy="38" r="16"/><circle cx="58" cy="28" r="22"/><circle cx="84" cy="36" r="17"/>
      <rect x="19" y="38" width="82" height="16" rx="8"/>
    </svg>`).join("");

  const estrellas = ESTRELLAS.map(([x, y, s], i) => `
    <svg class="estrella" style="--x:${x}%;--y:${y}%;--s:${s}px;--d:${3.2 + (i % 4)}s;--r:-${(i * 0.7).toFixed(1)}s"><use href="#i-spark"/></svg>`).join("");

  cielo.innerHTML = `
    <div class="capa capa-dia">
      <svg class="sol" viewBox="0 0 120 120">
        <defs>
          <radialGradient id="cielo-halo">
            <stop offset="0" stop-color="#f6d78c" stop-opacity=".55"/>
            <stop offset="1" stop-color="#f6d78c" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <circle class="halo" cx="60" cy="60" r="58"/>
        <g class="rayos" stroke-width="3" stroke-linecap="round" fill="none">${rayos}</g>
        <circle class="nucleo" cx="60" cy="60" r="22"/>
      </svg>
      ${nubes}
    </div>
    <div class="capa capa-noche">
      <svg class="luna" viewBox="0 0 100 100">
        <defs>
          <mask id="cielo-mascara">
            <rect width="100" height="100" fill="#fff"/>
            <circle cx="68" cy="40" r="30" fill="#000"/>
          </mask>
        </defs>
        <circle cx="46" cy="52" r="34" mask="url(#cielo-mascara)"/>
      </svg>
      ${estrellas}
    </div>`;

  document.body.prepend(cielo);

  function modoActual() {
    const forzado = new URLSearchParams(location.search).get("cielo");
    if (forzado === "dia" || forzado === "noche") return forzado;
    const hora = new Date().getHours();
    return hora >= 6 && hora < 18 ? "dia" : "noche";
  }

  function aplicar() { cielo.dataset.modo = modoActual(); }

  aplicar();
  setInterval(aplicar, 60000); // revisa cada minuto: amanece y anochece solo
})();
