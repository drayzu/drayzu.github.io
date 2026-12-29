// Los nichos: cuadros hundidos en la misma pared de la portada. El fondo de cada uno está más atrás, y los cantos se ven según dónde queda el ojo.
const HONDO = 0.052; // cuánto se achica el fondo visto desde el ojo
type Nicho = { caja: HTMLElement; cantos: HTMLElement; obra: HTMLElement; video: HTMLVideoElement | null; luz: number[] };

export function nichos(calma: boolean) {
  const todos: Nicho[] = [...document.querySelectorAll<HTMLElement>('.nicho')].map((caja) => ({ caja, cantos: caja.querySelector<HTMLElement>('.cantos')!, obra: caja.querySelector<HTMLElement>('img, video')!, video: caja.querySelector('video'), luz: [0, 0, 0] }));
  const muestra = Object.assign(document.createElement('canvas'), { width: 6, height: 3 }).getContext('2d', { willReadFrequently: true })!;
  let mx = 0, my = 0, sx = 0, sy = 0, turno = 0;
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; } });
  return (dt: number) => {
    const k = Math.min(1, dt * 4); sx += (mx - sx) * k; sy += (my - sy) * k; turno++;
    const ojoX = innerWidth * (.5 + (calma ? 0 : sx * .5)), ojoY = innerHeight * (.5 + (calma ? 0 : sy * .4));
    for (const n of todos) {
      const r = n.caja.getBoundingClientRect(); if (r.bottom < -50 || r.top > innerHeight + 50) continue;
      // El fondo nunca se esconde tras el borde: así no se corta ningún texto.
      const w = r.width, h = r.height, entre = (v: number, tope: number) => Math.min(tope, Math.max(0, v));
      const i = entre((ojoX - r.left) * HONDO, w * HONDO), a = entre((ojoY - r.top) * HONDO, h * HONDO), d = w - w * HONDO + i, b = h - h * HONDO + a;
      const caras = [[0, 0, w, 0, d, a, i, a], [w, 0, w, h, d, b, d, a], [w, h, 0, h, i, b, d, b], [0, h, 0, 0, i, a, i, b]];
      caras.forEach((p, q) => { (n.cantos.children[q] as HTMLElement).style.clipPath = `polygon(${[0, 2, 4, 6].map((j) => `${p[j].toFixed(1)}px ${p[j + 1].toFixed(1)}px`).join(',')})`; });
      n.cantos.style.setProperty('--gx', `${(w * HONDO).toFixed(1)}px`); n.cantos.style.setProperty('--gy', `${(h * HONDO).toFixed(1)}px`);
      n.obra.style.transform = `translate(${i.toFixed(2)}px, ${a.toFixed(2)}px) scale(${1 - HONDO})`;
      // La luz de la película tiñe los cantos.
      if (n.video && n.video.readyState >= 2 && turno % 6 === 0) {
        muestra.drawImage(n.video, 0, 0, 6, 3); const d = muestra.getImageData(0, 0, 6, 3).data, s = [0, 0, 0];
        for (let i = 0; i < d.length; i += 4) for (let c = 0; c < 3; c++) s[c] += d[i + c] / 18;
        n.luz = n.luz.map((v, c) => v + (s[c] - v) * .25); n.cantos.style.setProperty('--brillo', n.luz.map((v) => Math.min(255, 70 + v * 2.4).toFixed(0)).join(' '));
      }
    }
  };
}
