(function () {
  "use strict";

  const registroPj = {};
  const registroTemas = {};
  let cargandoId = null;
  let errorCarga = null;

  window.Personaje = function (datos) {
    if (cargandoId) registroPj[cargandoId] = datos;
  };
  window.Tema = function (id, datos) {
    registroTemas[id] = datos;
  };

  window.addEventListener("error", (e) => {
    if (cargandoId && e.filename && /\/(personajes|temas)\//.test(e.filename)) {
      errorCarga = `${e.message} (línea ${e.lineno})`;
    }
  });

  function cargarScript(src) {
    return new Promise((ok, mal) => {
      const s = document.createElement("script");

      s.src = `${src}?v=${Date.now()}`;
      s.onload = () => { s.remove(); ok(); };
      s.onerror = () => { s.remove(); mal(new Error(`No se encontró el archivo ${src}`)); };
      document.head.appendChild(s);
    });
  }

  let cola = Promise.resolve();
  function enCola(fn) {
    const tarea = cola.then(fn);
    cola = tarea.catch(() => {});
    return tarea;
  }

  const clonar = (o) => JSON.parse(JSON.stringify(o));

  function cargarPersonaje(id) {
    return enCola(async () => {
      cargandoId = id;
      errorCarga = null;
      delete registroPj[id];
      try {
        await cargarScript(`personajes/${id}.js`);
      } finally {
        cargandoId = null;
      }
      if (!registroPj[id]) {
        throw new Error(errorCarga
          ? `Hay un error de escritura en personajes/${id}.js: ${errorCarga}. Suele ser una coma o unas comillas que faltan.`
          : `El archivo personajes/${id}.js no contiene Personaje({ ... }).`);
      }
      return clonar(registroPj[id]);
    });
  }

  function cargarTema(id) {
    return enCola(async () => {
      if (!registroTemas[id]) {
        cargandoId = "tema:" + id;
        errorCarga = null;
        try {
          await cargarScript(`temas/${id}.js`);
        } finally {
          cargandoId = null;
        }
      }
      if (!registroTemas[id]) {
        throw new Error(errorCarga
          ? `Hay un error en temas/${id}.js: ${errorCarga}`
          : `El archivo temas/${id}.js no contiene Tema("${id}", { ... }).`);
      }
      return clonar(registroTemas[id]);
    });
  }

  const modoAutor = (location.protocol === "file:" ||
    /^(localhost|127\.0\.0\.1|\[::1\])$|\.localhost$/.test(location.hostname)) &&
    !new URLSearchParams(location.search).has("publico");

  const temaPorDefecto = () => (window.CONFIG && window.CONFIG.temas && window.CONFIG.temas[0]) || "noche";

  async function cargarTemaSeguro(id) {
    const defecto = temaPorDefecto();
    try {
      return await cargarTema(id || defecto);
    } catch (err) {
      console.warn(err.message, `— se usa el tema ${defecto}.`);
      return id === defecto ? {} : cargarTema(defecto).catch(() => ({}));
    }
  }

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const normalizar = (s) => String(s ?? "")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

  function md(texto) {
    return esc(texto)
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/~~(.+?)~~/g, "<s>$1</s>")
      .replace(/\*([^*\n]+)\*/g, "<em>$1</em>")
      .replace(/\n/g, "<br>");
  }

  function esImagen(v) {
    const s = String(v || "").trim();
    return /^(https?:|data:image|\.{0,2}\/|img\/)/i.test(s) ||
      /\.(png|jpe?g|webp|gif|svg|avif)(\?.*)?$/i.test(s);
  }

  function cssFondo(v) {
    if (!v) return "none";
    if (esImagen(v)) {

      let url = String(v).trim();
      try { url = new URL(url, document.baseURI).href; } catch (e) {  }
      return `url("${url.replace(/["\\]/g, "\\$&")}") center / cover no-repeat`;
    }
    return v;
  }

  function pilaFuente(nombre, resto) {
    return nombre ? `"${String(nombre).replace(/["\\]/g, "")}", ${resto}` : resto;
  }

  const fuentesPedidas = new Set();
  const GENERICAS = /^(serif|sans-serif|monospace|cursive|fantasy|system-ui|georgia|arial|helvetica|verdana|times new roman)$/i;

  function cargarFuente(nombre) {
    if (!nombre || GENERICAS.test(nombre) || fuentesPedidas.has(nombre)) return;
    fuentesPedidas.add(nombre);
    const fam = encodeURIComponent(nombre).replace(/%20/g, "+");
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = `https://fonts.googleapis.com/css2?family=${fam}:wght@400;600;700&display=swap`;

    link.onerror = () => {
      link.onerror = null;
      link.href = `https://fonts.googleapis.com/css2?family=${fam}&display=swap`;
    };
    document.head.appendChild(link);
  }

  async function copiar(texto) {
    try {
      await navigator.clipboard.writeText(texto);
      return true;
    } catch {
      const t = document.createElement("textarea");
      t.value = texto;
      t.style.cssText = "position:fixed;opacity:0";
      document.body.appendChild(t);
      t.select();
      const ok = document.execCommand("copy");
      t.remove();
      return ok;
    }
  }

  const P = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const r2 = (n) => Math.round(n * 100) / 100;
  const pt = (r, a, lado = 0) =>
    `${r2(50 + r * Math.cos(a) + lado * Math.cos(a + Math.PI / 2))} ${r2(50 + r * Math.sin(a) + lado * Math.sin(a + Math.PI / 2))}`;
  const circulo = (r) => `M${50 + r} 50 A${r} ${r} 0 1 0 ${50 - r} 50 A${r} ${r} 0 1 0 ${50 + r} 50 Z`;
  const svgRelleno = (d) =>
    `<svg viewBox="0 0 100 100" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${d}"/></svg>`;
  const svgTrazo = (cuerpo, grosor = 1.4) =>
    `<svg viewBox="0 0 100 100" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="${grosor}" stroke-linecap="round" stroke-linejoin="round">${cuerpo}</svg>`;

  function svgEngranaje(dientes, ventanas) {
    const R = 48, r = 41, paso = (Math.PI * 2) / dientes;
    let d = "M" + P(dientes, (i) => {
      const a = i * paso - Math.PI / 2;
      return [pt(r, a), pt(R, a + paso * 0.14), pt(R, a + paso * 0.4), pt(r, a + paso * 0.54)].join(" L");
    }).join(" L") + " Z " + circulo(9);
    if (ventanas) {
      const w = (Math.PI * 2) / ventanas, hueco = w * 0.72, re = 33, ri = 17;
      for (let i = 0; i < ventanas; i++) {
        const a0 = i * w + (w - hueco) / 2, a1 = a0 + hueco;
        d += ` M${pt(re, a0)} A${re} ${re} 0 0 1 ${pt(re, a1)} L${pt(ri, a1)} A${ri} ${ri} 0 0 0 ${pt(ri, a0)} Z`;
      }
    } else {
      d += " " + circulo(31) + " " + circulo(27);
    }
    return svgRelleno(d);
  }

  function svgCirculoArcano(puntas) {
    const marcas = P(48, (i) => {
      const a = (i * Math.PI * 2) / 48;
      return `M${pt(43.5, a)} L${pt(i % 4 ? 45.5 : 47.5, a)}`;
    }).join(" ");
    const vert = P(puntas, (i) => pt(36, (i * Math.PI * 2) / puntas - Math.PI / 2));
    const salto = puntas % 2 ? Math.floor(puntas / 2) : 2;
    const estrella = P(puntas, (i) => `M${vert[i]} L${vert[(i + salto) % puntas]}`).join(" ");
    const nodos = vert.map((v) => {
      const [x, y] = v.split(" ");
      return `<circle cx="${x}" cy="${y}" r="2.4" fill="currentColor"/>`;
    }).join("");
    return svgTrazo(
      `<circle cx="50" cy="50" r="48.5"/><circle cx="50" cy="50" r="43"/><path d="${marcas}"/>` +
      `<circle cx="50" cy="50" r="36"/><path d="${estrella}"/><circle cx="50" cy="50" r="13"/>` +
      `<circle cx="50" cy="50" r="4" fill="currentColor"/>${nodos}`, 1.1);
  }

  function svgEstrella(puntas, interior) {
    const v = P(puntas * 2, (i) => pt(i % 2 ? interior : 48, (i * Math.PI) / puntas - Math.PI / 2));
    return svgRelleno(`M${v.join(" L")} Z`);
  }

  function svgRuna() {
    let d = circulo(9) + " " + circulo(48);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 - Math.PI / 2;
      d += ` M${pt(12, a)} L${pt(42, a)}`;
      if (i % 2) d += ` M${pt(32, a)} L${pt(42, a, 6)} M${pt(32, a)} L${pt(42, a, -6)}`;
      else d += ` M${pt(42, a, 6)} L${pt(42, a, -6)} M${pt(28, a, 4)} L${pt(28, a, -4)}`;
    }
    return svgTrazo(`<path d="${d}"/>`, 2.2);
  }

  function svgCopo() {
    let d = "";
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 - Math.PI / 2;
      d += ` M50 50 L${pt(46, a)}`;
      for (const r of [18, 32]) d += ` M${pt(r, a)} L${pt(r + 10, a, 8)} M${pt(r, a)} L${pt(r + 10, a, -8)}`;
    }
    return svgTrazo(`<path d="${d}"/><circle cx="50" cy="50" r="6"/>`, 2.6);
  }

  const ADORNOS = {
    engranaje: () => svgEngranaje(14, 0),
    "engranaje-fino": () => svgEngranaje(24, 6),
    "engranaje-radios": () => svgEngranaje(10, 4),
    "circulo-arcano": () => svgCirculoArcano(7),
    sello: () => svgCirculoArcano(5),
    estrella: () => svgEstrella(4, 11),
    "estrella-5": () => svgEstrella(5, 20),
    luna: () => svgRelleno("M60 8 A42 42 0 1 0 60 92 A52 52 0 0 1 60 8 Z"),
    hoja: () => svgTrazo(
      '<path d="M50 4 C82 24 86 66 50 96 C14 66 18 24 50 4 Z" fill="currentColor" fill-opacity=".22"/>' +
      '<path d="M50 12 V94 M50 34 L66 23 M50 50 L71 37 M50 66 L68 55 M50 34 L34 23 M50 50 L29 37 M50 66 L32 55"/>', 2),
    runa: svgRuna,
    copo: svgCopo,
    "luna-llena": () => svgRelleno(
      circulo(46) + " " + [[34, 34, 8], [63, 56, 11], [38, 68, 6], [66, 27, 5], [52, 42, 3.5]]
        .map(([x, y, r]) => `M${x + r} ${y} A${r} ${r} 0 1 0 ${x - r} ${y} A${r} ${r} 0 1 0 ${x + r} ${y} Z`).join(" ")),
    nube: () => svgRelleno("M24 72 C10 72 8 52 22 50 C22 34 42 28 50 40 C56 28 78 30 78 48 C92 48 94 72 78 72 Z"),
    constelacion: () => {
      const p = [[8, 74], [26, 56], [44, 62], [58, 38], [80, 30], [92, 10], [70, 62]];
      const lineas = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [3, 6]]
        .map(([a, b]) => `M${p[a].join(" ")} L${p[b].join(" ")}`).join(" ");
      const puntos = p.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${[2.6, 2, 3, 3.4, 2.4, 3, 2][i]}" fill="currentColor" stroke="none"/>`).join("");
      return svgTrazo(`<path d="${lineas}" stroke-dasharray="2 3"/>${puntos}`, 1);
    },
    murcielago: () => svgRelleno(
      "M50 40 L44 30 L42 41 C34 37 20 36 4 44 C13 47 17 54 18 62 C24 56 31 56 36 62 C39 57 44 57 46 64 L50 70 " +
      "L54 64 C56 57 61 57 64 62 C69 56 76 56 82 62 C83 54 87 47 96 44 C80 36 66 37 58 41 L56 30 Z"),
    espinas: () => svgTrazo(
      '<path d="M4 92 C22 80 30 58 48 50 S78 30 96 6" stroke-width="2.4"/>' +
      '<path fill="currentColor" stroke="none" d="M17 84 l-3-10 7 6z M31 69 l8-5-1 8z M44 52 l-4-9 8 4z M58 46 l8 3-6 5z M71 36 l-2-10 7 7z M84 22 l9 1-6 6z"/>' +
      '<path d="M30 70 C24 64 18 66 16 72 M62 44 C66 36 74 36 76 40" stroke-width="1.6"/>', 2),
    esquina: () => svgTrazo(
      '<path d="M4 72 V4 H72"/><path d="M11 56 V11 H56"/><path d="M11 11 L27 27"/><circle cx="31" cy="31" r="4.5"/>' +
      '<path d="M56 11 C66 11 69 20 63 23 C58 26 53 20 57 17"/><path d="M11 56 C11 66 20 69 23 63 C26 58 20 53 17 57"/>' +
      '<path d="M20 4 C26 12 36 12 42 4"/><path d="M4 20 C12 26 12 36 4 42"/>', 2),
  };
  const cacheAdornos = {};
  const svgAdorno = (tipo) => {
    const t = ADORNOS[tipo] ? tipo : "engranaje";
    return cacheAdornos[t] || (cacheAdornos[t] = ADORNOS[t]());
  };

  const POSICIONES = {
    "arriba-izquierda": ["top", "left"], "arriba-derecha": ["top", "right"],
    "abajo-izquierda": ["bottom", "left"], "abajo-derecha": ["bottom", "right"],
    izquierda: ["mid", "left"], derecha: ["mid", "right"],
    arriba: ["top", "mid"], abajo: ["bottom", "mid"], centro: ["mid", "mid"],
  };
  const GIRO_ESQUINA = { "arriba-izquierda": 0, "arriba-derecha": 90, "abajo-derecha": 180, "abajo-izquierda": 270 };

  function htmlAdorno(a) {
    const tam = Number(a.tamano) || 120;
    const pos = POSICIONES[a.pos] ? a.pos : "arriba-derecha";
    const [v, h] = POSICIONES[pos];
    const esEsquina = !a.img && a.tipo === "esquina";
    const asomar = a.asomar ?? (esEsquina || pos === "centro" ? 0 : 0.3);
    const borde = asomar > 0 ? -tam * asomar : 8;
    const px = (n) => (typeof n === "number" ? `${n}px` : String(n));
    const s = [`width:${tam}px`, `height:${tam}px`, `opacity:${a.opacidad ?? 0.2}`];
    const tr = [];
    if (a.color) s.push(`color:${a.color}`);
    if (v === "mid") { s.push("top:50%"); tr.push("translateY(-50%)"); } else s.push(`${v}:${borde}px`);
    if (h === "mid") { s.push("left:50%"); tr.push("translateX(-50%)"); } else s.push(`${h}:${borde}px`);
    for (const [k, css] of [["arriba", "top"], ["abajo", "bottom"], ["izquierda", "left"], ["derecha", "right"]]) {
      if (a[k] != null && a[k] !== "") s.push(`${css}:${px(a[k])}`);
    }
    const rot = (Number(a.rotar) || 0) + (esEsquina ? GIRO_ESQUINA[pos] || 0 : 0);
    if (rot) tr.push(`rotate(${rot}deg)`);
    if (a.espejo) tr.push("scaleX(-1)");
    if (tr.length) s.push(`transform:${tr.join(" ")}`);
    const giro = a.girar
      ? ` style="animation-duration:${Number(a.velocidad) || 40}s${a.girar === "inverso" ? ";animation-direction:reverse" : ""}"`
      : "";
    const dentro = a.img ? `<img src="${esc(a.img)}" alt="">` : svgAdorno(a.tipo);
    return `<div class="adorno" style="${esc(s.join(";"))}"><div class="adorno-giro${a.girar ? " gira" : ""}"${giro}>${dentro}</div></div>`;
  }

  // Los dibujos están en js/iconos.js (de game-icons.net)
  const GRUPOS_ICONOS = window.ICONOS_JUEGO || [];
  const ICONOS = Object.create(null);
  for (const g of GRUPOS_ICONOS) for (const [id, , d] of g.iconos) ICONOS[id] = d;
  const ICONOS_ARMA = ((GRUPOS_ICONOS.find((g) => g.grupo === "Armas") || {}).iconos || []).map((x) => x[0]);

  // Icono automático según el nombre: gana la primera regla que encaje
  const REGLAS_ICONO = [
    [/equipo de trasfondo|\bpaquete\b|\bequipo de\b|mochila|petate/, "mochila"],
    [/herborist|hierba|planta medicinal/, "hierbas"],
    [/cuerno.*beber/, "cuerno-beber"],
    [/agua bendita/, "agua-bendita"],
    [/simbolo sagrado|relicario/, "simbolo-sagrado"],
    [/saco de dormir/, "saco-dormir"],
    [/reloj/, "reloj-arena"],
    [/escudo redondo|rodela|broquel/, "escudo-redondo"],
    [/escudo/, "escudo"],
    [/corona|diadema|tiara/, "corona"],
    [/capucha/, "capucha"],
    [/mascara|antifaz/, "mascara"],
    [/sombrero|gorro/, "sombrero"],
    [/casco|yelmo/, "casco"],
    [/collar|gargantilla|torque/, "collar"],
    [/amuleto|colgante|medallon|talisman/, "amuleto"],
    [/medalla|insignia/, "medallon"],
    [/\bcapa\b|\bmanto\b|capote/, "capa"],
    [/cinturon|faja|\bcinto\b/, "cinturon"],
    [/guantelete|manopla/, "guantelete"],
    [/guante/, "guante"],
    [/brazal/, "brazal"],
    [/sandalia/, "sandalia"],
    [/\bbotas?\b|zapato|grebas|calzado|botin/, "bota"],
    [/cota de|camisote/, "cota"],
    [/armadura (de |ligera de )?(cuero|pieles)|cuero tachonado/, "armadura-cuero"],
    [/armadura|\bcota\b|coraza|\bpeto\b|placas|brigantina/, "armadura"],
    [/tunica|\btoga\b|vestimenta|ropaje/, "tunica"],
    [/\bropas?\b|camisa|disfraz/, "ropa"],
    [/flauta de pan|caramillo/, "flauta-pan"],
    [/flauta/, "flauta"],
    [/\blira\b/, "lira"],
    [/\barpa\b/, "arpa"],
    [/guitarra/, "guitarra"],
    [/laud/, "laud"],
    [/violin|\bviola\b/, "violin"],
    [/gaita/, "gaita"],
    [/\bcuerno\b/, "cuerno"],
    [/tambor|instrumento/, "instrumento"],
    [/pocion.*(curacion|vida)/, "pocion-curacion"],
    [/veneno|antidoto/, "veneno"],
    [/pocion|elixir|brebaje/, "pocion"],
    [/alquimi|acido/, "matraz"],
    [/frasco|vial|aceite|perfume/, "vial"],
    [/anillo|sortija/, "anillo"],
    [/libro de conjuros|grimorio/, "libro-conjuros"],
    [/diario|cuaderno/, "diario"],
    [/\blibro\b|\btomo\b/, "libro"],
    [/\bmapa\b/, "mapa"],
    [/pergamino/, "pergamino"],
    [/\bcarta\b|documento/, "pergamino-atado"],
    [/\btinta\b|caligraf/, "escritura"],
    [/hacha de mano|hachuela/, "hachuela"],
    [/hacha/, "hacha"],
    [/trabuco|escopeta/, "trabuco"],
    [/mosquete|arcabuz|fusil|\brifle/, "mosquete"],
    [/pistola|revolver/, "revolver"],
    [/ballesta|virote/, "ballesta"],
    [/carcaj|aljaba/, "carcaj"],
    [/\barco\b/, "arco"],
    [/flecha/, "flecha"],
    [/dardo/, "dardo"],
    [/\bhonda\b/, "honda"],
    [/shuriken/, "shuriken"],
    [/espadon|mandoble/, "espadon"],
    [/estoque|florete/, "estoque"],
    [/cimitarra|sable/, "cimitarra"],
    [/\bdagas?\b|pu.al/, "daga"],
    [/cuchillo|navaja|kukri/, "cuchillo"],
    [/alabarda|guja|\bpica\b/, "alabarda"],
    [/tridente/, "tridente"],
    [/lanza|jabalina|azagaya/, "lanza"],
    [/mangual|lucero/, "mangual"],
    [/\bmaza\b/, "maza"],
    [/martillo de guerra|gran martillo|martillo ligero|\bmaul\b/, "martillo-guerra"],
    [/martillo/, "martillo"],
    [/pico de guerra/, "pico-guerra"],
    [/\bclava\b|garrote|porra/, "garrote"],
    [/guadana/, "guadana"],
    [/\bhoz\b/, "hoz"],
    [/latigo/, "latigo"],
    [/baculo|baston (de|del|magico)/, "baston-magico"],
    [/baston|\bvara\b/, "baston"],
    [/varita/, "varita"],
    [/cetro/, "cetro"],
    [/espada|\bhoja\b/, "espada"],
    [/\borbe\b|bola de cristal/, "orbe"],
    [/perla/, "perla"],
    [/cristal/, "cristal"],
    [/gema|diamante|rubi\b|zafiro|esmeralda|\bjoya/, "gema"],
    [/\brunas?\b/, "runa"],
    [/rosario/, "rosario"],
    [/pluma/, "pluma"],
    [/calavera|craneo/, "calavera"],
    [/hueso/, "hueso"],
    [/moneda|lingote/, "monedas"],
    [/mortero/, "mortero"],
    [/\bsetas?\b|hongo/, "seta"],
    [/racion|comida|carne|queso/, "comida"],
    [/\bpan\b/, "pan"],
    [/manzana|fruta/, "manzana"],
    [/cantimplora|odre/, "cantimplora"],
    [/cerveza|hidromiel|\bjarra\b/, "jarra"],
    [/\bvino\b|licor/, "vino"],
    [/venda|sanador/, "vendas"],
    [/cuerda|soga/, "cuerda"],
    [/antorcha/, "antorcha"],
    [/farol|linterna|lampara/, "farol"],
    [/\bvelas?\b/, "vela"],
    [/tienda/, "tienda"],
    [/manta/, "manta"],
    [/yesquero|pedernal/, "yesquero"],
    [/palanca|palanqueta/, "palanca"],
    [/garfio|gancho/, "garfio"],
    [/trampa|abrojo/, "trampa"],
    [/bomba|polvora|granada/, "bomba"],
    [/ganzua|ladron/, "ganzuas"],
    [/\bllaves?\b/, "llave"],
    [/candado|cerradura/, "candado"],
    [/brujula/, "brujula"],
    [/catalejo/, "catalejo"],
    [/pescar?\b/, "pesca"],
    [/\bred\b/, "red"],
    [/espejo/, "espejo"],
    [/campana/, "campana"],
    [/silla de montar/, "silla-montar"],
    [/cocin|\bolla\b/, "olla"],
    [/caldero/, "caldero"],
    [/pintor|pincel/, "pincel"],
    [/costur|\baguja/, "aguja"],
    [/herrer|yunque/, "yunque"],
    [/carpinter|\bsierra\b/, "sierra"],
    [/miner|\bpico\b/, "pico"],
    [/\bpala\b/, "pala"],
    [/\bdados?\b/, "dados"],
    [/naipe|baraja|\bcartas\b/, "cartas"],
    [/herramienta|\butiles\b/, "herramientas"],
    [/cofre|\bcaja\b/, "cofre"],
    [/\barma\b/, "espada"],
  ];

  /** Icono que le toca por el nombre (o, si no dice nada, por las etiquetas). */
  function iconoAuto(o) {
    for (const t of [normalizar(o.nombre), normalizar((o.etiquetas || []).join(" "))])
      for (const [re, id] of REGLAS_ICONO) if (re.test(t)) return id;
    return "bolsa";
  }
  const iconoDe = (o) => o.icono || iconoAuto(o);

  const svgIcono = (ic) =>
    `<svg viewBox="0 0 512 512" fill="currentColor" aria-hidden="true"><path d="${ICONOS[ic] || ICONOS.bolsa || ""}"/></svg>`;
  function htmlIcono(o) {
    const ic = String(iconoDe(o));
    return !ICONOS[ic] && /[./:]/.test(ic) ? `<img src="${esc(ic)}" alt="">` : svgIcono(ic);
  }

  /* ---------- Equipo: huecos del cuerpo ---------- */
  const RANURAS = [
    ["cabeza", "Cabeza", "izq", "casco"],
    ["cuello", "Cuello", "izq", "amuleto"],
    ["espalda", "Espalda", "izq", "capa"],
    ["torso", "Torso", "izq", "armadura"],
    ["cintura", "Cintura", "izq", "cinturon"],
    ["mano1", "Mano principal", "der", "espada"],
    ["mano2", "Mano secundaria", "der", "escudo"],
    ["manos", "Manos", "der", "guante"],
    ["anillo", "Anillo", "der", "anillo"],
    ["pies", "Pies", "der", "bota"],
  ];
  const NOMBRE_RANURA = Object.fromEntries(RANURAS.map(([id, n]) => [id, n]));
  const REGLAS_RANURA = [
    [/escudo/, "mano2"],
    [/casco|yelmo|sombrero|capucha|corona|diadema|gorro|tiara|mascara/, "cabeza"],
    [/amuleto|collar|colgante|medallon|talisman|torque|gargantilla/, "cuello"],
    [/anillo|sortija/, "anillo"],
    [/guante|guantelete|brazal|brazalete|manopla/, "manos"],
    [/\bbotas?\b|zapato|sandalia|grebas|calzado|botin/, "pies"],
    [/cinturon|faja|\bcinto\b|bandolera/, "cintura"],
    [/\bcapa\b|manto|capote|carcaj|aljaba/, "espalda"],
    [/armadura|cota|coraza|peto|placas|camisote|brigantina|tunica|ropaje|vestimenta/, "torso"],
  ];
  const ES_ARMA = /espada|daga|estoque|espadon|\bhoja\b|cimitarra|clava|maza|martillo|lanza|\barma\b|baston|tridente|mangual|alabarda|garrote|jabalina|pica|hacha|\barco\b|ballesta|dardo|honda|latigo|guadana|sable|kukri/;
  const ES_SECUNDARIA = /antorcha|orbe|simbolo sagrado|foco|varita|tambor|laud|guitarra|flauta|lira|arpa|instrumento|linterna|lampara/;
  const textoDe = (o) => normalizar([o.nombre, ...(o.etiquetas || [])].join(" "));

  function estaEquipado(o) {
    const r = normalizar(o.ranura);
    if (r === "mochila") return false;
    if (r) return true;
    return normalizar(o.grupo) === "equipado" || (o.etiquetas || []).some((e) => normalizar(e) === "equipado");
  }

  /** Decide dónde va cada objeto: en un hueco del cuerpo, «al alcance» o en la mochila. */
  function repartir(objetos) {
    const huecos = {};
    const sitio = objetos.map(() => ({ lugar: "mochila" }));
    const libre = (r) => huecos[r] == null;
    const poner = (i, r) => { huecos[r] = i; sitio[i] = { lugar: "ranura", ranura: r }; };
    const pendientes = [];
    objetos.forEach((o, i) => {
      if (!estaEquipado(o)) return;
      const r = normalizar(o.ranura);
      if (NOMBRE_RANURA[r] && libre(r)) poner(i, r);
      else if (r === "alcance" || NOMBRE_RANURA[r]) sitio[i] = { lugar: "alcance" };
      else pendientes.push(i);
    });
    const resto = [];
    for (const i of pendientes) {
      const regla = REGLAS_RANURA.find(([re]) => re.test(textoDe(objetos[i])));
      if (regla && libre(regla[1])) poner(i, regla[1]); else resto.push(i);
    }
    const esArma = (o) => ES_ARMA.test(textoDe(o)) || ICONOS_ARMA.includes(iconoDe(o));
    const sobran = [];
    for (const i of resto.filter((i) => esArma(objetos[i]))) {
      if (libre("mano1")) poner(i, "mano1"); else if (libre("mano2")) poner(i, "mano2"); else sobran.push(i);
    }
    for (const i of resto.filter((i) => !esArma(objetos[i]))) {
      if (ES_SECUNDARIA.test(textoDe(objetos[i])) && libre("mano2")) poner(i, "mano2"); else sobran.push(i);
    }
    for (const i of sobran) sitio[i] = { lugar: "alcance" };
    return { huecos, sitio };
  }

  const FIGURA = `<svg class="figura" viewBox="0 0 100 220" aria-hidden="true">
      <ellipse class="figura-suelo" cx="50" cy="213" rx="30" ry="4.5"/>
      <path class="figura-cuerpo" d="M38 40Q50 46 62 40L76 50Q80 54 80 62L84 118Q85 124 80 126L76 124L72 72L68 112L70 122L66 208Q66 212 62 212L54 212L52 134L48 134L46 212L38 212Q34 212 34 208L30 122L32 112L28 72L24 124L20 126Q15 124 16 118L20 62Q20 54 24 50Z"/>
      <circle class="figura-cuerpo" cx="50" cy="22" r="13"/>
    </svg>`;

  const RAREZAS = {
    comun: ["Común", "#a7b0ba"],
    "poco comun": ["Poco común", "#5cc77a"],
    raro: ["Raro", "#5b9cf0"],
    "muy raro": ["Muy raro", "#b06ef0"],
    legendario: ["Legendario", "#f0a03c"],
    artefacto: ["Artefacto", "#ec5a5a"],
  };

  const FUENTES_BASE = { titulo: "Cormorant", cuerpo: "Nunito" };
  const COLORES_BASE = {
    fondo: "#101620", panel: "rgba(24, 32, 46, 0.85)", borde: "rgba(255, 255, 255, 0.14)",
    acento: "#d9ab45", acento2: "#7fb6f0", texto: "#eef2f8", suave: "#9aabc4",
  };

  function combinarTema(tema = {}, pers = {}) {
    const fondo = pers.fondo || tema.fondo || "";
    const adornos = [...(pers.adornos || tema.adornos || []), ...(pers.adornosExtra || [])];
    return {
      colores: { ...COLORES_BASE, ...(tema.colores || {}), ...(pers.colores || {}) },
      fuentes: { ...FUENTES_BASE, ...(tema.fuentes || {}), ...(pers.fuentes || {}) },
      fondo,
      velo: pers.velo ?? (pers.fondo ? (esImagen(fondo) ? 0.45 : 0) : tema.velo ?? (esImagen(fondo) ? 0.45 : 0)),
      adornos,
      iconos: pers.iconos ?? tema.iconos ?? true,
      marcos: pers.marcos || tema.marcos || "piedra",
    };
  }

  const etiquetasDe = (o) => {
    const lista = [...(o.etiquetas || [])].map(String).filter(Boolean);
    if (o.sintonizado && !lista.some((e) => normalizar(e) === "sintonizado")) lista.push("Sintonizado");
    return lista;
  };
  const cantidadDe = (o) => (o.cantidad == null || o.cantidad === "" ? 1 : Number(o.cantidad) || 0);

  function renderFicha(root, pjOriginal, temaBase) {
    const pj = pjOriginal || {};
    const t = combinarTema(temaBase, pj.personalizar);
    cargarFuente(t.fuentes.titulo);
    cargarFuente(t.fuentes.cuerpo);

    root.classList.add("ficha");
    root.classList.toggle("marcos-piedra", t.marcos !== "limpio");
    for (const [k, v] of Object.entries(t.colores)) root.style.setProperty(`--c-${k}`, v);
    root.style.setProperty("--f-titulo", pilaFuente(t.fuentes.titulo, "Georgia, 'Times New Roman', serif"));
    root.style.setProperty("--f-cuerpo", pilaFuente(t.fuentes.cuerpo, "system-ui, 'Segoe UI', sans-serif"));
    root.style.setProperty("--velo", t.velo);

    const estado = root._estado || (root._estado = { filtro: null, busqueda: "", abiertos: new Set() });
    root._pj = pj;
    root._iconos = t.iconos !== false;

    const objetos = pj.objetos || [];
    const todas = [...new Set(objetos.flatMap(etiquetasDe))].sort((a, b) => a.localeCompare(b, "es"));
    if (estado.filtro && !todas.includes(estado.filtro)) estado.filtro = null;
    const piezas = objetos.reduce((s, o) => s + cantidadDe(o), 0);

    const adornosAtras = t.adornos.filter((a) => !a.delante).map(htmlAdorno).join("");
    const adornosDelante = t.adornos.filter((a) => a.delante).map(htmlAdorno).join("");

    root.innerHTML = `
      <div class="ficha-capa ficha-fondo"></div>
      <div class="ficha-capa ficha-velo"></div>
      <div class="ficha-capa ficha-adornos">${adornosAtras}</div>
      <div class="ficha-contenido">
        ${htmlCabecera(pj)}
        <section class="inv">
          <div class="inv-cab">
            <h2>${esc(pj.tituloInventario || "Inventario")}</h2>
            <span class="inv-piezas">${objetos.length} ${objetos.length === 1 ? "objeto" : "objetos"} · ${piezas} ${piezas === 1 ? "pieza" : "piezas"}</span>
          </div>
          <div class="inv-herramientas">
            <label class="inv-buscar-caja">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>
              <input class="inv-buscar" type="search" placeholder="Buscar…" aria-label="Buscar objeto" value="${esc(estado.busqueda)}">
            </label>
            ${todas.length ? `<select class="inv-filtro" aria-label="Filtrar por etiqueta">
              <option value="">Todo (${objetos.length})</option>
              ${todas.map((e) => `<option value="${esc(e)}">${esc(e)} (${objetos.filter((o) => etiquetasDe(o).includes(e)).length})</option>`).join("")}
            </select>` : ""}
          </div>
          <div class="inv-cuerpo"></div>
        </section>
        ${pj.notas ? `<section class="notas"><h2>${esc(pj.tituloNotas || "Notas")}</h2><div>${md(pj.notas)}</div></section>` : ""}
        <div class="creditos">Iconos de Lorc, Delapouite y <a href="https://game-icons.net/about.html#authors" target="_blank" rel="noopener">otros</a> · <a href="https://game-icons.net" target="_blank" rel="noopener">game-icons.net</a> · <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a></div>
        <div class="firma">Inspirado por SMC98 (Sumiso Masivamente guapo más que Capaz)</div>
      </div>
      <div class="ficha-capa ficha-adornos delante">${adornosDelante}</div>
      ${Number(pj.flechaPe) > 0 ? `<div class="flecha-pe" style="--x:${Number(pj.flechaPe)}px"><img class="flecha-pe-dibujo" src="img/adornos/flecha-arriba.png" alt=""><img class="flecha-pe-letras" src="img/adornos/the-goat.png" alt="The GOAT?"></div>` : ""}
      <div class="carta-capa" hidden></div>`;

    const capaFondo = root.querySelector(".ficha-fondo");
    capaFondo.style.setProperty("--fondo", cssFondo(t.fondo));

    capaFondo.classList.toggle("con-imagen", esImagen(t.fondo));
    if (!root._conectado) conectar(root);
    actualizarLista(root);
    colocarFlecha(root);
  }

  function htmlCabecera(pj) {
    const nombre = pj.nombre || "Sin nombre";
    const iniciales = nombre.split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase();
    const retrato = pj.retrato
      ? `<img src="${esc(pj.retrato)}" alt="${esc(nombre)}">`
      : `<span class="iniciales">${esc(iniciales)}</span>`;
    return `
      <header class="cab${pj.insignia ? " con-insignia" : ""}">
        <div class="cab-retrato${pj.retrato ? " con-imagen" : ""}">${retrato}</div>
        <div class="cab-texto">
          ${pj.linea ? `<div class="cab-linea">${md(pj.linea)}</div>` : ""}
          <h1 class="cab-nombre">${esc(nombre)}</h1>
          ${pj.epiteto ? `<div class="cab-epiteto">${md(pj.epiteto)}</div>` : ""}
        </div>
        ${pj.insignia ? `<span class="cab-insignia">${esc(pj.insignia)}</span>` : ""}
      </header>`;
  }

  function colorRareza(o) {
    const rz = RAREZAS[normalizar(o.rareza)];
    return rz ? `--c-rareza:${rz[1]}` : "";
  }

  function actualizarLista(root) {
    const pj = root._pj, est = root._estado;
    const objetos = pj.objetos || [];
    const q = normalizar(est.busqueda);
    const filtrando = !!(est.filtro || q);
    const coincide = (o) => (!est.filtro || etiquetasDe(o).includes(est.filtro)) &&
      (!q || normalizar([o.nombre, o.descripcion, ...etiquetasDe(o)].join(" ")).includes(q));

    const sel = root.querySelector(".inv-filtro");
    if (sel) {
      sel.value = est.filtro || "";
      sel.classList.toggle("activo", !!est.filtro);
    }

    const { huecos, sitio } = repartir(objetos);
    root._sitio = sitio;
    const marca = (i) => (!filtrando ? "" : coincide(objetos[i]) ? " destaca" : " apagado");

    const ranura = ([id, nombre, lado, icono]) => {
      const i = huecos[id];
      if (i == null) {
        return `<div class="ranura vacia lado-${lado}"><span class="ranura-icono">${svgIcono(icono)}</span>
          <span class="ranura-texto"><em>${nombre}</em><b>—</b></span></div>`;
      }
      const o = objetos[i], n = cantidadDe(o);
      return `<button type="button" class="ranura lado-${lado}${marca(i)}" data-i="${i}" style="${colorRareza(o)}">
          <span class="ranura-icono">${htmlIcono(o)}</span>
          <span class="ranura-texto"><em>${nombre}</em><b>${esc(o.nombre || "Objeto")}${n > 1 ? ` <small>×${n}</small>` : ""}</b></span>
        </button>`;
    };
    const celda = (i) => {
      const o = objetos[i], n = cantidadDe(o);
      return `<button type="button" class="celda${marca(i)}" data-i="${i}" style="${colorRareza(o)}" title="${esc(o.nombre || "Objeto")}">
          <span class="celda-icono">${htmlIcono(o)}</span>
          ${n > 1 ? `<span class="celda-cant">${n}</span>` : ""}
          <span class="celda-nombre">${esc(o.nombre || "Objeto")}</span>
        </button>`;
    };
    const bloque = (titulo, indices, filasMin) => `
      <div class="bolsa-grupo">
        <div class="inv-grupo"><span>${esc(titulo)} <em>${indices.length}</em></span></div>
        <div class="rejilla" data-min="${filasMin}">${indices.map(celda).join("")}</div>
      </div>`;

    const alcance = [], mochila = new Map();
    sitio.forEach((s, i) => {
      if (s.lugar === "alcance") alcance.push(i);
      if (s.lugar !== "mochila") return;
      const g = objetos[i].grupo && normalizar(objetos[i].grupo) !== "equipado" ? objetos[i].grupo : "Mochila";
      if (!mochila.has(g)) mochila.set(g, []);
      mochila.get(g).push(i);
    });
    if (!mochila.size) mochila.set("Mochila", []);
    const nCoinciden = objetos.filter(coincide).length;

    root.querySelector(".inv-cuerpo").innerHTML = `
      ${filtrando ? `<p class="inv-coinciden">${nCoinciden ? `${nCoinciden} ${nCoinciden === 1 ? "objeto coincide" : "objetos coinciden"}` : "Ningún objeto coincide."}</p>` : ""}
      <div class="equipo">
        <div class="equipo-lado">${RANURAS.filter((r) => r[2] === "izq").map(ranura).join("")}</div>
        <div class="equipo-figura">${FIGURA}</div>
        <div class="equipo-lado">${RANURAS.filter((r) => r[2] === "der").map(ranura).join("")}</div>
      </div>
      ${alcance.length ? bloque("Al alcance", alcance, 1) : ""}
      ${[...mochila].map(([g, xs], k) => bloque(g, xs, k === 0 ? 2 : 1)).join("")}`;
    rellenarHuecos(root);
  }

  /** Completa cada rejilla con casillas vacías hasta acabar la fila (y un mínimo de filas). */
  function rellenarHuecos(root) {
    for (const rej of root.querySelectorAll(".rejilla")) {
      rej.querySelectorAll(".hueco").forEach((h) => h.remove());
      const cols = getComputedStyle(rej).gridTemplateColumns.split(" ").filter(Boolean).length || 1;
      const n = rej.children.length;
      const filas = Math.max(Number(rej.dataset.min) || 1, Math.ceil(n / cols));
      rej.insertAdjacentHTML("beforeend", '<span class="celda hueco" aria-hidden="true"></span>'.repeat(Math.max(0, filas * cols - n)));
    }
  }

  /** Si la flecha pisa el retrato o los botones de arriba, baja el contenido para dejarle sitio. */
  function colocarFlecha(root) {
    const flecha = root.querySelector(".flecha-pe");
    const contenido = root.querySelector(".ficha-contenido");
    if (!flecha || !contenido) return;
    contenido.style.paddingTop = "";
    const f = flecha.getBoundingClientRect();
    const choca = [...root.querySelectorAll(".cab-retrato, .ficha-nav")].some((el) => {
      const r = el.getBoundingClientRect();
      return r.left < f.right && r.right > f.left && r.top < f.bottom && r.bottom > f.top;
    });
    if (choca) contenido.style.paddingTop = `${flecha.offsetHeight + 10}px`;
  }

  function abrirCarta(root, i) {
    const o = (root._pj.objetos || [])[i];
    if (!o) return;
    const s = (root._sitio || [])[i] || {};
    const rz = RAREZAS[normalizar(o.rareza)];
    const meta = [rz ? rz[0] : o.rareza, o.sintonizado ? "requiere sintonización" : ""].filter(Boolean).join(" · ");
    const grupo = o.grupo && normalizar(o.grupo) !== "equipado" ? ` · ${o.grupo}` : "";
    const donde = s.lugar === "ranura" ? `Equipado · ${NOMBRE_RANURA[s.ranura]}`
      : s.lugar === "alcance" ? "Equipado · al alcance" : `En la mochila${grupo}`;
    const n = cantidadDe(o);
    const extras = [
      o.valor ? `<span><b>Valor</b> ${esc(o.valor)}</span>` : "",
      o.peso ? `<span><b>Peso</b> ${esc(o.peso)}</span>` : "",
    ].join("");
    const etqs = etiquetasDe(o);
    const capa = root.querySelector(".carta-capa");
    capa.innerHTML = `
      <div class="carta" role="dialog" aria-modal="true" aria-label="${esc(o.nombre || "Objeto")}" style="${colorRareza(o)}">
        <button type="button" class="carta-cerrar" aria-label="Cerrar">✕</button>
        <div class="carta-icono">${htmlIcono(o)}</div>
        <h3>${esc(o.nombre || "Objeto")}${n > 1 ? ` <span class="carta-cant">×${n}</span>` : ""}</h3>
        ${meta ? `<div class="carta-meta">${esc(meta)}</div>` : ""}
        <div class="carta-donde">${esc(donde)}</div>
        ${o.descripcion ? `<div class="carta-desc">${md(o.descripcion)}</div>` : ""}
        ${extras ? `<div class="carta-extras">${extras}</div>` : ""}
        ${etqs.length ? `<div class="carta-etqs">${etqs.map((e) => `<span>${esc(e)}</span>`).join("")}</div>` : ""}
      </div>`;
    root._ultimoFoco = document.activeElement;
    capa.hidden = false;
    capa.querySelector(".carta-cerrar").focus();
  }

  function cerrarCarta(root) {
    const capa = root.querySelector(".carta-capa");
    if (!capa || capa.hidden) return;
    capa.hidden = true;
    capa.innerHTML = "";
    if (root._ultimoFoco && root.contains(root._ultimoFoco)) root._ultimoFoco.focus();
  }

  function conectar(root) {
    root._conectado = true;
    root.addEventListener("change", (e) => {
      if (e.target.matches(".inv-filtro")) {
        root._estado.filtro = e.target.value || null;
        actualizarLista(root);
      }
    });
    root.addEventListener("input", (e) => {
      if (e.target.matches(".inv-buscar")) {
        root._estado.busqueda = e.target.value;
        actualizarLista(root);
      }
    });
    root.addEventListener("click", (e) => {
      if (e.target.closest(".carta-cerrar") || e.target.matches(".carta-capa")) return cerrarCarta(root);
      const el = e.target.closest("[data-i]");
      if (el && !el.closest(".carta-capa")) abrirCarta(root, Number(el.dataset.i));
    });
    root.addEventListener("keydown", (e) => {
      if (e.key === "Escape") cerrarCarta(root);
    });
    if ("ResizeObserver" in window) {
      let espera = 0;
      new ResizeObserver(() => {
        cancelAnimationFrame(espera);
        espera = requestAnimationFrame(() => { rellenarHuecos(root); colocarFlecha(root); });
      }).observe(root);
    }
  }

  window.Inventario = {
    modoAutor,
    cargarPersonaje, cargarTema, cargarTemaSeguro, renderFicha, combinarTema,
    cargarFuente, copiar, esc, md, normalizar, htmlAdorno, cssFondo, pilaFuente,
    ADORNOS: Object.keys(ADORNOS),
    GRUPOS_ICONOS, htmlIcono, iconoAuto,
    POSICIONES: Object.keys(POSICIONES),
    RANURAS: RANURAS.map(([id, n]) => [id, n]),
    RAREZAS: Object.values(RAREZAS).map((r) => r[0]),
  };
})();
