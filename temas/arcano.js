Tema("arcano", {
  nombre: "Arcano",

  colores: {
    fondo:   "#120c24",
    panel:   "rgba(34, 22, 62, 0.8)",
    borde:   "rgba(178, 140, 255, 0.28)",
    acento:  "#c9a8ff",
    acento2: "#5fe0d6",
    texto:   "#f2edff",
    suave:   "#a99cc8",
  },

  fondo:
    "radial-gradient(circle at 80% 10%, rgba(140,90,255,.30), transparent 40%)," +
    "radial-gradient(circle at 10% 70%, rgba(60,200,200,.14), transparent 45%)," +
    "linear-gradient(180deg, #1c1238 0%, #120c24 60%, #0a0716 100%)",

  adornos: [
    { tipo: "circulo-arcano", pos: "arriba-derecha", tamano: 210, opacidad: 0.22, girar: true, velocidad: 120 },
    { tipo: "sello",          pos: "abajo-izquierda", tamano: 180, opacidad: 0.08, girar: "inverso", velocidad: 150, color: "#5fe0d6" },
    { tipo: "estrella",       pos: "izquierda", tamano: 24, opacidad: 0.5, asomar: 0, izquierda: 6 },
    { tipo: "estrella",       pos: "derecha", tamano: 18, opacidad: 0.45, asomar: 0, derecha: 26 },
    { tipo: "luna",           pos: "abajo-derecha", tamano: 70, opacidad: 0.14, asomar: 0, abajo: 30, derecha: 30, rotar: -20 },
  ],
});
