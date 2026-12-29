// Saca de Archivo (variable) los contornos de DIEGO REYES y de las palabras del cierre, en ancho y en angosto, para las ventanas de la portada.
import * as fontkit from 'fontkit';
import { writeFileSync } from 'node:fs';
const base = fontkit.openSync('node_modules/@fontsource-variable/archivo/files/archivo-latin-standard-normal.woff2');
const r = (v) => Math.round(v * 10) / 10, todo = {};
for (const [nombre, wdth] of [['ancha', 125], ['angosta', 62]]) {
  const f = base.getVariation({ wght: 900, wdth }), g = {};
  for (const c of "DIEGORYSHABLMTK'") {
    const l = f.layout(c), { path } = l.glyphs[0], b = path.bbox;
    g[c] = { caja: [b.minX, b.minY, b.maxX, b.maxY].map(r), trazo: path.commands.map(({ command, args }) => [{ moveTo: 'M', lineTo: 'L', quadraticCurveTo: 'Q', bezierCurveTo: 'C', closePath: 'Z' }[command], ...args.map(r)]) };
  }
  todo[nombre] = { alto: f.capHeight, letras: g };
}
writeFileSync('src/letras.json', JSON.stringify(todo));
for (const k in todo) console.log(k, todo[k].alto, Object.entries(todo[k].letras).map(([c, v]) => c + ':' + v.caja.join('/') + ' ' + v.trazo.filter((x) => x[0] === 'M').length).join('  '));
