(async function () {
  "use strict";
  const I = window.Inventario;
  const app = document.getElementById("app");
  const params = new URLSearchParams(location.search);
  const id = (params.get("pj") || "").trim();
  const base = location.href.split(/[?#]/)[0];

  const web = String((window.CONFIG && window.CONFIG.web) || "").trim();
  const baseWeb = web ? web.replace(/\/*$/, "/") : base;

  const insertada = (() => { try { return window.self !== window.top; } catch { return true; } })();

  if (id) await mostrarFicha(id);
  else await mostrarPrincipal();

  async function mostrarFicha(id) {
    document.body.classList.add("modo-ficha");
    try {
      if (!/^[\w-]+$/.test(id)) throw new Error(`"${id}" no es un nombre de personaje válido.`);
      const pj = await I.cargarPersonaje(id);
      const tema = await I.cargarTemaSeguro(pj.tema);
      document.title = `${pj.nombre || id} · Inventario`;
      I.renderFicha(app, pj, tema);

      if (I.modoAutor && !insertada) app.querySelector(".ficha-contenido").prepend(barraVolver(id));
    } catch (err) {
      app.innerHTML = `<div class="aviso-error"><strong>No se pudo mostrar el inventario</strong><p>${I.esc(err.message)}</p>
        ${insertada || !I.modoAutor ? "" : `<p><a href="${I.esc(base)}">← Volver a todos los personajes</a></p>`}</div>`;
    }
  }

  function barraVolver(id) {
    const nav = document.createElement("nav");
    nav.className = "ficha-nav";
    nav.innerHTML = `
      <a href="${I.esc(base)}" class="ficha-nav-btn">← Todos los personajes</a>
      <a href="editor.html?pj=${encodeURIComponent(id)}" class="ficha-nav-btn">✎ Editar</a>`;
    return nav;
  }

  async function mostrarPrincipal() {
    document.body.classList.add("modo-galeria");
    document.title = "Inventarios de personajes";

    if (!I.modoAutor) {
      app.innerHTML = `
        <main class="gal">
          <header class="gal-cab">
            <h1>Inventarios</h1>
            <p>Abre el enlace del personaje que te hayan pasado.</p>
          </header>
        </main>`;
      return;
    }
    const ids = (window.CONFIG && window.CONFIG.personajes) || [];

    app.innerHTML = `
      <main class="gal">
        <header class="gal-cab">
          <h1>Inventarios</h1>
          <p>Elige un personaje para ver su inventario, o crea uno nuevo.</p>
        </header>
        <div class="gal-grid">
          ${ids.map((pjId) => `<article class="pj-card cargando" data-id="${I.esc(pjId)}"></article>`).join("")}
          <a class="pj-card pj-nuevo" href="editor.html?pj=nuevo">
            <span class="pj-mas">+</span>
            <h2>Crear personaje</h2>
            <p>Abre el editor con una ficha en blanco</p>
          </a>
        </div>
        <footer class="gal-pie">
          <strong>¿Cómo se pone en Nivel20?</strong>
          Pulsa «Copiar código» en el personaje y pégalo en la sección «Otras posesiones» de su ficha.
          <br><em>Esta portada, el editor y los botones de «Editar» solo se ven en tu ordenador. En la web publicada cada uno ve únicamente la ficha de su enlace.</em>
          ${web ? "" : "<br><em>Para que «Código» copie la dirección buena, pon la de tu web publicada en config.js (<code>web: \"https://…\"</code>).</em>"}
        </footer>
      </main>`;

    for (const card of app.querySelectorAll(".pj-card[data-id]")) {
      await rellenarTarjeta(card, card.dataset.id);
    }
  }

  async function rellenarTarjeta(card, pjId) {
    const urlFicha = `?pj=${encodeURIComponent(pjId)}`;
    const urlEditor = `editor.html?pj=${encodeURIComponent(pjId)}`;
    const urlCopia = `editor.html?pj=nuevo&desde=${encodeURIComponent(pjId)}`;
    try {
      const pj = await I.cargarPersonaje(pjId);
      const t = I.combinarTema(await I.cargarTemaSeguro(pj.tema), pj.personalizar);
      for (const [k, v] of Object.entries(t.colores)) card.style.setProperty(`--c-${k}`, v);
      I.cargarFuente(t.fuentes.titulo);
      card.style.setProperty("--f-titulo", I.pilaFuente(t.fuentes.titulo, "Georgia, serif"));
      card.style.setProperty("--velo", t.velo);

      const nombre = pj.nombre || pjId;
      const ini = nombre.split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase();
      const adorno = t.adornos.find((a) => !a.delante);
      const piezas = (pj.objetos || []).reduce((s, o) => s + (o.cantidad == null ? 1 : Number(o.cantidad) || 0), 0);

      card.classList.remove("cargando");
      card.innerHTML = `
        <a class="pj-enlace" href="${urlFicha}" aria-label="Ver el inventario de ${I.esc(nombre)}"></a>
        <div class="pj-capa pj-fondo"></div>
        <div class="pj-capa pj-velo"></div>
        <div class="pj-capa pj-adorno">${adorno ? I.htmlAdorno({ ...adorno, pos: "arriba-derecha", tamano: 130, arriba: null, derecha: null, abajo: null, izquierda: null }) : ""}</div>
        <div class="pj-contenido">
          <div class="pj-retrato">${pj.retrato ? `<img src="${I.esc(pj.retrato)}" alt="">` : `<span>${I.esc(ini)}</span>`}</div>
          ${pj.linea ? `<div class="pj-linea">${I.md(pj.linea)}</div>` : ""}
          <h2>${I.esc(nombre)}</h2>
          ${pj.epiteto ? `<p class="pj-epiteto">${I.md(pj.epiteto)}</p>` : ""}
          <div class="pj-datos">
            <span><b>${piezas}</b> ${piezas === 1 ? "pieza" : "piezas"}</span>
          </div>
        </div>
        <div class="pj-acciones">
          <a class="pj-btn pj-btn-principal" href="${urlFicha}">Ver inventario</a>
          <a class="pj-btn" href="${urlEditor}">✎ Editar</a>
          <a class="pj-btn" href="${urlCopia}" title="Crea un personaje nuevo a partir de una copia de este">⎘ Duplicar</a>
          <button class="pj-btn" type="button" data-copiar title="Copia el código para pegar en Nivel20">⧉ Código</button>
        </div>`;
      card.querySelector(".pj-fondo").style.background = I.cssFondo(t.fondo);

      const btn = card.querySelector("[data-copiar]");
      const codigo = `<iframe src="${baseWeb}${urlFicha}" width="100%" height="900" style="border:0" loading="lazy"></iframe>`;
      btn.addEventListener("click", async () => {
        const ok = await I.copiar(codigo);
        btn.textContent = ok ? "✓ Copiado" : "No se pudo";
        setTimeout(() => (btn.textContent = "⧉ Código"), 1800);
      });
    } catch (err) {
      card.classList.remove("cargando");
      card.classList.add("pj-roto");
      card.innerHTML = `
        <div class="pj-contenido">
          <h2>${I.esc(pjId)}</h2>
          <p class="pj-error">${I.esc(err.message)}</p>
        </div>
        <div class="pj-acciones"><a class="pj-btn" href="${urlEditor}">Abrir en el editor</a></div>`;
    }
  }
})();
