/** El arte de la página: la apertura, el salón, el puente, los hilos del cielo y el hilo que une todo.
 *  Cada escena se detiene cuando no se ve, y tiene una versión quieta para quien pidió menos movimiento. */
import { arteVivo } from './arte-vivo.js';
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const entre = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mezcla = (a, b, t) => a + (b - a) * t;
const suave = (t) => { t = entre(t); return t * t * (3 - 2 * t); };
const sale = (t) => 1 - Math.pow(1 - entre(t), 3);
const n1 = (v) => Math.round(v * 10) / 10;
const crearAzar = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Los tramos de una curva suave que pasa por todos los puntos */
const tramosDe = (p, cuida) => {
  /* con `cuida`, la curva nunca se sale de lado a lado entre dos puntos */
  const m = p.map((b, i) => { const a = p[i - 1] ?? b, c = p[i + 1] ?? b, k = [(c[0] - a[0]) / 6, (c[1] - a[1]) / 6]; if (cuida && i && i < p.length - 1) { const d = b[0] - a[0], e = c[0] - b[0]; k[0] = d * e <= 0 ? 0 : Math.sign(d) * Math.min(Math.abs(k[0]), Math.abs(d), Math.abs(e)); } return k; });
  return p.slice(0, -1).map((b, i) => { const c = p[i + 1]; return `C${n1(b[0] + m[i][0])} ${n1(b[1] + m[i][1])} ${n1(c[0] - m[i + 1][0])} ${n1(c[1] - m[i + 1][1])} ${n1(c[0])} ${n1(c[1])}`; });
};
const curva = (p) => `M${n1(p[0][0])} ${n1(p[0][1])}${tramosDe(p).join('')}`;
const lienzoListo = (l) => { const dpr = Math.min(devicePixelRatio || 1, 2), W = l.clientWidth, H = l.clientHeight, c = l.getContext('2d'); l.width = W * dpr; l.height = H * dpr; c.setTransform(dpr, 0, 0, dpr, 0, 0); return { c, W, H, dpr }; };
const zonasDe = (marco, l, m = 14) => { const r = l.getBoundingClientRect(); return [...marco.querySelectorAll('[data-despejar]')].map((e) => e.getBoundingClientRect()).map((t) => [t.left - r.left - m, t.top - r.top - m, t.right - r.left + m, t.bottom - r.top + m]); };
const dentro = (zs, x, y) => zs.some(([a, b, c, d]) => x > a && x < c && y > b && y < d);

/* Avance: cada sección marcada recibe --p, de 0 a 1, según lo que se ha bajado */
const avances = [...document.querySelectorAll('[data-avance]')].map((el) => ({ el, p: -1, oye: [] }));
const medirAvance = () => {
  const vh = innerHeight;
  for (const t of avances) {
    const r = t.el.getBoundingClientRect(), fijo = t.el.dataset.avance === 'fijo' && r.height > vh * 1.5;
    if (r.bottom < -vh || r.top > vh * 2) continue;
    const p = quieto ? 1 : entre(fijo ? (vh * 0.3 - r.top) / (r.height - vh * 0.85) : (vh * 0.85 - r.top) / (Math.min(r.height, vh * 1.2) * 0.85));
    if (Math.abs(p - t.p) < 0.001) continue;
    t.p = p; t.el.style.setProperty('--p', p.toFixed(3)); t.oye.forEach((f) => f(p));
  }
};
let pide = 0;
const pedir = () => { pide ||= requestAnimationFrame(() => { pide = 0; medirAvance(); hilo.avanzar(); }); };

/* Frases que se encienden palabra por palabra */
if (!quieto) document.querySelectorAll('[data-encender]').forEach((el) => {
  const ps = el.textContent.trim().split(/\s+/), vista = document.createElement('span'); vista.setAttribute('aria-hidden', 'true');
  ps.forEach((p, i) => { const s = document.createElement('span'); s.className = 'luz'; s.textContent = p; s.style.setProperty('--u', (i / ps.length).toFixed(3)); vista.append(s, ' '); });
  el.replaceChildren(Object.assign(document.createElement('span'), { className: 'solo-lector', textContent: ps.join(' ') }), vista);
});

