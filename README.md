<p align="center"><a href="https://drayzu.github.io/"><img src="public/og.jpg" width="100%" alt="DIEGO REYES calado en una pared blanca. Detrás de cada letra se mueve un proyecto."></a></p>

El portafolio de Diego Reyes: [drayzu.github.io](https://drayzu.github.io/). Cada letra del nombre es una ventana a un proyecto, y al bajar la cámara entra por la D.

<details>
<summary><sub>Cómo está hecho</sub></summary>
<br>

- Three.js, TypeScript y Vite. Las letras salen de los contornos de [Archivo](https://github.com/Omnibus-Type/Archivo) (`npm run letras`), y las diez ventanas comparten un solo video.
- Español e inglés. Respeta `prefers-reduced-motion` y se lee sin WebGL.
- `npm install`, `npm run dev`. Subir a `main` publica en GitHub Pages; `npm run deploy:dcc` publica la misma página en users.dcc.uchile.cl/~direyes.
- `node herramientas/fotos.mjs <carpeta> [ancho] [alto]` fotografía el recorrido completo.

</details>
