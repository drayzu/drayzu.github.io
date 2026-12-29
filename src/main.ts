import Lenis from 'lenis';
import { Galeria, ORDEN_CIERRE, PARED } from './galeria';
import { LETRAS, OBRAS, T, type Idioma } from './textos';

const $ = <E extends HTMLElement>(s: string) => document.querySelector<E>(s)!;
const base = import.meta.env.BASE_URL, calma = matchMedia('(prefers-reduced-motion: reduce)').matches, chica = innerWidth < 760;
const ruta = (n: string) => `${base}medios/${n}.mp4`;
const anda = (v: HTMLVideoElement) => void v.play().catch(() => {});

// — las siete rendijas —
$('#rendijas').innerHTML = OBRAS.map(([n]) => { const m = n.toLowerCase(); return `<a href="https://drayzu.github.io/${n}/" style="background-image:url(${base}medios/${m}.webp)"><video data-v="${m}" muted loop playsinline aria-hidden="true"></video><span><b>${n}</b><em data-obra="${n}"></em>${n === 'Abismo' ? '<small data-t="ab"></small>' : ''}</span></a>`; }).join('');

// — los títulos de los proyectos suben letra por letra —
document.querySelectorAll<HTMLElement>('.ancho').forEach((h) => { const t = h.textContent!; h.setAttribute('aria-label', t); h.innerHTML = [...t].map((c, i) => `<i aria-hidden="true" style="--i:${i}">${c}</i>`).join(''); });

// — la rueda avanza con inercia; en pantallas táctiles manda el dedo —
const rueda = calma ? null : new Lenis({ lerp: 0.1, wheelMultiplier: 1.05 });
const ve = (id: string) => { const e = document.getElementById(id)!; if (id === 'inicio') { if (rueda) rueda.scrollTo(0, { duration: 1.6 }); else scrollTo(0, 0); return; } if (rueda) rueda.scrollTo(e, { duration: 1.6 }); else e.scrollIntoView(); };
document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); const id = a.hash.slice(1); ve(id); if (a.classList.contains('salta')) { const s = document.getElementById(id)!; s.tabIndex = -1; s.focus({ preventScroll: true }); } }));

// — idioma —
let idioma: Idioma = 'es';
function habla(i: Idioma) {
  idioma = i; const k = i === 'es' ? 0 : 1; document.documentElement.lang = i;
  document.querySelectorAll<HTMLElement>('[data-t]').forEach((e) => { e.textContent = T[e.dataset.t!][k]; });
  document.querySelectorAll<HTMLElement>('[data-a]').forEach((e) => { const t = T[e.dataset.a!][k]; if (e instanceof HTMLImageElement) e.alt = t; else e.setAttribute('aria-label', t); });
  document.querySelectorAll<HTMLElement>('[data-obra]').forEach((e) => { e.textContent = OBRAS.find((o) => o[0] === e.dataset.obra)![1 + k]; });
  const b = $('#idioma'); b.textContent = k ? 'Español' : 'English'; b.lang = k ? 'es' : 'en'; b.setAttribute('aria-label', k ? 'Ver en español' : 'View in English');
  $('#bajo').textContent = T.bajo[k]; final?.dice([T.co_muro[k]]);
}
let final: Galeria | null = null;
const pedido = new URLSearchParams(location.search).get('lang') ?? localStorage.getItem('drayzu:idioma') ?? navigator.language;
habla(pedido.startsWith('es') ? 'es' : 'en');
$('#idioma').onclick = () => { habla(idioma === 'es' ? 'en' : 'es'); localStorage.setItem('drayzu:idioma', idioma); };

// — videos: se bajan al acercarse y solo corren a la vista —
const mira = new IntersectionObserver((l) => l.forEach(({ target, isIntersecting }) => {
  const v = target as HTMLVideoElement;
  if (isIntersecting) { if (!v.src) { v.src = ruta(v.dataset.v!); if (calma) { v.preload = 'auto'; v.currentTime = 1; } } if (!calma) anda(v); } else v.pause();
}), { rootMargin: '25% 0px' });
document.querySelectorAll<HTMLVideoElement>('video[data-v]').forEach((v) => mira.observe(v));
const asoma = new IntersectionObserver((l) => l.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('visto'); asoma.unobserve(e.target); } }), { threshold: 0.18 });
document.querySelectorAll('.siete, .drai, .carta').forEach((e) => asoma.observe(e));