/* Aerosol: una luz pintada con miles de gotas, distinta en cada visita */
const normal = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.2832 * Math.random());
document.querySelectorAll('[data-rocio]').forEach((l) => {
  let ancho = 0;
  const pintar = () => {
    if (!l.clientWidth || Math.abs(l.clientWidth - ancho) < 2) return;
    const { c, W, H } = lienzoListo(l), rx = W / 2, ry = H / 2; ancho = W; c.fillStyle = l.dataset.color || '#fa9209';
    for (let i = Math.min(8000, rx * ry * 0.06) * Number(l.dataset.densidad || 1); i > 0; i--) {
      const a = Math.random() * 6.2832, r = Math.abs(normal()) * 0.4; if (r > 1) continue;
      c.globalAlpha = 0.35 + Math.random() * 0.65; c.beginPath(); c.arc(rx + Math.cos(a) * r * rx, ry + Math.sin(a) * r * ry, Math.random() < 0.02 ? 1.6 + Math.random() * 2.4 : 0.35 + Math.random() * 1.05, 0, 6.2832); c.fill();
    }
  };
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); pintar(); new ResizeObserver(pintar).observe(l); } }, { rootMargin: '400px' }).observe(l);
});

/* Lo que se mueve solo mientras se ve */
const vivas = new Map(); let cuadro = 0;
const paso = (ahora) => { cuadro = 0; for (const f of vivas.values()) f?.(ahora / 1000); if ([...vivas.values()].some(Boolean) && !document.hidden) cuadro = requestAnimationFrame(paso); };
const seguir = () => { cuadro ||= requestAnimationFrame(paso); };
const vigia = new IntersectionObserver((es) => { for (const e of es) { const t = e.target; t.classList.toggle('viva', e.isIntersecting); if (e.isIntersecting) vivas.set(t, t.pasoVivo); else vivas.delete(t); } seguir(); }, { rootMargin: '60px' });
const vive = (el, f) => { if (quieto) { f?.(1); return; } el.pasoVivo = f; vigia.observe(el); };
document.addEventListener('visibilitychange', seguir);
document.querySelectorAll('.forma, [data-cierre], .quien-lista li').forEach((el) => vive(el, null));

