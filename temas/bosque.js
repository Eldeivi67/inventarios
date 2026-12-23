Tema("bosque", {
  nombre: "Bosque",

  colores: {
    fondo:   "#0e1a12",
    panel:   "rgba(24, 41, 29, 0.82)",
    borde:   "rgba(160, 205, 120, 0.26)",
    acento:  "#acd67c",
    acento2: "#e9c972",
    texto:   "#eef5e8",
    suave:   "#a0b69b",
  },

  fondo:
    "radial-gradient(circle at 90% 5%, rgba(233,201,114,.16), transparent 38%)," +
    "radial-gradient(circle at 5% 60%, rgba(120,190,90,.14), transparent 45%)," +
    "linear-gradient(180deg, #16281b 0%, #0e1a12 60%, #08110b 100%)",

  adornos: [
    { tipo: "hoja",    pos: "arriba-derecha", tamano: 120, opacidad: 0.22, rotar: 35 },
    { tipo: "hoja",    pos: "arriba-derecha", tamano: 80,  opacidad: 0.16, rotar: -20, arriba: 70, derecha: 70 },
    { tipo: "hoja",    pos: "abajo-izquierda", tamano: 140, opacidad: 0.1, rotar: 200 },
    { tipo: "esquina", pos: "abajo-derecha", tamano: 64, opacidad: 0.3 },
  ],
});
