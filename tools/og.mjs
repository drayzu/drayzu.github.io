// The picture each piece shows when its address is shared (1200×630): a frame of the journey, its name and its question.
//   node tools/og.mjs [piece ...]     (needs that piece's dev server; writes ../<Piece>/public/og.jpg)
import { mkdirSync, writeFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { abrir } from '../../Vida/tools/cromo.mjs';

// [port, number, question, accent, how to draw the frame]
const viaje = (b) => `(await viaje.listo(), viaje.sonda(${b}))`;
const OBRAS = {
  Espacio: [5181, '01', '¿Dónde estamos?', '#ff5b2e', "(await viaje.listo(), await viaje.trae([430]), viaje.sonda(430))"],
  Tiempo: [5191, '02', '¿Cuándo estamos?', '#8fb4ff', "(await prueba.foto('cruce'), prueba.pinta(prueba.viaje().find((x) => x[0] === 'cruce')[1] + 60, 80))"],
  Destino: [5197, '03', '¿Adónde podemos llegar?', '#6fe3c1', viaje(511.6)],
  Infinito: [5203, '04', '¿Qué hay más allá?', '#c9b4ff', viaje(131.1)],
  Mente: [5205, '05', '¿Quién mira?', '#ffd180', viaje(253)],
  Abismo: [5206, '06', '¿Para qué seguir?', '#ff6f91', 'viaje.pinta(680, 20)'],
  Vida: [5207, '07', '¿Qué hacemos con ella?', '#ffc4a3', viaje(13)],
};
const una = async (n, i) => {
  const [port, num, q, color, dibuja] = OBRAS[n], c = await abrir({ port: 9860 + i + (process.pid % 90), w: 1200, h: 630 });
  await c.send('Page.navigate', { url: `http://localhost:${port}/index.html?debug&cap=1200x630` });
  for (let k = 0; k < 400 && !(await c.evaluar("typeof viaje !== 'undefined' || typeof prueba !== 'undefined'")); k++) await sleep(150);
  const b = process.env.B ? dibuja.replace(/trae\(\[[\d.]+/, `trae([${process.env.B}`).replace(/sonda\([\d.]+/, `sonda(${process.env.B}`).replace(/pinta\(\d+/, `pinta(${process.env.B}`) : dibuja;
  await c.evaluar(`(async () => {
    const f = document.fonts; await Promise.all(['100px "Instrument Serif"', 'italic 40px "Instrument Serif"', '500 14px "Geist Mono Variable"'].map((x) => f.load(x, 'aé¿·')));
    const v = document.createElement('canvas'); v.width = 1200; v.height = 630;
    const d = ${b}; const s = [...document.querySelectorAll('canvas')].find((x) => x.id === 'scene' || x.id === 'gl') ?? document.querySelector('canvas');
    v.getContext('2d').drawImage(s, 0, 0, 1200, 630);
    const o = document.createElement('div');
    o.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#000;color:#ece7db;opacity:1';
    v.style.cssText = 'position:absolute;inset:0;width:1200px;height:630px;display:block'; o.append(v);
    const t = document.createElement('div');
    t.style.cssText = 'position:absolute;inset:0;padding:0 0 52px 64px;display:flex;flex-direction:column;justify-content:flex-end;background:radial-gradient(120% 90% at 0% 100%, rgba(0,0,0,.78), rgba(0,0,0,0) 62%)';
    t.innerHTML = '<p style="margin:0 0 4px;font:500 15px/1.6 \\'Geist Mono Variable\\',monospace;letter-spacing:.22em;color:${color}">HORIZONTES · ${num}</p><p style="margin:0;font:400 124px/1 \\'Instrument Serif\\',serif;letter-spacing:-.01em">${n}</p><p style="margin:14px 0 0;font:italic 400 38px/1.15 \\'Instrument Serif\\',serif;opacity:.86">${q}</p>';
    o.append(t); document.body.append(o); document.body.style.overflow = 'hidden';
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  })()`);
  const out = process.env.B ? `../../${n}/capturas/og-${process.env.B}.jpg` : `../../${n}/public/og.jpg`, f = fileURLToPath(new URL(out, import.meta.url));
  mkdirSync(fileURLToPath(new URL('.', new URL(out, import.meta.url))), { recursive: true });
  const j = await c.foto(86); writeFileSync(f, j);
  console.log(n, `${Math.round(j.length / 1024)} kB`, 'errores', await c.cerrar());
};
const l = process.argv.slice(2); await Promise.all((l.length ? l : Object.keys(OBRAS)).map(una)); process.exit(0);