/* 1. LA APERTURA. El hilo de ella se enreda, cae y se vuelve el hilo de la página. El de él cuelga suelto. */
const nudo = (() => { const azar = crearAzar(4), g = azar() * 6; let a = g; return Array.from({ length: 26 }, (_, i) => { a += 0.95 + azar() * 0.6; const r = 0.4 + azar() * 0.36, v = g + i * 0.43; return [445 + 96 * (Math.cos(v) * 0.36 + Math.cos(a) * r), 118 + 58 * (Math.sin(v * 1.31) * 0.34 + Math.sin(a) * r)]; }); })();
const CAE = [[545, 125], [538, 190], [440, 250], [392, 330], [432, 430], [388, 530], [410, 612]], CUELGA = [[1242, 112], [1212, 150], [1200, 250], [1222, 360], [1196, 450], [1158, 474], [1140, 446]];
const zona = document.querySelector('[data-arte]'), apertura = document.querySelector('[data-apertura]'), estrecho = matchMedia('(max-width: 899px)');
let corre = 0;
const acomodar = () => { corre = estrecho.matches ? 500 : 0; apertura.setAttribute('viewBox', `0 0 ${1530 - corre} 612`); apertura.querySelector('[data-el]').setAttribute('transform', `translate(${803 - corre} 8) scale(.53)`); };
acomodar(); estrecho.addEventListener('change', acomodar);
{
  const ella = apertura.querySelector('[data-hilo-ella]'), el = apertura.querySelector('[data-hilo-el]'), g = apertura.querySelector('[data-pulsos]'), ns = 'http://www.w3.org/2000/svg';
  const luces = Array.from({ length: 3 }, () => ['halo', 'pulso'].map((k) => { const c = document.createElementNS(ns, 'circle'); c.setAttribute('class', k); c.setAttribute('r', k === 'halo' ? 22 : 9); g.append(c); return c; }));
  vive(document.querySelector('[data-arte-relevo]'), (t) => {
    ella.setAttribute('d', curva([[268, 124], [320, 132], ...nudo.map(([x, y], i) => [x + Math.sin(t * 1.3 + i * 1.9) * 3, y + Math.cos(t * 1.1 + i * 2.1) * 3]), ...CAE.map(([x, y], i) => [x + Math.sin(t * 1.2 - i * 0.7) * (i && i < 6 ? 9 : 0), y])]));
    el.setAttribute('d', curva(CUELGA.map(([x, y], i) => [x - corre + Math.sin(t * 1.1 - i * 0.5) * i * 2.6, y])));
    const largo = ella.getTotalLength();
    luces.forEach((par, i) => { const u = (t * 0.13 + i / 3) % 1, p = ella.getPointAtLength(largo * u), a = quieto ? 0 : entre(Math.min(u, 1 - u) * 10); par.forEach((c, k) => { c.setAttribute('cx', p.x); c.setAttribute('cy', p.y); c.style.opacity = k ? a : a * 0.3; }); });
  });
  const pedida = Number(new URLSearchParams(location.search).get('semilla')) || undefined;
  zona.addEventListener('arte-lista', (e) => { zona.classList.toggle('espejo', e.detail.espejo); hilo.medir(); });
  const arte = arteVivo(zona.querySelector('.arte-lienzo'), {
    zona, escenario: zona.querySelector('[data-arte-escena]'), imagen: zona.querySelector('[data-arte-escena] img'), relevo: document.querySelector('[data-arte-relevo]'),
    despejar: [...document.querySelectorAll('[data-cabeza] a, [data-cabeza] button'), ...zona.querySelectorAll('[data-despejar]')], figuras: [2, 2, 7], entrada: 'lados', semilla: pedida,
  });
  window.arteListo = true;
  /* al girar una tableta cambia la ilustración: se espera a que llegue y se arma de nuevo */
  estrecho.addEventListener('change', () => setTimeout(() => { const i = zona.querySelector('[data-arte-escena] img'); i.decode().catch(() => {}).then(() => arte.repetir(pedida)); }, 300));
}

