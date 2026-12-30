/** Encabezado, textos que aparecen, avance de cada sección, videos y medición. */
import './escenas.js';
const raiz = document.documentElement, quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* 1. Encabezado y menú */
const cabeza = document.querySelector('[data-cabeza]');
let antes = 0;
const alBajar = () => { const y = scrollY; cabeza.classList.toggle('bajo', y > 30); cabeza.classList.toggle('oculta', y > 500 && y > antes && !raiz.classList.contains('menu-abierto')); antes = y; };
addEventListener('scroll', alBajar, { passive: true }); alBajar();
const boton = document.querySelector('[data-menu-boton]'), panel = document.querySelector('[data-menu]');
const fuera = [document.querySelector('main'), document.querySelector('footer')];
const abrir = (si) => {
  boton.setAttribute('aria-expanded', String(si)); boton.querySelector('.solo-lector').textContent = si ? 'Cerrar el menú' : 'Abrir el menú';
  raiz.classList.toggle('menu-abierto', si); panel.hidden = !si; fuera.forEach((e) => { e.inert = si; });
};
boton.addEventListener('click', () => abrir(panel.hidden));
panel.addEventListener('click', (e) => { if (e.target.closest('a')) abrir(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) { abrir(false); boton.focus(); } });
matchMedia('(min-width: 900px)').addEventListener('change', (e) => { if (e.matches && !panel.hidden) abrir(false); });

/* 2. Cada palabra sube desde detrás de una línea. El lector de pantalla oye la frase completa. */
const lector = (t) => Object.assign(document.createElement('span'), { className: 'solo-lector', textContent: t });
if (!quieto) document.querySelectorAll('[data-palabras]').forEach((el) => {
  const texto = el.textContent.trim().replace(/\s+/g, ' '), vista = document.createElement('span');
  vista.setAttribute('aria-hidden', 'true');
  texto.split(' ').forEach((p, i) => { const c = Object.assign(document.createElement('span'), { className: 'palabra' }), d = Object.assign(document.createElement('span'), { textContent: p }); d.style.setProperty('--i', i); c.append(d); vista.append(c, ' '); });
  el.replaceChildren(lector(texto), vista);
});
const ver = new IntersectionObserver((l) => { for (const e of l) if (e.isIntersecting) { e.target.classList.add('visto'); ver.unobserve(e.target); } }, { rootMargin: '0px 0px -12% 0px' });
document.querySelectorAll('[data-palabras], [data-ver], [data-charla]').forEach((el) => ver.observe(el));

/* 3. Videos: nada se descarga hasta que la persona les da reproducir */
document.querySelectorAll('[data-ver-video]').forEach((b) => {
  const v = b.parentElement.querySelector('video');
  b.addEventListener('click', () => { document.querySelectorAll('video').forEach((o) => { if (o !== v) o.pause(); }); v.controls = true; b.parentElement.classList.add('suena'); v.play(); v.focus(); });
  v.addEventListener('play', () => medir('video_play', { video_title: v.dataset.videoTitle, location: 'videos' }), { once: true });
  v.addEventListener('ended', () => medir('video_complete', { video_title: v.dataset.videoTitle }), { once: true });
});

/* 4. Medición: los mismos eventos y las mismas secciones de siempre */
function medir(nombre, datos) { if (typeof gtag !== 'undefined' && !window.esPrueba) gtag('event', nombre, datos); }
const lugar = (el) => (el.closest('header, .menu') ? 'nav' : el.closest('section[id]')?.id ?? 'page');
document.querySelectorAll('a.boton').forEach((b) => b.addEventListener('click', () => {
  medir('cta_click', { button_text: b.textContent.trim(), location: lugar(b) });
  if (b.hasAttribute('data-wa')) medir('whatsapp_click', { location: lugar(b) });
}));
document.querySelectorAll('[data-social]').forEach((a) => a.addEventListener('click', () => medir('social_click', { platform: a.dataset.social, location: a.id === 'wa-float' ? 'floating_button' : lugar(a), link_url: a.href })));
document.querySelectorAll('details').forEach((d) => d.addEventListener('toggle', () => { if (d.open) medir('faq_open', { question: d.querySelector('summary').textContent.trim() }); }));
const titulos = { problema: 'El punto de partida', casos: 'Casos', solucion: 'Cómo funciona', formas: 'Formas de encontrarse', whatsapp: 'En WhatsApp', roles: 'Para quién', videos: 'Videos', faq: 'Preguntas', final: 'Hablemos' };
const mira = new IntersectionObserver((l) => { for (const e of l) if (e.isIntersecting) {
  const id = e.target.id; mira.unobserve(e.target); medir('section_view', { section_id: id });
  if (titulos[id]) medir('page_view', { page_path: `/#${id}`, page_title: `Magnetic · ${titulos[id]}`, page_location: `${location.origin}/#${id}` });
} }, { rootMargin: '-45% 0px -45% 0px' });
document.querySelectorAll('section[id]').forEach((s) => mira.observe(s));
const hondo = new Set();
addEventListener('scroll', () => { const total = document.body.scrollHeight - innerHeight; if (total <= 0) return; const v = Math.round(scrollY / total * 100); for (const d of [25, 50, 75, 100]) if (v >= d && !hondo.has(d)) { hondo.add(d); medir('scroll_depth', { depth: d }); } }, { passive: true });

/* Un enlace a #planes abre la pregunta del precio */
const irA = () => { const d = document.querySelector(location.hash || '#_'); if (d?.tagName === 'DETAILS') d.open = true; };
addEventListener('hashchange', irA); irA();
