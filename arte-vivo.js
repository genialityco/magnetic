/**
 * Arte vivo de Geniality: «Del ruido al mensaje».
 * Las figuras del logo entran desordenadas, se juntan en una silueta y al final aparece el detalle naranja.
 * No depende de nada: para usarlo en otro sitio basta copiar este archivo y la imagen de la escena.
 *
 *   arteVivo(canvas, { imagen, escenario, zona, despejar, figuras: [4, 3, 4], entrada: 'ruido' })
 *
 *   imagen     <img> de la escena: figura azul y un solo detalle naranja, con fondo transparente
 *   escenario  elemento que marca dónde queda la escena
 *   zona       elemento donde se escucha el cursor (por defecto, el padre del canvas)
 *   despejar   elementos de texto: ningún fragmento se dibuja encima de ellos
 *   figuras    peso de [cuadrado, triángulo, círculo]
 *   entrada    ruido · fila · giro · ondas · abajo · lejos · arriba · lados · viento · calma
 *   relevo     elemento con la misma escena dibujada en vivo: entra cuando los fragmentos terminan de armarla
 *   semilla    número opcional; la misma semilla da siempre la misma imagen
 *
 * El color de la figura es el `color` CSS del canvas, así cambia con el tema.
 * El dibujo se detiene cuando ya está armado y mientras no se ve en pantalla.
 */
const NARANJA = [250, 146, 9];
const DURA = 0.95;          /* segundos que tarda cada fragmento en llegar */
const QUIETO_DESDE = 5.4;   /* a partir de aquí ya no se gasta batería */

const crearAzar = (s) => () => {
  s |= 0; s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const suave = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(1 - t, 3));
const capa = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });

/** De dónde sale cada fragmento. Devuelve [x, y, espera de 0 a 1]. */
function crearEntrada(nombre, azar, W, H, caja) {
  const lado = azar() < 0.5 ? -1 : 1, giro = azar() * 6.28, abre = 0.7 + azar() * 0.6;
  const cx = caja.x + caja.an / 2, cy = caja.y + caja.al / 2;
  const desdeLado = (y, u) => [lado < 0 ? -azar() * W * 0.5 : W + azar() * W * 0.5, y + (azar() - 0.5) * H * 0.9, lado < 0 ? u : 1 - u];
  const formas = {
    viento: (x, y, u) => { const [a, b, e] = desdeLado(y, u); return [a, b * 0.7 + H * 0.15 + Math.sin(u * 5 + giro) * 40, e]; },
    lluvia: (x, y, u, v) => [x + (azar() - 0.5) * W * 0.25, -azar() * H * 0.9, azar() * 0.6 + (1 - v) * 0.4],
    encuentro: (x, y, u) => { const a = azar() * 6.28, l = 0.35 + azar() * 0.9; return [W / 2 + Math.cos(a) * W * l, H / 2 + Math.sin(a) * H * l, Math.abs(u - 0.5) * 2]; },
    disperso: (x, y) => { const a = azar() * 6.28, l = 0.35 + azar() * 0.9; return [x + Math.cos(a + giro) * W * 0.3 * l, y + Math.sin(a + giro) * H * 0.5 * l, azar()]; },
    fila: (x, y, u, v, r) => [x - r * 70 * abre, y - (40 + azar() * 90) * abre, r > 0 ? u : 1 - u],
    giro: (x, y) => { const a = Math.atan2(y - cy, x - cx) + lado * (2.2 + azar()) * abre, d = Math.hypot(x - cx, y - cy) * (1.4 + azar() * 0.8); return [cx + Math.cos(a) * d, cy + Math.sin(a) * d, azar() * 0.7]; },
    ondas: (x, y, u, v, r) => { const fx = r > 0 ? caja.x : caja.x + caja.an, d = Math.hypot(x - fx, y - cy) || 1, l = Math.floor(d / 46) * 46; return [fx + ((x - fx) / d) * l * 0.35, cy + ((y - cy) / d) * l * 0.35, Math.min(1, d / caja.an)]; },
    abajo: (x, y, u, v) => [x + (azar() - 0.5) * 80 * abre, H + azar() * H * 0.4, 1 - v],
    lejos: (x, y) => { const fx = cx + lado * caja.an * 0.4, fy = caja.y; return [fx + (x - fx) * 0.04, fy + (y - fy) * 0.04, azar()]; },
    arriba: (x, y, u, v) => [x + lado * (60 + azar() * 140), H + azar() * H * 0.5, azar() * 0.5 + (1 - v) * 0.5],
    lados: (x, y, u) => [u < 0.5 ? -azar() * W * 0.4 : W + azar() * W * 0.4, y + (azar() - 0.5) * H * 0.5 * abre, 1 - Math.abs(u - 0.5) * 2],
    calma: (x, y) => { const a = azar() * 6.28, l = 20 + azar() * 60 * abre; return [x + Math.cos(a) * l, y + Math.sin(a) * l, azar()]; },
  };
  if (nombre === 'ruido') nombre = ['viento', 'lluvia', 'encuentro', 'disperso'][Math.floor(azar() * 4)];
  return formas[nombre] ?? formas.disperso;
}