/* 2. EL SALÓN, visto desde arriba: cada quien con los suyos. Al bajar, los hilos presentan a quienes no se conocían. */
document.querySelectorAll('[data-salon]').forEach((l) => {
  const tramo = avances.find((t) => t.el.contains(l)), marco = l.parentElement;
  let L, G = [], pares = [], visible = false, hasta = 0, cuadroS = 0, reloj = 0, ultimo = 0, p = quieto ? 1 : 0;
  const armar = () => {
    L = lienzoListo(l); const { W, H } = L, zs = zonasDe(marco, l, 30), s = Math.max(9, Math.min(17, W / 88));
    G = []; const centros = [];
    for (let k = 0; k < 2600 && centros.length < 40; k++) {
      const x = s * 3 + Math.random() * (W - s * 6), y = s * 3 + Math.random() * (H - s * 6), cuantos = 3 + Math.floor(Math.random() * 4), r = s * (1.5 + cuantos * 0.42);
      if (centros.some((c) => Math.hypot(c.x - x, c.y - y) < c.r + r + s * 3.4) || zs.some(([a, b, c, d]) => x > a - r && x < c + r && y > b - r && y < d + r)) continue;
      const g = { x, y, r, id: centros.length }, a0 = Math.random() * 6.28; centros.push(g);
      for (let i = 0; i < cuantos; i++) { const a = a0 + i / cuantos * 6.28; G.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, a: a + Math.PI, g: g.id, s: s * (0.92 + Math.random() * 0.16), f: Math.random() * 6.28, luz: 0 }); }
    }
    /* cada presentación une a dos personas de grupos distintos que estaban a unos metros */
    pares = []; const usados = new Set(), orden = [...G].sort(() => Math.random() - 0.5);
    for (const a of orden) {
      if (usados.has(a)) continue;
      const libre = (q) => ![0.25, 0.5, 0.75].some((t) => dentro(zs, mezcla(a.x, q.x, t), mezcla(a.y, q.y, t)));
      const b = orden.filter((q) => q.g !== a.g && !usados.has(q) && libre(q)).map((q) => [Math.hypot(q.x - a.x, q.y - a.y), q]).filter(([d]) => d > s * 8 && d < s * 26).sort((q, w) => q[0] - w[0])[Math.floor(Math.random() * 3)]?.[1];
      if (b) { usados.add(a); usados.add(b); const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, h = (Math.random() - 0.5) * 0.4; pares.push({ a, b, cx: mx - (b.y - a.y) * h, cy: my + (b.x - a.x) * h }); }
      if (pares.length >= G.length * 0.36) break;
    }
  };
  const pintar = () => {
    const { c, W, H } = L; c.clearRect(0, 0, W, H); G.forEach((q) => { q.luz = 0; });
    c.lineCap = 'round';
    pares.forEach((q, i) => {
      const u = suave((p * 1.18 - 0.1 - i / pares.length * 0.8) / 0.2); if (u <= 0) return;
      q.a.luz = Math.max(q.a.luz, entre(u * 4)); q.b.luz = Math.max(q.b.luz, entre((u - 0.8) * 5));
      c.strokeStyle = '#fa9209'; c.lineWidth = 3.2; c.globalAlpha = 1; c.beginPath(); c.moveTo(q.a.x, q.a.y);
      for (let k = 1; k <= 18 * u; k++) { const t = k / 18, v = 1 - t; c.lineTo(v * v * q.a.x + 2 * v * t * q.cx + t * t * q.b.x, v * v * q.a.y + 2 * v * t * q.cy + t * t * q.b.y); }
      c.stroke();
    });
    for (const q of G) {
      const m = Math.sin(reloj * 0.9 + q.f), x = q.x + Math.cos(q.f) * m * 1.6, y = q.y + Math.sin(q.f) * m * 1.6, g = q.a + Math.sin(reloj * 0.6 + q.f * 2) * 0.2;
      if (q.luz > 0) { const h = c.createRadialGradient(x, y, 0, x, y, q.s * 3.4); h.addColorStop(0, `rgba(255,195,122,${0.55 * q.luz})`); h.addColorStop(1, 'rgba(255,195,122,0)'); c.globalAlpha = 1; c.fillStyle = h; c.beginPath(); c.arc(x, y, q.s * 3.4, 0, 6.29); c.fill(); }
      c.save(); c.translate(x, y); c.rotate(g);
      c.globalAlpha = 0.42 + q.luz * 0.5; c.fillStyle = '#cfe0ea'; c.beginPath(); c.ellipse(-q.s * 0.12, 0, q.s * 0.62, q.s * 1.12, 0, 0, 6.29); c.fill();
      c.globalAlpha = 0.75 + q.luz * 0.25; c.fillStyle = q.luz > 0.5 ? '#fff6e6' : '#fff'; c.strokeStyle = '#10314a'; c.lineWidth = q.s * 0.16; c.beginPath(); c.arc(q.s * 0.14, 0, q.s * 0.52, 0, 6.29); c.fill(); c.stroke();
      c.restore();
    }
    c.globalAlpha = 1;
  };
  const cuadroNuevo = (t) => { cuadroS = 0; reloj += ultimo ? Math.min(0.05, (t - ultimo) / 1000) : 0; ultimo = t; pintar(); if (visible && t < hasta) cuadroS = requestAnimationFrame(cuadroNuevo); else ultimo = 0; };
  const despertar = () => { if (!L) return; if (quieto) { pintar(); return; } hasta = performance.now() + 6000; if (!cuadroS && visible) cuadroS = requestAnimationFrame(cuadroNuevo); };
  tramo.oye.push((v) => { p = v; despertar(); });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) { if (!L) armar(); despertar(); } }, { rootMargin: '80px' }).observe(l);
  new ResizeObserver(() => { if (L && Math.abs(l.clientWidth - L.W) + Math.abs(l.clientHeight - L.H) > 60) { armar(); despertar(); } }).observe(l);
});

