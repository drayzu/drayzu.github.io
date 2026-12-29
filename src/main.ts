import { Galeria, ORDEN_CIERRE } from './galeria';
import { nichos } from './nichos';
import { LETRAS, OBRAS, T, type Idioma } from './textos';

const $ = <E extends HTMLElement>(s: string) => document.querySelector<E>(s)!;
const base = import.meta.env.BASE_URL, calma = matchMedia('(prefers-reduced-motion: reduce)').matches, chica = innerWidth < 760;
const ruta = (n: string) => `${base}medios/${n}.mp4`;
const suave = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const anda = (v: HTMLVideoElement) => void v.play().catch(() => {});

// — las siete rendijas —
$('#rendijas').innerHTML = OBRAS.map(([n]) => { const m = n.toLowerCase(); return `<a href="https://drayzu.github.io/${n}/" style="background-image:url(${base}medios/${m}.webp)"><video data-v="${m}" muted loop playsinline aria-hidden="true"></video><span><b>${n}</b><em data-obra="${n}"></em>${n === 'Abismo' ? '<small data-t="ab"></small>' : ''}</span></a>`; }).join('');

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
lienzoF.addEventListener('click', (e) => { const l = letraF(e); if (l >= 0) document.getElementById(LETRAS[ORDEN_CIERRE[l % 10]][1])!.scrollIntoView({ behavior: calma ? 'auto' : 'smooth' }); });
const hunde = nichos(calma);
document.addEventListener('visibilitychange', () => { if (!document.hidden && !calma) anda(letras); });

let ancho = innerWidth;
addEventListener('resize', () => { if (innerWidth !== ancho || !chica) { ancho = innerWidth; galeria?.mide(); final?.mide(); } });
lienzo.addEventListener('pointermove', (e) => {
  if (!galeria) return; const x = e.clientX / innerWidth, y = e.clientY / lienzo.clientHeight; galeria.apunta(x, y);
  if (e.pointerType === 'mouse') { const l = galeria.letraEn(x, y); if (l !== galeria.sobre) { galeria.sobre = l; lienzo.style.cursor = l < 0 ? '' : 'pointer'; bajo.textContent = l < 0 ? T.bajo[idioma === 'es' ? 0 : 1] : LETRAS[l][0]; bajo.classList.toggle('letra', l >= 0); } }
});
lienzo.addEventListener('pointerleave', () => { if (galeria) galeria.sobre = -1; bajo.classList.remove('letra'); bajo.textContent = T.bajo[idioma === 'es' ? 0 : 1]; });
lienzo.addEventListener('click', (e) => { if (!galeria) return; const l = galeria.letraEn(e.clientX / innerWidth, e.clientY / lienzo.clientHeight); if (l >= 0) document.getElementById(LETRAS[l][1])!.scrollIntoView({ behavior: calma ? 'auto' : 'smooth' }); });

// — todo lo que depende del desplazamiento —
const abren = [...document.querySelectorAll<HTMLElement>('.abre')].map((s) => ({ s, v: s.querySelector<HTMLElement>('.ventana')!, t: s.querySelector<HTMLElement>('.obra-texto')! }));
const oscuras = [...document.querySelectorAll<HTMLElement>('.abre')];
let altura = scrollY, antes = performance.now();
const avance = (s: HTMLElement) => { const r = s.getBoundingClientRect(); return { p: Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight))), llega: 1 - r.top / innerHeight, cerca: r.top < innerHeight * 1.2 && r.bottom > -innerHeight * 0.2, r }; };
function texto(t: HTMLElement, k: number) { t.style.setProperty('--k', k.toFixed(3)); t.style.visibility = k < 0.01 ? 'hidden' : 'visible'; }
function cuadro(ahora: number) {
  const dt = Math.min(0.05, (ahora - antes) / 1000); antes = ahora;
  const i = avance(inicio); let fondo = false;
  if (i.r.bottom > 0) galeria?.pinta(ahora, dt);
  const f = cierre.getBoundingClientRect(), hayFinal = !!final && f.top < innerHeight * .75;
  if (hayFinal) final!.pinta(ahora, dt);
  if (!i.cerca && !hayFinal) { if (!letras.paused) letras.pause(); } else if (letras.paused && !calma && !document.hidden) anda(letras);
  hunde(dt);
  for (const { s, v, t } of abren) {
    const a = avance(s); if (!a.cerca) continue;
    const k = calma ? 1 : suave(0.25, 1.35, a.llega + a.p * 0.6); v.style.setProperty('--a', (1 - k).toFixed(4)); texto(t, calma ? 1 : suave(0.8, 1, k));
  }
  for (const s of oscuras) { const r = s.getBoundingClientRect(); if (r.top < 30 && r.bottom > 40) fondo = true; }
  barra.classList.toggle('claro', fondo); barra.classList.toggle('solida', !fondo && i.r.bottom < 60);
  if (Math.abs(scrollY - altura) > 6) { barra.classList.toggle('fuera', scrollY > altura && i.r.bottom < 60); altura = scrollY; } // al bajar deja ver; al subir vuelve
  requestAnimationFrame(cuadro);
}
requestAnimationFrame(cuadro);

// Los títulos gigantes se dibujan una vez al cargar, invisibles: así no dan un tirón cuando aparecen.
{ const e = abren[0].t.cloneNode(true) as HTMLElement; e.setAttribute('aria-hidden', 'true'); e.inert = true; e.style.cssText = 'position:fixed;opacity:.004;z-index:-1;pointer-events:none'; document.body.append(e); let n = 0; const paso = () => { texto(e, .05 + (n % 12) * .08); if (n++ < 40) requestAnimationFrame(paso); else e.remove(); }; void document.fonts.ready.then(paso); }
