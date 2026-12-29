// La pared: DIEGO REYES calado en un muro blanco. Detrás de cada letra se mueve un proyecto.
import * as THREE from 'three';
import datos from './letras.json';

THREE.ColorManagement.enabled = false; // los colores van tal como se escriben

type Orden = [string, ...number[]];
type Fuente = { alto: number; letras: Record<string, { caja: number[]; trazo: Orden[] }> };

const NOMBRE = ['DIEGO', 'REYES'];
/** Qué proyecto va detrás de cada letra del cierre: los más oscuros primero, para que se lea contra la pared. */
export const ORDEN_CIERRE = [4, 9, 2, 5, 3, 8, 7, 6, 1, 0];
const PARED = new THREE.Color('#eceef0');

function contornos(trazo: Orden[], k: number, dx: number, dy: number): THREE.Vector2[][] {
  const salida: THREE.Vector2[][] = []; let c: THREE.Path | null = null;
  const x = (v: number) => v * k + dx, y = (v: number) => v * k + dy;
  const cierra = () => { if (!c) return; const p = c.getPoints(14).filter((a, i, t) => !i || a.distanceTo(t[i - 1]) > 1e-5); if (p[0].distanceTo(p[p.length - 1]) < 1e-5) p.pop(); salida.push(p); c = null; };
  for (const [o, ...n] of trazo) {
    if (o === 'M') { cierra(); c = new THREE.Path(); c.moveTo(x(n[0]), y(n[1])); }
    else if (o === 'L') c!.lineTo(x(n[0]), y(n[1]));
    else if (o === 'Q') c!.quadraticCurveTo(x(n[0]), y(n[1]), x(n[2]), y(n[3]));
    else if (o === 'C') c!.bezierCurveTo(x(n[0]), y(n[1]), x(n[2]), y(n[3]), x(n[4]), y(n[5]));
    else cierra();
  }
  cierra();
  return salida.sort((a, b) => Math.abs(THREE.ShapeUtils.area(b)) - Math.abs(THREE.ShapeUtils.area(a)));
}

// Lo que se ve por la ventana está más atrás que la ventana: el rayo sigue hasta el fondo, y por eso hay paralaje.
const FONDO = /* glsl */`
  uniform sampler2D mosaico, pelicula; uniform vec3 pared, ojo; uniform vec2 celda; uniform vec4 caja;
  uniform float abre, foco, entra, esD, listoP, aspecto; uniform vec2 pantalla;
  vec3 mira(vec2 q) {
    vec2 u = (q - caja.xy) / (caja.zw - caja.xy), r = vec2(caja.z - caja.x, caja.w - caja.y);
    float a = (r.x / r.y) / .75; u -= .5; if (a > 1.) u.y /= a; else u.x *= a;
    u = u * .8 + .5; u = 1. - abs(1. - abs(u)); u = clamp(u, .004, .996); // al pasarse del borde, se refleja
    vec3 m = texture2D(mosaico, vec2((celda.x + u.x) / 5., 1. - (celda.y + 1. - u.y) / 2.)).rgb;
    if (esD > .5 && listoP > .5) {
      vec2 p = vec2(.5 + (u.x - .5) * .42, u.y);
      vec2 s = gl_FragCoord.xy / pantalla - .5; float w = aspecto / (16. / 9.); if (w > 1.) s.y /= w; else s.x *= w;
      m = texture2D(pelicula, mix(p, s + .5, smoothstep(.12, .8, entra))).rgb;
    }
    return m;
  }`;