/* 3. EL PUENTE: exactamente 186 luces, una por persona, cruzan de una orilla a la otra */
document.querySelectorAll('[data-puente]').forEach((l) => {
  const total = Number(l.dataset.puente), luces = Array.from({ length: total }, (_, i) => ({ sale: i / total * 11, v: 0.8 + Math.random() * 0.4, dx: Math.random() * 330, dy: Math.random(), ox: 1230 + Math.random() * 350, a: (Math.random() - 0.5) * 9, t: 1.8 + Math.random() * 1.5 }));
  let L, inicio = 0;
  const poner = () => { L = lienzoListo(l); const k = Math.max(L.W / 1600, L.H / 560); L.k = k; L.x = (L.W - 1600 * k) / 2; L.y = L.H - 560 * k; };
  const pintar = (s) => {
    const { c, W, H, k, x, y } = L; c.clearRect(0, 0, W, H);
    for (const q of luces) {
      const u = (s - q.sale) * 0.17 * q.v; if (u <= 0) continue;
      const fin = 30 + q.dx, X = mezcla(q.ox, fin, entre(u)), piso = 398 - Math.max(0, 1 - ((X - 800) / 376) ** 2) * 6, sube = suave((u - 0.86) / 0.14), Y = piso - 6 + q.a * 0.4 - Math.abs(Math.sin(s * 5 * q.v + q.dx)) * 3 * (1 - sube) - sube * (20 + q.dy * 210);
      const px = x + X * k, py = y + Y * k, r = q.t * Math.max(1, k * 1.25);
      c.globalAlpha = 0.22 * entre(u * 9); c.fillStyle = '#ffc37a'; c.beginPath(); c.arc(px, py, r * 2.6, 0, 6.29); c.fill();
      c.globalAlpha = entre(u * 9); c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(px, py, r, 0, 6.29); c.fill();
    }
    c.globalAlpha = 1;
  };
  new ResizeObserver(() => { if (L) { poner(); if (quieto) pintar(99); } }).observe(l);
  vive(l, (t) => { if (!L) poner(); inicio ||= t; const s = quieto ? 99 : t - inicio; if (s < 22 || quieto) pintar(s); });
});

/* 4. ANTES: el ferretero escribe lo que busca */
document.querySelectorAll('[data-teclear]').forEach((el) => {
  if (quieto) return;
  const texto = el.textContent, letras = [];
  const partir = (nodo) => [...nodo.childNodes].forEach((h) => { if (h.nodeType === 3) h.replaceWith(...[...h.textContent].map((q) => { const s = Object.assign(document.createElement('span'), { className: 'letra-t', textContent: q }); letras.push(s); return s; })); else partir(h); });
  partir(el); el.setAttribute('aria-hidden', 'true'); el.before(Object.assign(document.createElement('span'), { className: 'solo-lector', textContent: texto }));
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); letras.forEach((s, i) => setTimeout(() => s.classList.add('ya'), 350 + i * 42)); } }, { rootMargin: '0px 0px -18% 0px' }).observe(el);
});

