// Fotos de la página en varios puntos del recorrido, sin ventana y con la tarjeta gráfica.
//   node herramientas/fotos.mjs <carpeta> [ancho] [alto] [ruta] [puntos: 'inicio@0.3' o '#id']
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { setTimeout as pausa } from 'node:timers/promises';
const [dir, w = 1600, h = 900, ruta = 'http://localhost:5320/', puntos = '0,.12,.3,.45,.75,#horizontes,#maipu,#dashai,#lejos@.2,#lejos@1,#drai,#pc@1,#atlas,#contacto'] = process.argv.slice(2);
mkdirSync(dir, { recursive: true });
const puerto = 20000 + Math.floor(Math.random() * 20000);
const c = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${puerto}`, `--user-data-dir=${tmpdir()}/portafolio-${puerto}`, `--window-size=${w},${h}`, '--use-angle=d3d11', '--ignore-gpu-blocklist', '--hide-scrollbars', '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: 'ignore' });
let t; for (let i = 0; i < 60 && !t; i++) { await pausa(150); try { t = (await (await fetch(`http://127.0.0.1:${puerto}/json/list`)).json()).find((x) => x.type === 'page'); } catch { /* todavía no */ } }
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const espera = new Map(), errores = [];
ws.onmessage = (e) => { const m = JSON.parse(e.data); espera.get(m.id)?.(m.result); espera.delete(m.id); if (m.method === 'Runtime.exceptionThrown') errores.push(m.params.exceptionDetails.exception?.description); if (m.method === 'Log.entryAdded' && m.params.entry.level !== 'info') errores.push(m.params.entry.text + ' ' + (m.params.entry.url ?? '')); };
const manda = (method, params = {}) => new Promise((r) => { espera.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const js = async (expression) => (await manda('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.value;
await manda('Runtime.enable'); await manda('Log.enable');
await manda('Emulation.setDeviceMetricsOverride', { width: +w, height: +h, deviceScaleFactor: 1, mobile: w < 760 });
if (process.env.CALMA) await manda('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
await manda('Page.navigate', { url: ruta }); await pausa(4200);
let n = 0; for (const p of puntos.split(',')) {
  await js(`(() => { document.documentElement.style.scrollBehavior = 'auto'; const p = ${JSON.stringify(p)}, [s, k] = p[0] === '#' ? p.split('@') : ['#inicio', p]; const e = document.querySelector(s), r = e.getBoundingClientRect(), y = r.top + scrollY; scrollTo(0, k === undefined ? y - Math.max(0, (innerHeight - r.height) / 2) : y + (r.height - innerHeight) * k); })()`);
  await pausa(1500); const f = await manda('Page.captureScreenshot', { format: 'jpeg', quality: 86 });
  writeFileSync(`${dir}/${String(n++).padStart(2, '0')}.jpg`, Buffer.from(f.data, 'base64'));
}
console.log('ancho sobrante', await js('document.documentElement.scrollWidth - innerWidth'), 'errores', errores, 'ms/cuadro', await js(`new Promise(r => { scrollTo(0,0); const l = []; let a = 0; const f = t => { if (a) l.push(t - a); a = t; l.length < 90 ? requestAnimationFrame(f) : r(l.sort((x, y) => x - y)[45].toFixed(1)); }; setTimeout(() => requestAnimationFrame(f), 800); })`));
await manda('Browser.close'); setTimeout(() => { c.kill(); process.exit(0); }, 300);
