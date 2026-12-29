# Magnetic · sitio web

Sitio de [magneticevents.co](https://magneticevents.co). Es una sola página, sin compilación: Netlify publica lo que llega a `main`.

| Archivo | Qué es |
|---|---|
| `index.html` | Los textos y los dibujos |
| `styles.css` | Colores, letra y movimiento. Comparte la base de geniality.com.co |
| `escenas.js` | El arte: la apertura, el salón, el puente, el cielo de hilos y el hilo que une la página |
| `arte-vivo.js` | «Del ruido al mensaje», copiado de `genpagemockup` sin cambios |
| `main.js` | Menú, textos que aparecen, videos y medición |

**El hilo** pasa por cada `<i class="paso">`. Para moverlo se cambian sus variables: `--x` y `--y` en computador, `--xm` y `--ym` en celular.

**Las cifras se dibujan completas:** 22 mesas, 186 luces en el puente, 7.572 hilos en el cielo y 2.164 encendidos. Si cambia una cifra, se cambia también en el dibujo.

`?semilla=5` repite siempre la misma apertura. En las vistas previas de Netlify no se envían datos de medición.
