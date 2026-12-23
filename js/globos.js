/* =====================================================
   GLOBOS · celebración al agregar la primera foto
   Globos.lanzar() suelta globos que suben por la pantalla unos segundos.
   No hace nada si la persona prefiere menos movimiento.
   ===================================================== */
window.Globos = (function () {
  "use strict";
  const COLORES = ["#8fa58a", "#efd59a", "#e3bba6", "#f7f0e3", "#d8a395"];

  function lanzar() {
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const capa = document.createElement("div");
    capa.className = "globos";
    capa.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 16; i++) {
      const g = document.createElement("span");
      g.className = "globo";
      g.style.setProperty("--x", (4 + Math.random() * 88).toFixed(1) + "%");
      g.style.setProperty("--c", COLORES[i % COLORES.length]);
      g.style.setProperty("--t", (5 + Math.random() * 3).toFixed(1) + "s");
      g.style.setProperty("--d", (Math.random() * 1.6).toFixed(2) + "s");
      g.style.setProperty("--s", (0.8 + Math.random() * 0.5).toFixed(2));
      g.style.setProperty("--o", ((Math.random() < 0.5 ? -1 : 1) * (14 + Math.random() * 26)).toFixed(0) + "px");
      capa.appendChild(g);
    }
    const texto = document.createElement("p");
    texto.className = "globos-texto";
    texto.textContent = "Empieza la historia";
    capa.appendChild(texto);
    document.body.appendChild(capa);
    setTimeout(() => capa.remove(), 9500);
  }
  return { lanzar };
})();