/* 5. EL CIELO DE HILOS: uno por cada vez que alguien pidió conversar. Encendidos, los que recibieron un sí. */
document.querySelectorAll('[data-hilos]').forEach((l) => {
  const total = Number(l.dataset.hilos), si = Number(l.dataset.si), marco = l.parentElement, cifra = marco.querySelector('[data-cuenta]'), formato = new Intl.NumberFormat('es-CO');
  let ancho = 0, hecho = false, cq = 0;
  const pintar = (animar) => {
    cancelAnimationFrame(cq);
    const { c, W, H } = lienzoListo(l), zs = zonasDe(marco, l, 6), f1 = Math.random() * 6, f2 = Math.random() * 6, lado = Math.sqrt(W * H / total), menor = W < 700; ancho = W; c.lineCap = 'round';
    const rumbo = (x, y) => Math.sin(x * 0.0021 + f1) * 1.1 + Math.cos(y * 0.0026 + f2) * 1.2 + Math.sin((x + y) * 0.0013) * 0.8;
    let i = 0;
    const lote = (n) => { for (const fin = Math.min(total, i + n); i < fin; i++) {
      /* los que recibieron un sí se reparten parejo entre todos: son exactamente 2.164 */
      const enciende = Math.floor((i + 1) * si / total) > Math.floor(i * si / total), banda = Math.random() < 0.6;
      let x = Math.random() * W, y = banda ? H * (0.46 + Math.sin(x / W * 3 + f1) * 0.16) + normal() * H * 0.15 : Math.random() * H; if (y < 0 || y > H) y = Math.random() * H;
      const a = rumbo(x, y) + (Math.random() - 0.5) * 0.5, t = lado * (0.7 + Math.random() * (enciende ? 1.5 : 1.2)), dx = Math.cos(a) * t, dy = Math.sin(a) * t, h = (Math.random() - 0.5) * 0.8, tapa = dentro(zs, x, y) ? 0.2 : 1;
      c.globalAlpha = (enciende ? 0.55 + Math.random() * 0.45 : 0.16 + Math.random() * 0.26) * tapa; c.strokeStyle = enciende ? (Math.random() < 0.3 ? '#ffc37a' : '#fa9209') : '#cfe3ef'; c.lineWidth = enciende ? (menor ? 1.3 : 1.7) : 0.9;
      c.beginPath(); c.moveTo(x - dx, y - dy); c.quadraticCurveTo(x - dy * h, y + dx * h, x + dx, y + dy); c.stroke();
      if (enciende) { c.fillStyle = '#fff6e6'; c.beginPath(); c.arc(x - dx, y - dy, 1.5, 0, 6.29); c.arc(x + dx, y + dy, 1.5, 0, 6.29); c.fill(); }
    } };
    if (!animar) { lote(total); cifra.textContent = formato.format(total); return; }
    const t0 = performance.now(), da = (t) => { const meta = Math.round(total * sale((t - t0) / 1900)); lote(meta - i); if (i) cifra.textContent = formato.format(i); if (i < total) cq = requestAnimationFrame(da); };
    cq = requestAnimationFrame(da);
    setTimeout(() => { if (i < total) { cancelAnimationFrame(cq); lote(total); cifra.textContent = formato.format(total); } }, 2400);
  };
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); hecho = true; pintar(!quieto); } }, { rootMargin: '0px 0px -25% 0px' }).observe(marco);
  new ResizeObserver(() => { if (hecho && Math.abs(l.clientWidth - ancho) > 2) pintar(false); }).observe(l);
});

/* 6. EL HILO que baja por toda la página. Pasa por cada <i class="paso">, que se acomoda desde el CSS.
      data-corte: el hilo se esconde ahí · data-salta: vuelve a salir · data-fin: llega a la lata */