export class Galeria {
  readonly renderer: THREE.WebGLRenderer;
  private escena = new THREE.Scene();
  private camara = new THREE.PerspectiveCamera(30, 1, 0.001, 20);
  private grupo = new THREE.Group();
  private comunes = { mosaico: { value: null as THREE.Texture | null }, pelicula: { value: null as THREE.Texture | null }, pared: { value: PARED }, ojo: { value: new THREE.Vector3() }, entra: { value: 0 }, listoP: { value: 0 }, pantalla: { value: new THREE.Vector2() }, aspecto: { value: 1 }, cierre: { value: 0 }, luz: { value: new THREE.Vector2(-0.3, 0.4) }, alto: { value: 0.5 } };
  private letras: { caja: THREE.Vector4; abre: { value: number }; foco: { value: number } }[] = [];
  private destino = new THREE.Vector2();
  private lejos = 3; private subida = 0; private ancha = true;
  private raton = new THREE.Vector2(); private suave = new THREE.Vector2();
  private hondo: number; // grosor del muro, con el ancho de la palabra = 1
  private nace = -1; sobre = -1; quieta = false;

  constructor(private lienzo: HTMLCanvasElement, private mosaico: HTMLVideoElement, private pelicula: HTMLVideoElement | null, private filas: string[] = NOMBRE) {
    this.hondo = pelicula ? 0.062 : 0.05; this.comunes.cierre.value = pelicula ? 0 : 1; // sin película no hay entrada: es el muro del cierre
    this.renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(PARED);
    for (const [v, u] of [[mosaico, 'mosaico'], [pelicula, 'pelicula']] as const) {
      if (!v) continue; const t = new THREE.VideoTexture(v); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
      this.comunes[u].value = t;
    }
    this.escena.add(this.grupo);
  }

  /** Cambia la palabra calada. */
  dice(filas: string[]) { if (filas.join() === this.filas.join()) return; this.filas = filas; this.letras = []; this.mide(); }