// — la portada —
const inicio = $('#inicio'), lienzo = $<HTMLCanvasElement>('#muro'), bajo = $('#bajo'), barra = $('#barra');
const video = (n: string) => Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, preload: 'auto', src: ruta(n) });
let galeria: Galeria | null = null;
const letras = video(chica ? 'letras-chica' : 'letras');
try { galeria = new Galeria(lienzo, letras); galeria.quieta = calma; galeria.mide(); if (calma) letras.currentTime = 1; else anda(letras); } catch { document.documentElement.classList.add('plano'); }
// — el muro del cierre: la misma pared, con otra palabra —
const cierre = $('#contacto'), lienzoF = $<HTMLCanvasElement>('#muro-final'), despide = $('#despide'), k01 = () => (idioma === 'es' ? 0 : 1);
if (!galeria) cierre.classList.add('plano-final'); else try { final = new Galeria(lienzoF, letras, [T.co_muro[k01()]], true); final.quieta = calma; final.mide(); } catch { final = null; cierre.classList.add('plano-final'); }
const letraF = (e: PointerEvent | MouseEvent) => { const r = lienzoF.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; final?.apunta(x, y); return final ? final.letraEn(x, y) : -1; };
lienzoF.addEventListener('pointermove', (e) => { const l = letraF(e); if (!final || e.pointerType !== 'mouse' || l === final.sobre) return; final.sobre = l; lienzoF.style.cursor = l < 0 ? '' : 'pointer'; despide.textContent = l < 0 ? T['co.t'][k01()] : LETRAS[ORDEN_CIERRE[l % 10]][0]; });
lienzoF.addEventListener('pointerleave', () => { if (final) final.sobre = -1; despide.textContent = T['co.t'][k01()]; });
lienzoF.addEventListener('click', (e) => { const l = letraF(e); if (l >= 0) ve(LETRAS[ORDEN_CIERRE[l % 10]][1]); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && !calma) anda(letras); });

let ancho = innerWidth;
addEventListener('resize', () => { if (innerWidth !== ancho || !chica) { ancho = innerWidth; galeria?.mide(); final?.mide(); } });
lienzo.addEventListener('pointermove', (e) => {
  if (!galeria) return; const x = e.clientX / innerWidth, y = e.clientY / lienzo.clientHeight; galeria.apunta(x, y);
  if (e.pointerType === 'mouse') { const l = galeria.letraEn(x, y); if (l !== galeria.sobre) { galeria.sobre = l; lienzo.style.cursor = l < 0 ? '' : 'pointer'; bajo.textContent = l < 0 ? T.bajo[idioma === 'es' ? 0 : 1] : LETRAS[l][0]; bajo.classList.toggle('letra', l >= 0); } }
});
lienzo.addEventListener('pointerleave', () => { if (galeria) galeria.sobre = -1; bajo.classList.remove('letra'); bajo.textContent = T.bajo[idioma === 'es' ? 0 : 1]; });
lienzo.addEventListener('click', (e) => { if (!galeria) return; const l = galeria.letraEn(e.clientX / innerWidth, e.clientY / lienzo.clientHeight); if (l >= 0) ve(LETRAS[l][1]); });

