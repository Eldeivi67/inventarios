Tema("noche", {
  nombre: "Noche",

  colores: {
    fondo:   "#070b1a",
    panel:   "rgba(16, 24, 50, 0.78)",
    borde:   "rgba(170, 190, 255, 0.22)",
    acento:  "#e9ddb0",
    acento2: "#8fb4ff",
    texto:   "#eef1fb",
    suave:   "#98a3c4",
  },

  fondo:
    "radial-gradient(1.2px 1.2px at 22px 34px, rgba(255,255,255,.85), transparent) 0 0 / 130px 130px," +
    "radial-gradient(1px 1px at 90px 80px, rgba(255,255,255,.6), transparent) 0 0 / 170px 170px," +
    "radial-gradient(1.6px 1.6px at 140px 20px, rgba(220,230,255,.75), transparent) 0 0 / 230px 230px," +
    "radial-gradient(circle at 90% 6%, rgba(233,221,176,.22), transparent 32%)," +
    "radial-gradient(ellipse at 10% 100%, rgba(70,90,180,.22), transparent 55%)," +
    "linear-gradient(180deg, #0d1430 0%, #070b1a 55%, #04060f 100%)",

  adornos: [
    { tipo: "luna-llena",   pos: "arriba-derecha", tamano: 150, opacidad: 0.3, asomar: 0.28 },
    { tipo: "nube",         pos: "arriba-derecha", tamano: 120, opacidad: 0.1, asomar: 0, arriba: 70, derecha: 70, color: "#8fb4ff" },
    { tipo: "estrella",     pos: "arriba-derecha", tamano: 16,  opacidad: 0.7, asomar: 0, arriba: 140, derecha: 30 },
    { tipo: "estrella",     pos: "izquierda",      tamano: 12,  opacidad: 0.5, asomar: 0, izquierda: 10 },
    { tipo: "constelacion", pos: "abajo-izquierda", tamano: 170, opacidad: 0.18, asomar: 0, abajo: 20, izquierda: 10, color: "#8fb4ff" },
    { tipo: "luna",         pos: "abajo-derecha",  tamano: 70,  opacidad: 0.1, asomar: 0, abajo: 30, derecha: 30, rotar: -25 },
  ],
});