  mide() {
    const w = this.lienzo.clientWidth, h = this.lienzo.clientHeight, a = w / h, ancha = a > 1;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, w > 1800 ? 1.5 : 2));
    this.renderer.setSize(w, h, false);
    this.renderer.getDrawingBufferSize(this.comunes.pantalla.value); this.comunes.aspecto.value = a;
    this.camara.aspect = a; this.camara.updateProjectionMatrix();
    if (!this.letras.length || ancha !== this.ancha) this.arma(ancha);
    this.ancha = ancha;
    // El nombre ocupa casi todo el ancho; en pantallas bajas, manda el alto.
    const tan = Math.tan(THREE.MathUtils.degToRad(15)), alto = this.comunes.alto.value;
    this.lejos = Math.max(1 / (ancha ? 0.93 : 0.9) / (2 * tan * a), alto / (ancha ? 0.66 : 0.6) / (2 * tan));
    this.subida = (this.pelicula ? (ancha ? -0.045 : -0.03) : -0.1) * 2 * tan * this.lejos;
  }

  private arma(ancha: boolean) {
    this.grupo.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
    this.grupo.clear(); const antes = this.letras; this.letras = [];
    const f = (datos as unknown as Record<string, Fuente>)[ancha ? 'ancha' : 'angosta'], aire = ancha ? 26 : 16;
    const mide = (c: string) => (c === ' ' ? 190 : f.letras[c].caja[2] - f.letras[c].caja[0]); let cual = 0;
    const filas = this.filas.map((t) => { const suma = [...t].reduce((s, c) => s + mide(c), 0) + aire * (t.length - 1); return { t, k: 1 / suma }; });
    const paso = ancha ? 0.018 : 0.026, altos = filas.map((r) => f.alto * r.k), total = altos.reduce((a, b) => a + b, 0) + paso * (altos.length - 1);
    this.comunes.alto.value = total;
    const muro = new THREE.Shape([[-6, -6], [6, -6], [6, 6], [-6, 6]].map(([x, y]) => new THREE.Vector2(x, y)));
    const islas: THREE.Shape[] = [];
    filas.forEach(({ t, k }, fila) => {
      let x = -0.5; const y = fila ? -total / 2 : total / 2 - altos[0];
      [...t].forEach((c) => {
        if (c === ' ') { x += (mide(c) + aire) * k; return; }
        const g = f.letras[c], partes = contornos(g.trazo, k, x - g.caja[0] * k, y), n = cual++, m = this.pelicula ? n : ORDEN_CIERRE[n % 10];
        const caja = new THREE.Vector4(x, y + g.caja[1] * k, x + (g.caja[2] - g.caja[0]) * k, y + g.caja[3] * k);
        const abre = antes[n]?.abre ?? { value: 0 }, foco = antes[n]?.foco ?? { value: 1 };
        this.letras.push({ caja, abre, foco });
        if (!n) this.destino.set(caja.x + (caja.z - caja.x) * (ancha ? 0.135 : 0.16), (caja.y + caja.w) / 2);
        x += (g.caja[2] - g.caja[0] + aire) * k;
        const hueco = new THREE.Shape(partes[0]); hueco.holes = partes.slice(1).map((p) => new THREE.Path(p));
        muro.holes.push(new THREE.Path(partes[0])); partes.slice(1).forEach((p) => islas.push(new THREE.Shape(p)));
        const u = { ...this.comunes, abre, foco, caja: { value: caja }, celda: { value: new THREE.Vector2(m % 5, Math.floor(m / 5)) }, esD: { value: n || !this.pelicula ? 0 : 1 } };
        const ventana = new THREE.Mesh(new THREE.ShapeGeometry(hueco, 14), new THREE.ShaderMaterial({ uniforms: u,
          vertexShader: `varying vec3 v; void main(){ v = position; v.z = -${this.hondo}; gl_Position = projectionMatrix * modelViewMatrix * vec4(v, 1.); }`,
          fragmentShader: FONDO + `varying vec3 v; void main(){ vec3 d = v - ojo, m = vec3((caja.xy + caja.zw) * .5, v.z) - ojo; vec2 q = v.xy + (d.xy / max(-d.z, .02) - .72 * m.xy / max(-m.z, .02)) * .1 * (1. - smoothstep(0., .4, entra));
            vec3 c = mira(q); float g = dot(c, vec3(.3, .6, .1)); c = mix(mix(vec3(g), pared, .82), c, foco); c = mix(pared * .93, c, abre); gl_FragColor = vec4(c, 1.); }` }));
        const cantos = new THREE.Mesh(this.cantos(partes), new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide,
          vertexShader: `attribute vec2 n; varying vec3 v; varying vec2 w; void main(){ v = position; w = n; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
          fragmentShader: FONDO + `varying vec3 v; varying vec2 w; void main(){
            float t = clamp(-v.z / ${this.hondo}, 0., 1.), l = dot(normalize(w), normalize(vec2(.5, -.86)));
            vec3 b = vec3(0.); for (int i = 0; i < 4; i++) b += mira(v.xy + w * (.012 + .022 * float(i))); b *= .25;
            vec3 c = pared * (.80 + .16 * l) * (1. - .16 * t);
            c = mix(c, c * .35 + b * 1.15, foco * abre * (.22 + .72 * t * t)); gl_FragColor = vec4(mix(c, b, smoothstep(.55, .9, entra) * esD), 1.); }` }));
        this.grupo.add(ventana, cantos);
      });
    });
    const frente = new THREE.ShaderMaterial({ uniforms: this.comunes,
      vertexShader: `varying vec3 v; void main(){ v = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      fragmentShader: `uniform vec3 pared; uniform vec2 luz, pantalla; uniform float cierre; varying vec3 v; void main(){ float d = distance(v.xy, luz), y = gl_FragCoord.y / pantalla.y, b = smoothstep(0., .3, y) * smoothstep(1., .7, y);
        gl_FragColor = vec4(pared * mix(.972 + .05 * exp(-d * d * 3.5), 1. + b * .035 * (exp(-d * d * 5.) - .45), cierre), 1.); }` });
    this.grupo.add(new THREE.Mesh(new THREE.ShapeGeometry([muro, ...islas], 1), frente));
  }

  private cantos(partes: THREE.Vector2[][]) {
    const p: number[] = [], n: number[] = [];
    partes.forEach((c, i) => {
      const s = Math.sign(THREE.ShapeUtils.area(c)) * (i ? -1 : 1);
      c.forEach((a, j) => {
        const b = c[(j + 1) % c.length], l = a.distanceTo(b) || 1, nx = -(b.y - a.y) / l * s, ny = (b.x - a.x) / l * s;
        for (const [q, z] of [[a, 0], [b, 0], [b, -this.hondo], [a, 0], [b, -this.hondo], [a, -this.hondo]] as const) { p.push(q.x, q.y, z); n.push(nx, ny); }
      });
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('n', new THREE.Float32BufferAttribute(n, 2));
    return g;
  }

  apunta(x: number, y: number) { this.raton.set(x * 2 - 1, 1 - y * 2); }

  /** Qué letra hay bajo un punto de la pantalla (0 a 1), o -1. */
  letraEn(x: number, y: number) {
    const v = new THREE.Vector3(x * 2 - 1, 1 - y * 2, 0.5).unproject(this.camara).sub(this.camara.position);
    const t = -this.camara.position.z / v.z, px = this.camara.position.x + v.x * t, py = this.camara.position.y + v.y * t;
    return this.letras.findIndex(({ caja: c }) => px > c.x && px < c.z && py > c.y && py < c.w);
  }

  pinta(ahora: number, dt: number, entra: number) {
    if (this.nace < 0 && this.mosaico.readyState >= 2) this.nace = ahora;
    const e = this.nace < 0 ? 0 : (ahora - this.nace) / 1000;
    this.letras.forEach((l, i) => {
      const x = this.quieta ? (e > 0 ? 1 : 0) : THREE.MathUtils.clamp((e - 0.15 - (i % 5) * 0.09 - Math.floor(i / 5) * (this.pelicula ? 0.16 : 0.45)) / 1.1, 0, 1);
      l.abre.value = 1 - (1 - x) ** 3;
      l.foco.value += ((this.sobre < 0 || this.sobre === i || entra > 0.02 ? 1 : 0) - l.foco.value) * Math.min(1, dt * 7);
    });
    this.suave.lerp(this.raton, Math.min(1, dt * 3));
    const s = ahora / 1000, vaiven = this.quieta ? 0 : 1 - entra;
    const mx = (this.suave.x * 0.2 + Math.sin(s * 0.35) * 0.045) * vaiven, my = (this.suave.y * 0.13 + Math.cos(s * 0.28) * 0.03) * vaiven;
    // Primero se centra en el palo de la D; después entra.
    const k = entra * entra * (3 - 2 * entra);
    const z = Math.exp(THREE.MathUtils.lerp(Math.log(this.lejos + this.hondo), Math.log(0.006), k)) - this.hondo;
    // la D nunca se va hacia el borde: se centra al mismo ritmo en que se acerca
    const centra = 1 - ((z + this.hondo) / (this.lejos + this.hondo)) ** 1.5;
    const c = this.camara.position.set(THREE.MathUtils.lerp(mx, this.destino.x, centra), THREE.MathUtils.lerp(this.subida + my, this.destino.y, centra), z);
    this.camara.lookAt(THREE.MathUtils.lerp(mx * 0.12, this.destino.x, centra), THREE.MathUtils.lerp(this.subida + my * 0.12, this.destino.y, centra), z - Math.max(z, 0.05) - this.hondo);
    this.comunes.ojo.value.copy(c); this.comunes.entra.value = entra; this.comunes.listoP.value = this.pelicula && this.pelicula.readyState >= 2 ? 1 : 0;
    this.comunes.luz.value.set(this.suave.x * 0.55, this.suave.y * 0.4);
    this.renderer.render(this.escena, this.camara);
  }
}
