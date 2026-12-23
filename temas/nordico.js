Tema("nordico", {
  nombre: "Nórdico",

  colores: {
    fondo:   "#0d151c",
    panel:   "rgba(24, 37, 48, 0.84)",
    borde:   "rgba(170, 200, 220, 0.24)",
    acento:  "#bcd6e6",
    acento2: "#e3a65a",
    texto:   "#eef3f6",
    suave:   "#93a7b5",
  },

  fondo:
    "radial-gradient(circle at 85% 0%, rgba(188,214,230,.18), transparent 40%)," +
    "radial-gradient(circle at 0% 80%, rgba(227,166,90,.10), transparent 45%)," +
    "linear-gradient(180deg, #17242f 0%, #0d151c 60%, #081016 100%)",

  adornos: [
    { tipo: "runa",    pos: "arriba-derecha",  tamano: 180, opacidad: 0.18, girar: true, velocidad: 140 },
    { tipo: "copo",    pos: "izquierda",       tamano: 120, opacidad: 0.08 },
    { tipo: "esquina", pos: "abajo-izquierda", tamano: 70,  opacidad: 0.35 },
    { tipo: "esquina", pos: "abajo-derecha",   tamano: 70,  opacidad: 0.35 },
  ],
});
