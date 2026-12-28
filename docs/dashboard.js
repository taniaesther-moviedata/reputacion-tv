(() => {
  const D = window.DATOS, C = D.cadenas;
  const $ = id => document.getElementById(id);
  const signo = v => (Math.round(Math.abs(v)) === 0 ? "" : v > 0 ? "+" : "−") + Math.round(Math.abs(v));
  const miles = v => String(v).replace(/\B(?=(\d{3})+$)/g, ".");
  const MES = ["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"];
  const fecha = s => { const [, m, d] = s.split("-"); return `${+d} ${MES[m - 1]}`; };
  let sel = null;                                   // cadena destacada (null = todas)
  const tenue = c => (sel && sel !== c.nombre ? " tenue" : "");

  $("cifras").innerHTML = [
    [D.videos, "vídeos de actualidad"], [D.comentarios, "comentarios tras la limpieza"],
    [D.menciones, "mencionan a la cadena o a sus presentadores"], [D.etiquetados, "etiquetados a mano"],
  ].map(([v, t]) => `<div><dt>${t}</dt><dd>${miles(v)}</dd></div>`).join("");

  /* ---------- Gráfico de puntos por cadena (niveles y sesgo) ---------- */
  function puntos(id, etiqueta, dibujar) {
    const W = Math.max($(id).clientWidth, 280), movil = W < 520;
    const izq = movil ? 78 : 130, der = 24, alto = 46, H = C.length * alto + 28;
    const x = v => izq + 8 + (v + 100) / 200 * (W - izq - der - 8);
    let s = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="group" aria-label="${etiqueta}">`;
    for (const t of [-100, -50, 0, 50, 100])
      s += `<line class="${t ? "rej" : "cero"}" x1="${x(t)}" x2="${x(t)}" y1="0" y2="${H - 24}"/>
            <text x="${x(t)}" y="${H - 6}" text-anchor="middle">${t ? signo(t) : 0}</text>`;
    C.forEach((c, i) => {
      const y = i * alto + alto / 2, [marcas, tip] = dibujar(c, x, y);
      s += `<g class="fila${tenue(c)}" tabindex="0" role="img" aria-label="${tip.replace(/\n/g, ". ")}" data-tip="${tip}">
        <rect class="zona" x="0" y="${y - alto / 2}" width="${W}" height="${alto}"/>
        <text class="nom" x="0" y="${y + 5}">${c.nombre}</text>${marcas}</g>`;
    });
    $(id).innerHTML = s + "</svg>";
  }
  const punto = (x, y, color) => `<circle cx="${x}" cy="${y}" r="6.5" fill="var(${color})" stroke="var(--sup)" stroke-width="2"/>`;

  const niveles = () => puntos("g-niveles", "Sentimiento neto por cadena", (c, x, y) => {
    const cabe = x(c.alto) + 48 < x(100) + 24;
    return [`<line x1="${x(c.bajo)}" x2="${x(c.alto)}" y1="${y}" y2="${y}" stroke="var(--azul)" stroke-width="2" opacity=".5"/>
      ${punto(x(c.neto), y, "--azul")}
      <text class="val" x="${cabe ? x(c.alto) + 9 : x(c.bajo) - 9}" y="${y + 5}" text-anchor="${cabe ? "start" : "end"}">${signo(c.neto)}</text>`,
      `${c.nombre}: ${signo(c.neto)}\nIntervalo 95 %: de ${signo(c.bajo)} a ${signo(c.alto)}\n${c.n} comentarios`];
  });

  const sesgo = () => puntos("g-sesgo", "Etiquetado manual frente a modelo", (c, x, y) => {
    const dif = c.modelo - c.manual;
    let xt = x(Math.max(c.manual, c.modelo)) + 12;
    if (xt < x(0) + 6 && xt + 32 > x(0)) xt = x(0) + 8;      // que la cifra no pise el eje
    return [`<line x1="${x(c.manual)}" x2="${x(c.modelo)}" y1="${y}" y2="${y}" stroke="var(--eje)" stroke-width="2"/>
      ${punto(x(c.manual), y, "--azul")}${punto(x(c.modelo), y, "--naranja")}
      <text class="val" x="${xt}" y="${y + 5}">${signo(dif)}</text>`,
      `${c.nombre}\nManual: ${signo(c.manual)}\nModelo: ${signo(c.modelo)}\n${c.nModelo} comentarios`];
  });

  /* ---------- Reparto de postura ---------- */
  const POS = [["C", "k-c", "En contra"], ["N", "k-n", "Neutral"], ["F", "k-f", "A favor"]];
  const pct = (c, k) => c.postura[k] / c.n * 100;
  const redondo = v => Math.round(v);
  function postura() {
    $("g-postura").innerHTML = C.map(c => {
      const tip = `${c.nombre}\n` + POS.map(([k, , t]) => `${t}: ${redondo(pct(c, k))} % (${c.postura[k]})`).join("\n");
      return `<div class="pos fila${tenue(c)}" tabindex="0" role="img" aria-label="${tip.replace(/\n/g, ". ")}" data-tip="${tip}">
        <div>${c.nombre} <small>n=${c.n}</small></div>
        <div class="barra">${POS.filter(([k]) => c.postura[k]).map(([k, cl]) =>
          `<span class="${cl}" style="flex:${c.postura[k]} 0 0;${pct(c, k) < 14 ? "padding:0" : ""}">${pct(c, k) < 14 ? "" : redondo(pct(c, k)) + " %"}</span>`).join("")}</div></div>`;
    }).join("");
  }

  /* ---------- Evolución semanal: un panel por cadena, misma escala ---------- */
  function cambio(c) {
    if (!c.cambio) return "Pocos datos para comparar antes y después";
    const { puntos: p, margen: m } = c.cambio;
    return Math.abs(p) > m ? `${signo(p)} puntos después del 29N (±${Math.round(m)})` : "Sin cambio concluyente después del 29N";
  }
  function semanas() {
    const cont = $("g-semanas"), lista = sel ? C.filter(c => c.nombre === sel) : C;
    cont.innerHTML = lista.map(c => `<div class="panel"><h3>${c.nombre}</h3><p>${cambio(c)}</p><div></div></div>`).join("");
    lista.forEach((c, k) => {
      const caja = cont.children[k].lastElementChild, W = caja.clientWidth, H = sel ? 300 : 180;
      const izq = 38, der = 12, arr = 8, aba = 24, N = D.semanas.length;
      const paso = (W - izq - der) / N, x = i => izq + paso * (i + .5), y = v => arr + (50 - v) / 150 * (H - arr - aba);
      let s = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="group" aria-label="Evolución semanal de ${c.nombre}">`;
      const i29 = D.semanas.indexOf("2026-11-23");
      s += `<rect x="${x(i29) - paso / 2}" y="${arr}" width="${paso}" height="${H - arr - aba}" fill="var(--banda)"/>`;
      for (const t of [50, 0, -50, -100])
        s += `<line class="${t ? "rej" : "cero"}" x1="${izq}" x2="${W - der}" y1="${y(t)}" y2="${y(t)}"/>
              <text x="${izq - 6}" y="${y(t) + 4}" text-anchor="end">${t ? signo(t) : 0}</text>`;
      D.semanas.forEach((f, i) => { if (sel && W > 560 || i % 3 === 0) s += `<text x="${x(i)}" y="${H - 5}" text-anchor="middle">${fecha(f)}</text>`; });
      let ruta = "", abierto = false;
      c.semanas.forEach((w, i) => {
        if (w.neto === null) { abierto = false; return; }
        ruta += `${abierto ? "L" : "M"}${x(i)} ${y(w.neto)}`; abierto = true;
      });
      s += `<path d="${ruta}" fill="none" stroke="var(--azul)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
      c.semanas.forEach((w, i) => {
        const tip = `${c.nombre}, semana del ${fecha(D.semanas[i])}\n` +
          (w.neto === null ? `Sin dato: solo ${w.n} comentarios` : `Neto (modelo): ${signo(w.neto)}\n${w.n} comentarios`);
        s += `<g data-tip="${tip}"${w.neto === null ? "" : ` tabindex="0" role="img" aria-label="${tip.replace(/\n/g, ". ")}"`}>
          <rect class="zona" x="${x(i) - paso / 2}" y="0" width="${paso}" height="${H - aba}"/>
          ${w.neto === null ? "" : `<circle cx="${x(i)}" cy="${y(w.neto)}" r="5" fill="var(--azul)" stroke="var(--sup)" stroke-width="2"/>`}</g>`;
      });
      caja.innerHTML = s + "</svg>";
    });
  }

  /* ---------- Tablas ---------- */
  const tabla = (id, cab, filas) => $(id).innerHTML = `<table><thead><tr>${cab.map(h => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${
    filas.map(f => `<tr>${f.map(v => `<td>${v}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  tabla("t-niveles", ["Cadena", "Neto", "Intervalo 95 %", "n"], C.map(c => [c.nombre, signo(c.neto), `${signo(c.bajo)} a ${signo(c.alto)}`, c.n]));
  tabla("t-postura", ["Cadena", ...POS.map(p => p[2]), "n"], C.map(c => [c.nombre, ...POS.map(([k]) => `${redondo(pct(c, k))} % (${c.postura[k]})`), c.n]));
  tabla("t-semanas", ["Semana del", ...C.map(c => c.nombre)], D.semanas.map((f, i) =>
    [fecha(f), ...C.map(c => { const w = c.semanas[i]; return `${w.neto === null ? "–" : signo(w.neto)} (n=${w.n})`; })]));
  tabla("t-sesgo", ["Cadena", "Manual", "Modelo", "Desviación"], C.map(c => [c.nombre, signo(c.manual), signo(c.modelo), signo(c.modelo - c.manual)]));
  const A = D.acierto;
  $("mejor").textContent = Math.max(...Object.values(A));
  tabla("t-acierto", ["Método", "Acierto"], [["pysentimiento, comentario completo", A.completo + " %"],
    ["pysentimiento, solo la frase que menciona a la cadena", A.fragmento + " %"], ["Postura zero-shot (mDeBERTa)", A.zeroshot + " %"]]);

  /* ---------- Filtro, tooltip y redibujado ---------- */
  function pintar() { niveles(); postura(); semanas(); sesgo(); }
  $("chips").innerHTML = ["Todas", ...C.map(c => c.nombre)].map((n, i) => `<button type="button" aria-pressed="${!i}">${n}</button>`).join("");
  $("chips").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    sel = b.textContent === "Todas" ? null : b.textContent;
    for (const o of $("chips").children) o.setAttribute("aria-pressed", o === b);
    pintar();
  });

  const tip = $("tip");
  function mostrar(el, px, py) {
    tip.textContent = el.dataset.tip; tip.hidden = false;
    const r = tip.getBoundingClientRect();
    tip.style.left = Math.max(8, Math.min(px + 14, innerWidth - r.width - 8)) + "px";
    tip.style.top = (py + 16 + r.height > innerHeight ? py - r.height - 12 : py + 16) + "px";
  }
  const ocultar = () => { tip.hidden = true; };
  document.addEventListener("pointermove", e => {
    const el = e.target.closest?.("[data-tip]"); el ? mostrar(el, e.clientX, e.clientY) : ocultar();
  });
  document.addEventListener("pointerdown", e => { const el = e.target.closest?.("[data-tip]"); if (el) mostrar(el, e.clientX, e.clientY); });
  document.addEventListener("focusin", e => {
    if (!e.target.matches("[data-tip]:focus-visible")) return;
    const r = e.target.getBoundingClientRect(); mostrar(e.target, r.left + r.width / 2, r.top + r.height / 2);
  });
  document.addEventListener("focusout", ocultar);
  addEventListener("scroll", ocultar, { passive: true });

  let ancho = 0;
  new ResizeObserver(() => { const w = document.querySelector("main").clientWidth; if (w !== ancho) { ancho = w; pintar(); } })
    .observe(document.querySelector("main"));
})();