// — todo lo que depende del desplazamiento —
const abren = [...document.querySelectorAll<HTMLElement>('.abre')].map((s) => ({ s, v: s.querySelector<HTMLElement>('.ventana')!, a: -1 }));
// Cada sección pinta la pared de su color. Mientras una película tapa la pantalla, la pared ya cambia por detrás.
const pinta = [...document.querySelectorAll<HTMLElement>('main > section')].map((s, i, t) => ({ s, abre: s.classList.contains('abre'), color: (s.dataset.pared ?? t[i + 1]?.dataset.pared)! }));
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
let pared = rgb(pinta[0].color), dicho = '';
function pintaPared(dt: number) {
  let meta = pinta[0].color; for (const p of pinta) if (p.s.getBoundingClientRect().top <= (p.abre ? 1 : innerHeight * 0.6)) meta = p.color;
  const m = rgb(meta), k = calma ? 1 : Math.min(1, dt * 4.5); pared = pared.map((v, i) => (Math.abs(m[i] - v) < 0.6 ? m[i] : v + (m[i] - v) * k));
  const css = `rgb(${pared.map(Math.round).join(' ')})`; if (css === dicho) return; dicho = css;
  document.documentElement.style.setProperty('--pared', css); PARED.setRGB(pared[0] / 255, pared[1] / 255, pared[2] / 255);
}
// La barra de desplazamiento y el marco del navegador siguen a lo que se ve: el color de la pared, o negro sobre una película.
let marco = rgb(pinta[0].color), marcoDicho = ''; const tema = $<HTMLMetaElement>('meta[name=theme-color]');
function pintaMarco(dt: number) {
  const medio = innerHeight / 2, m = abren.some(({ s }) => { const r = s.getBoundingClientRect(); return r.top < medio && r.bottom > medio; }) ? [4, 5, 8] : pared;
  const k = calma ? 1 : Math.min(1, dt * 7); marco = marco.map((v, i) => (Math.abs(m[i] - v) < 0.6 ? m[i] : v + (m[i] - v) * k));
  const c = marco.map(Math.round), css = `rgb(${c.join(', ')})`; if (css === marcoDicho) return; marcoDicho = css; tema.content = css;
  const hacia = c[0] * 0.3 + c[1] * 0.6 + c[2] * 0.1 < 90 ? 255 : 20, asa = c.map((v) => Math.round(v + (hacia - v) * 0.45));
  document.documentElement.style.scrollbarColor = `rgb(${asa.join(' ')}) ${css}`;
}
let altura = scrollY, ultima = scrollY, quieto = 1, antes = performance.now();
function cuadro(ahora: number) {
  const dt = Math.min(0.05, (ahora - antes) / 1000); antes = ahora; rueda?.raf(ahora);
  const tapa = abren[0].s.getBoundingClientRect().top, hayInicio = tapa > 0, vh = innerHeight; pintaPared(dt); pintaMarco(dt);
  inicio.style.visibility = hayInicio ? 'visible' : 'hidden'; if (hayInicio) galeria?.pinta(ahora, dt);
  const f = cierre.getBoundingClientRect(), hayFinal = !!final && f.top < vh;
  if (hayFinal) final!.pinta(ahora, dt);
  if (!hayInicio && !hayFinal) { if (!letras.paused) letras.pause(); } else if (letras.paused && !calma && !document.hidden) anda(letras);
  quieto = Math.abs(scrollY - ultima) > 0.5 ? 0 : quieto + dt; ultima = scrollY; document.documentElement.classList.toggle('rodando', quieto < 0.12);
  let claro = false;
  for (const o of abren) {
    const r = o.s.getBoundingClientRect(); if (r.top < 30 && r.bottom > 40) claro = true;
    if (r.top > vh * 1.2 || r.bottom < -vh * 0.2) continue;
    const a = calma ? 0.5 : Math.min(1, Math.max(0, 0.5 + r.top / vh / 2)); // el video baja un poco más lento que su marco if (a !== o.a) { o.a = a; o.v.style.setProperty('--a', a.toFixed(4)); }
    o.s.classList.toggle('dentro', r.top < vh * 0.45);
  }
  if (!claro) claro = pared[0] * 0.3 + pared[1] * 0.6 + pared[2] * 0.1 < 90;
  barra.classList.toggle('claro', claro);
  if (Math.abs(scrollY - altura) > 6) { barra.classList.toggle('fuera', scrollY > altura && scrollY > vh * 0.5); altura = scrollY; } // al bajar deja ver; al subir vuelve
  requestAnimationFrame(cuadro);
}
requestAnimationFrame(cuadro);
