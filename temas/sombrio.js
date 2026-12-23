Tema("sombrio", {
  nombre: "Sombrío",

  colores: {
    fondo:   "#0b090c",
    panel:   "rgba(24, 18, 23, 0.86)",
    borde:   "rgba(170, 50, 62, 0.28)",
    acento:  "#c4485a",
    acento2: "#a99abb",
    texto:   "#ede6e8",
    suave:   "#918690",
  },

  fondo:
    "radial-gradient(ellipse at 50% -15%, rgba(150,20,40,.38), transparent 55%)," +
    "radial-gradient(circle at 100% 40%, rgba(80,30,90,.18), transparent 40%)," +
    "radial-gradient(ellipse at 50% 110%, rgba(0,0,0,.85), transparent 60%)," +
    "linear-gradient(180deg, #171015 0%, #0b090c 55%, #050405 100%)",

  adornos: [
    { tipo: "espinas",    pos: "arriba-derecha",  tamano: 170, opacidad: 0.22, asomar: 0.12 },
    { tipo: "murcielago", pos: "arriba-derecha",  tamano: 46,  opacidad: 0.5, asomar: 0, arriba: 74,  derecha: 92, rotar: -12 },
    { tipo: "murcielago", pos: "arriba-derecha",  tamano: 30,  opacidad: 0.4, asomar: 0, arriba: 120, derecha: 40, rotar: 10 },
    { tipo: "murcielago", pos: "arriba-derecha",  tamano: 22,  opacidad: 0.3, asomar: 0, arriba: 40,  derecha: 150, rotar: -4 },
    { tipo: "espinas",    pos: "abajo-izquierda", tamano: 190, opacidad: 0.12, asomar: 0.1, rotar: 180 },
    { tipo: "esquina",    pos: "abajo-derecha",   tamano: 64,  opacidad: 0.3 },
  ],
});