const hilo = (() => {
  const main = document.querySelector('main'), ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', 'hilo'); svg.setAttribute('aria-hidden', 'true'); main.append(svg);
  const punta = document.createElementNS(ns, 'circle'), halo = document.createElementNS(ns, 'circle'); punta.setAttribute('class', 'punta'); halo.setAttribute('class', 'halo'); punta.setAttribute('r', 7); halo.setAttribute('r', 18);
  let S = [], alto = 0, listo = false, descanso = 0, espera = 0;
  const medir = () => { clearTimeout(espera); espera = setTimeout(armar, 60); };
  const armar = () => {
    const m = main.getBoundingClientRect(), arte = zona.arteLista, r0 = zona.getBoundingClientRect(), ancho = 1530 - corre;
    if (!arte) return;
    const f = 410 / ancho, x0 = r0.left - m.left + arte.x + arte.an * (arte.espejo ? 1 - f : f), y0 = r0.top - m.top + arte.y + arte.al;
    /* las torres del puente: su dibujo se recorta según la pantalla */
    main.querySelectorAll('[data-torre]').forEach((e) => { const r = e.parentElement.getBoundingClientRect(), k = Math.max(r.width / 1600, r.height / 560), [tx, ty] = e.dataset.torre.split(',').map(Number); e.style.cssText = `left:${(r.width - 1600 * k) / 2 + tx * k}px;top:${r.height - (560 - ty) * k}px`; });
    let P = [...main.querySelectorAll('.paso')].filter((e) => e.getClientRects().length).map((e, i) => { const r = e.getBoundingClientRect(); return { x: r.left - m.left, y: r.top - m.top, i, corte: 'corte' in e.dataset, salta: 'salta' in e.dataset, fin: 'fin' in e.dataset, claro: !!e.closest('.quien') }; });
    /* la sección fija se mide por su caja completa, no por donde esté pegada */
    P.sort((a, b) => (a.fin - b.fin) || (Math.abs(a.y - b.y) < 2 ? a.i - b.i : a.y - b.y));
    P = [{ x: x0, y: y0 - 2 }, ...(corre ? [{ x: x0 - 16, y: y0 + 12 }, { x: m.width * 0.026, y: y0 + 62 }] : [{ x: x0 - 46, y: y0 + 62 }]), ...P];
    svg.replaceChildren(); S = []; alto = m.height;
    svg.setAttribute('viewBox', `0 0 ${n1(m.width)} ${n1(m.height)}`); svg.setAttribute('preserveAspectRatio', 'none');
    let grupo = [];
    const cerrar = () => { if (grupo.length > 1) { const ts = tramosDe(grupo.map((q) => [q.x, q.y]), true); ts.forEach((d, i) => { const a = grupo[i], b = grupo[i + 1], p = document.createElementNS(ns, 'path'); p.setAttribute('d', `M${n1(a.x)} ${n1(a.y)}${d}`); if (a.claro && b.claro) p.setAttribute('class', 'sobre-naranja'); svg.append(p); S.push({ p, y0: a.y, y1: b.y, largo: p.getTotalLength(), u: -1 }); }); } grupo = []; };
    for (const q of P) { if (q.salta) cerrar(); grupo.push(q); if (q.corte) cerrar(); }
    cerrar();
    /* el avance nunca retrocede, aunque el hilo vaya de lado */
    let y = -1e9; for (const s of S) { s.y0 = Math.max(y, s.y0); s.y1 = Math.max(s.y0 + 30, s.y1); y = s.y1; s.p.style.strokeDasharray = `${s.largo} ${s.largo + 20}`; }
    svg.append(halo, punta); listo = true; S.forEach((s) => { s.u = -1; }); avanzar();
  };
  const avanzar = () => {
    if (!listo) return;
    const top = main.getBoundingClientRect().top, max = document.documentElement.scrollHeight - innerHeight, q = max > 0 ? scrollY / max : 1, Y = quieto ? 1e9 : -top + innerHeight * mezcla(0.6, 1, q ** 6) + (scrollY < 4 ? innerHeight : 0);
    let activa = null;
    for (const s of S) { const u = entre((Y - s.y0) / (s.y1 - s.y0)); if (u > 0 && u < 1) activa = [s, u]; if (Math.abs(u - s.u) < 0.0005) continue; s.u = u; s.p.style.strokeDashoffset = s.largo * (1 - u); s.p.style.visibility = u > 0 ? 'visible' : 'hidden'; }
    if (activa && !quieto) { const p = activa[0].p.getPointAtLength(activa[0].largo * activa[1]); for (const c of [punta, halo]) { c.setAttribute('cx', p.x); c.setAttribute('cy', p.y); } svg.classList.remove('descansa'); clearTimeout(descanso); descanso = setTimeout(() => svg.classList.add('descansa'), 1600); } else svg.classList.add('descansa');
  };
  new ResizeObserver(() => { if (Math.abs(main.getBoundingClientRect().height - alto) > 2 || !listo) medir(); }).observe(main);
  document.fonts?.ready.then(medir);
  return { medir, avanzar };
})();
addEventListener('scroll', pedir, { passive: true }); addEventListener('resize', () => { pedir(); hilo.medir(); });
medirAvance();