export function arteVivo(lienzo, opciones) {
  const { imagen, escenario, zona = lienzo.parentElement, despejar = [], figuras = [4, 3, 4], entrada = 'ruido', relevo = null } = opciones;
  const c = lienzo.getContext('2d');
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dedo = { x: 0, y: 0, fuerza: 0, meta: 0, movio: 0 };
  let semilla = opciones.semilla ?? Math.floor(Math.random() * 1e9);
  let W = 0, H = 0, dpr = 1, F = [], sueltas = [], textos = [], tinta, acento, caja, color = '#133851';
  let reloj = 0, deriva = 0, ultimo = 0, cuadro = 0, visible = true, lista = false, lentos = 0, plazo = 0;

  /* 0 encima de un texto, 1 lejos de él */
  const despejado = (x, y) => {
    let a = 1;
    for (const t of textos) {
      const dx = Math.max(t.x - x, 0, x - t.x2), dy = Math.max(t.y - y, 0, y - t.y2);
      const d = dx > dy ? dx : dy;
      if (d < 26) a = Math.min(a, d < 6 ? 0 : (d - 6) / 20);
    }
    return a;
  };

  function componer(animar) {
    const azar = crearAzar(semilla), r = lienzo.getBoundingClientRect();
    if (!r.width || !imagen.naturalWidth) return;
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = r.width; H = r.height; lienzo.width = Math.round(W * dpr); lienzo.height = Math.round(H * dpr);
    color = getComputedStyle(lienzo).color;
    const [R, G, B] = color.match(/[\d.]+/g).map(Number);
    textos = despejar.map((el) => el.getBoundingClientRect()).filter((t) => t.width).map((t) => ({ x: t.left - r.left, y: t.top - r.top, x2: t.right - r.left, y2: t.bottom - r.top }));

    /* 1. Dónde y hacia dónde mira la escena en esta visita */
    const e = escenario.getBoundingClientRect(), z = { x: e.left - r.left, y: e.top - r.top, an: e.width, al: e.height };
    const k = Math.min(z.an / imagen.naturalWidth, z.al / imagen.naturalHeight), an = imagen.naturalWidth * k, al = imagen.naturalHeight * k;
    const espejo = azar() < 0.5, x0 = z.x + (z.an - an) * azar();
    caja = { x: x0, y: z.y + z.al - al, an, al };

    /* 2. La figura, con el color del tema, y aparte el único detalle naranja */
    tinta = capa(an * dpr, al * dpr); acento = capa(an * dpr, al * dpr);
    const tw = tinta.width, th = tinta.height, t = tinta.getContext('2d', { willReadFrequently: true }), n = acento.getContext('2d');
    if (espejo) { t.translate(tw, 0); t.scale(-1, 1); }
    t.drawImage(imagen, 0, 0, tw, th);
    const pix = t.getImageData(0, 0, tw, th), d = pix.data, otra = n.createImageData(tw, th), o = otra.data;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3]) {
      if (d[i] - d[i + 2] > 80) { o[i] = NARANJA[0]; o[i + 1] = NARANJA[1]; o[i + 2] = NARANJA[2]; o[i + 3] = d[i + 3]; d[i + 3] = 0; }
      else { d[i] = R; d[i + 1] = G; d[i + 2] = B; }
    }

    /* 3. Los fragmentos que llenan la silueta */
    const paso = Math.max(W < 700 ? 5 : 7, Math.sqrt((an * al) / 14000)), suma = figuras[0] + figuras[1] + figuras[2];
    const forma = () => { const v = azar() * suma; return v < figuras[0] ? 0 : v < figuras[0] + figuras[1] ? 1 : 2; };
    const origen = crearEntrada(entrada, azar, W, H, caja), rumbo = espejo ? -1 : 1;
    F = [];
    for (let y = 0; y < al; y += paso) for (let x = 0; x < an; x += paso) {
      const px = x + (azar() - 0.5) * paso, py = y + (azar() - 0.5) * paso, ix = (px * dpr) | 0, iy = (py * dpr) | 0;
      if (ix < 0 || iy < 0 || ix >= tw || iy >= th) continue;
      const i = (iy * tw + ix) * 4, esNaranja = o[i + 3] > 120;
      if (!esNaranja && d[i + 3] <= 120) continue;
      const X = caja.x + px, Y = caja.y + py, [sx, sy, espera] = origen(X, Y, px / an, py / al, rumbo);
      F.push({ x: X, y: Y, sx, sy, espera, t: paso * (0.34 + azar() * 0.5), f: forma(), g: azar() * 6.28, v: (azar() - 0.5) * 5, n: esNaranja });
    }
    t.putImageData(pix, 0, 0); n.putImageData(otra, 0, 0);

    /* 4. Lo que queda suelto: siempre hay algo de ruido alrededor, pero nunca encima de la figura */
    const chica = W < 700;
    const tapa = (x, y, r) => {
      for (let i = 0; i < 9; i++) {
        const a = i * 0.785, l = i === 8 ? 0 : r, ix = ((x - caja.x + Math.cos(a) * l) * dpr) | 0, iy = ((y - caja.y + Math.sin(a) * l) * dpr) | 0;
        if (ix < 0 || iy < 0 || ix >= tw || iy >= th) continue;
        const j = (iy * tw + ix) * 4 + 3;
        if (d[j] > 60 || o[j] > 60) return true;
      }
      return false;
    };
    sueltas = Array.from({ length: Math.round((chica ? 22 : 40) + azar() * (chica ? 20 : 46)) }, () => {
      const q = Math.pow(azar(), 1.7), s = azar() < 0.5 ? -1 : 1;
      return { x: caja.x + an / 2 + s * (an * 0.3 + q * W * 0.42), y: caja.y - al * 0.12 + al * 1.1 * azar(), t: 1.4 + azar() * (azar() < 0.14 ? (chica ? 4.5 : 9) : chica ? 2.4 : 4), f: forma(), g: azar() * 6.28, fase: azar() * 6.28 };
    }).filter((p) => !tapa(p.x, p.y, p.t * 1.4 + 9));

    /* quien quiera acompañar la escena (una luz, una sombra) sabe dónde quedó */
    zona.arteLista = { ...caja, espejo };
    if (relevo) { relevo.style.cssText += `;left:${caja.x}px;top:${caja.y}px;width:${an}px;height:${al}px;transform:scaleX(${espejo ? -1 : 1})`; relevo.classList.remove('entra'); }
    zona.dispatchEvent(new CustomEvent('arte-lista', { detail: zona.arteLista }));

    reloj = animar && !quieto ? 0 : 99;
    ultimo = 0; lentos = 0; lista = true;
    pintar();
    correr();
    /* pase lo que pase con la animación, a los pocos segundos la escena está completa */
    clearTimeout(plazo); if (reloj < 99) plazo = setTimeout(() => { if (reloj < 3) { reloj = 99; pintar(); } }, 4200);
  }

  function figura(f, x, y, t, g) {
    const s = Math.sin(g), k = Math.cos(g);
    c.setTransform(dpr * k, dpr * s, -dpr * s, dpr * k, dpr * x, dpr * y);
    if (f === 0) { c.fillRect(-t, -t, t * 2, t * 2); return; }
    c.beginPath();
    if (f === 1) { c.moveTo(0, -t * 1.25); c.lineTo(t * 1.15, t * 0.9); c.lineTo(-t * 1.15, t * 0.9); c.closePath(); } else c.arc(0, 0, t, 0, 6.29);
    c.fill();
  }

  function pintar() {
    const s = reloj, llena = 0.3 + 0.7 * suave((s - 1.3) / 0.9), hilo = suave((s - 1.9) / 1.2), radio = Math.min(110, W * 0.16), base = () => c.setTransform(dpr, 0, 0, dpr, 0, 0);
    base(); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, H);

    const entrega = relevo ? suave((s - 2.9) / 0.5) : 0;
    if (entrega > 0) relevo.classList.add('entra');
    if (llena > 0 && entrega < 1) {
      c.globalAlpha = llena * (1 - entrega); c.drawImage(tinta, caja.x, caja.y, caja.an, caja.al);
      if (hilo > 0) c.drawImage(acento, 0, 0, Math.max(1, acento.width * hilo), acento.height, caja.x, caja.y, Math.max(1 / dpr, caja.an * hilo), caja.al);
      c.globalAlpha = 1;
      if (dedo.fuerza > 0.02 && !relevo) {                       /* donde se toca, vuelve a ser ruido */
        const h = c.createRadialGradient(dedo.x, dedo.y, 0, dedo.x, dedo.y, radio), a = `rgba(0,0,0,${dedo.fuerza})`;
        h.addColorStop(0, a); h.addColorStop(0.7, a); h.addColorStop(1, 'rgba(0,0,0,0)');
        c.globalCompositeOperation = 'destination-out'; c.fillStyle = h; c.fillRect(dedo.x - radio, dedo.y - radio, radio * 2, radio * 2); c.globalCompositeOperation = 'source-over';
      }
    }
    const seVan = 1 - suave((s - 1.9) / 0.9), naranja = `rgb(${NARANJA})`;
    if (seVan > 0 || (dedo.fuerza > 0.02 && !relevo)) for (const p of F) {
      const dx = p.x - dedo.x, dy = p.y - dedo.y, dist = Math.hypot(dx, dy), cerca = !relevo && dedo.fuerza > 0.02 && dist < radio;
      if (seVan <= 0 && !cerca) continue;
      const e = suave((s - p.espera * 0.8) / DURA);
      let x = p.sx + (p.x - p.sx) * e, y = p.sy + (p.y - p.sy) * e, g = p.g + p.v * (1 - e);
      if (cerca) { const m = (1 - dist / radio) * dedo.fuerza; x += (dx / (dist || 1)) * m * 46; y += (dy / (dist || 1)) * m * 46; g += m * p.v; }
      const a = (cerca ? 1 : seVan) * (e < 1 || cerca ? despejado(x, y) : 1) * Math.min(1, s * 3);
      if (a <= 0.01) continue;
      c.globalAlpha = a; c.fillStyle = p.n ? naranja : color; figura(p.f, x, y, p.t, g);
    }
    c.globalCompositeOperation = 'destination-over';  /* siempre detrás de la figura */
    c.fillStyle = color;
    for (const p of sueltas) {
      const a = deriva + p.fase, x = p.x + Math.sin(a) * 5, y = p.y + Math.cos(a * 0.8) * 6, v = suave(s / 1.6) * despejado(x, y);
      if (v > 0.01) { c.globalAlpha = v; figura(p.f, x, y, p.t, p.g + deriva * 0.1); }
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; base();
  }

  function paso(ahora) {
    cuadro = 0;
    const real = ultimo ? (ahora - ultimo) / 1000 : 0.016, dt = Math.min(0.25, real);
    ultimo = ahora; reloj += dt;
    /* si el equipo no alcanza a mover la escena con soltura, se muestra armada de una vez */
    if (reloj < QUIETO_DESDE) { lentos = real > 0.09 ? lentos + 1 : Math.max(0, lentos - 1); if (lentos > 5) reloj = 99; }
    /* la deriva de lo suelto se va apagando hasta quedar quieta */
    deriva += dt * 0.4 * (1 - suave((reloj - 4) / (QUIETO_DESDE - 4)));
    dedo.fuerza += (dedo.meta - dedo.fuerza) * 0.12;
    pintar();
    correr();
  }

  function correr() {
    if (cuadro || !visible || !lista) return;
    const armando = reloj < QUIETO_DESDE, tocando = Math.abs(dedo.meta - dedo.fuerza) > 0.01 || performance.now() - dedo.movio < 120;
    if (armando || tocando) cuadro = requestAnimationFrame(paso); else ultimo = 0;
  }

  const mover = (e) => {
    if (quieto) return;
    const r = lienzo.getBoundingClientRect();
    dedo.x = e.clientX - r.left; dedo.y = e.clientY - r.top; dedo.meta = 1; dedo.movio = performance.now();
    correr();
  };
  const soltar = (e) => { if (e.type !== 'pointerup' || e.pointerType !== 'mouse') { dedo.meta = 0; dedo.movio = performance.now(); correr(); } };
  zona.addEventListener('pointermove', mover, { passive: true });
  zona.addEventListener('pointerdown', mover, { passive: true });
  for (const n of ['pointerleave', 'pointerup', 'pointercancel']) zona.addEventListener(n, soltar);

  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting; ultimo = 0;
    if (visible) correr(); else if (cuadro) { cancelAnimationFrame(cuadro); cuadro = 0; }
  }).observe(lienzo);

  let espera = 0;
  new ResizeObserver(() => {
    clearTimeout(espera);
    espera = setTimeout(() => {
      const r = lienzo.getBoundingClientRect();
      if (lista && (Math.abs(r.width - W) > 1 || Math.abs(r.height - H) > 1)) componer(false);
    }, 160);
  }).observe(lienzo);

  const letras = Promise.race([document.fonts?.ready, new Promise((r) => setTimeout(r, 900))]);
  Promise.all([imagen.decode().catch(() => {}), letras]).then(() => componer(true));

  return { repetir(nueva = Math.floor(Math.random() * 1e9)) { semilla = nueva; componer(true); } };
}
