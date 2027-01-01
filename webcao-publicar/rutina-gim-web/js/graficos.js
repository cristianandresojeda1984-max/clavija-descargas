// Rutina Gim (web). Desarrollado por Cristian Ojeda.
// Gráficos (en SVG, se adaptan al ancho) y el reloj del descanso.

import { h, C, Fmt } from './ui.js';

const NS = 'http://www.w3.org/2000/svg';
function s(tag, at, ...hijos) {
  const e = document.createElementNS(NS, tag);
  for (const k in at) e.setAttribute(k, at[k]);
  hijos.forEach(c => c && e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c));
  return e;
}

/** Contenedor que dibuja cuando sabe su ancho, y de nuevo si cambia. */
function adaptable(alto, dibujar) {
  const caja = h('div.grafico', { style: { height: alto + 'px' } });
  let ancho = 0;
  const pintar = () => {
    const w = caja.clientWidth; if (!w || w === ancho) return;
    ancho = w; caja.textContent = '';
    const svg = s('svg', { width: w, height: alto, viewBox: `0 0 ${w} ${alto}` });
    dibujar(svg, w, alto); caja.appendChild(svg);
  };
  if ('ResizeObserver' in window) new ResizeObserver(pintar).observe(caja);
  requestAnimationFrame(pintar);
  return caja;
}

let idDegradado = 0;

/** Gráfico de línea con área degradada. puntos: [fecha, valor]. */
export function graficoLinea(puntos, color = C.ACENTO) {
  return adaptable(180, (svg, W, H) => {
    if (!puntos.length) return;
    const izq = 4, der = W - 44, arr = 12, aba = H - 22;
    let min = Math.min(...puntos.map(p => p[1])), max = Math.max(...puntos.map(p => p[1]));
    if (max - min < 1e-6) { min -= 1; max += 1; }
    const m = (max - min) * 0.15; min -= m; max += m;
    const x = i => puntos.length === 1 ? (izq + der) / 2 : izq + (der - izq) * i / (puntos.length - 1);
    const y = v => aba - (aba - arr) * ((v - min) / (max - min));
    for (let k = 0; k <= 2; k++) {
      const v = min + (max - min) * k / 2, yy = y(v);
      svg.appendChild(s('line', { x1: izq, y1: yy, x2: der, y2: yy, stroke: C.LINEA, 'stroke-width': 1 }));
      svg.appendChild(s('text', { x: der + 6, y: yy + 4, fill: C.TEXTO3, 'font-size': 11 }, Fmt.kg(Math.round(v * 10) / 10)));
    }
    const id = 'dg' + (++idDegradado);
    svg.appendChild(s('defs', {}, s('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 },
      s('stop', { offset: 0, 'stop-color': color, 'stop-opacity': 0.33 }), s('stop', { offset: 1, 'stop-color': color, 'stop-opacity': 0 }))));
    const pts = puntos.map((p, i) => `${x(i).toFixed(1)},${y(p[1]).toFixed(1)}`);
    svg.appendChild(s('path', { d: `M${x(0)},${aba}L${pts.join('L')}L${x(puntos.length - 1)},${aba}Z`, fill: `url(#${id})` }));
    svg.appendChild(s('path', { d: 'M' + pts.join('L'), fill: 'none', stroke: color, 'stroke-width': 2.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
    if (puntos.length <= 40) puntos.forEach((p, i) => {
      svg.appendChild(s('circle', { cx: x(i), cy: y(p[1]), r: 4.5, fill: color }));
      svg.appendChild(s('circle', { cx: x(i), cy: y(p[1]), r: 2, fill: C.SUP }));
    });
    svg.appendChild(s('text', { x: izq, y: H - 4, fill: C.TEXTO3, 'font-size': 11 }, Fmt.fechaAnio(puntos[0][0])));
    if (puntos.length > 1) svg.appendChild(s('text', { x: der, y: H - 4, fill: C.TEXTO3, 'font-size': 11, 'text-anchor': 'end' }, Fmt.fechaAnio(puntos[puntos.length - 1][0])));
  });
}

/** Barras verticales con etiqueta abajo. La última se resalta. */
export function graficoBarras(valores, etiquetas) {
  const corto = v => v >= 1000 ? Fmt.kg(Math.round(v / 100) / 10) + 'k' : Fmt.miles(v);
  return adaptable(160, (svg, W, H) => {
    const max = Math.max(1, ...valores), n = valores.length, ancho = W / n, aba = H - 22, arr = 18;
    valores.forEach((v, i) => {
      const cx = ancho * i + ancho / 2, bw = ancho * 0.56;
      const hh = Math.max(3, (aba - arr) * (v / max));
      svg.appendChild(s('rect', { x: cx - bw / 2, y: aba - hh, width: bw, height: hh, rx: 6, fill: i === n - 1 ? C.ACENTO : C.SUP2 }));
      svg.appendChild(s('text', { x: cx, y: H - 5, fill: C.TEXTO3, 'font-size': 11, 'text-anchor': 'middle' }, etiquetas[i] || ''));
      if (v > 0) svg.appendChild(s('text', { x: cx, y: aba - hh - 5, fill: C.TEXTO2, 'font-size': 10.5, 'text-anchor': 'middle' }, corto(v)));
    });
  });
}

/** Barra horizontal simple de progreso (para series por músculo). */
export function barraFina(fraccion, color = C.ACENTO) {
  return h('div.barra-fina', null, h('div', { style: { width: (Math.min(1, Math.max(0.02, fraccion)) * 100) + '%', background: color } }));
}

/** Reloj del descanso: un aro que se vacía y el tiempo enorme en el medio. Ocupa todo el lugar que le den. */
export function relojCircular() {
  const el = h('div.reloj');
  const svg = s('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'xMidYMid meet' });
  const R = 46.5, L = 2 * Math.PI * R;
  const fondo = s('circle', { cx: 50, cy: 50, r: R, fill: 'none', stroke: 'var(--sup)', 'stroke-width': 7 });
  const aro = s('circle', { cx: 50, cy: 50, r: R, fill: 'none', stroke: 'var(--acento)', 'stroke-width': 7, 'stroke-linecap': 'round',
    'stroke-dasharray': `${L} ${L}`, transform: 'rotate(-90 50 50)' });
  const arriba = s('text', { x: 50, y: 30, 'text-anchor': 'middle', fill: 'var(--texto2)', 'font-size': 6.5, 'font-weight': 600, 'letter-spacing': '.3' }, 'DESCANSO');
  const tiempo = s('text', { x: 50, y: 50, 'text-anchor': 'middle', 'dominant-baseline': 'central', fill: 'var(--texto)', 'font-size': 33, 'font-weight': 700, class: 'cifras' }, '0:00');
  const abajo = s('text', { x: 50, y: 79, 'text-anchor': 'middle', fill: 'var(--texto2)', 'font-size': 6.5, 'font-weight': 500 }, '');
  svg.append(fondo, aro, arriba, tiempo, abajo);
  el.appendChild(svg);
  el.fijar = (resta, total, queda) => {
    const t = Fmt.reloj(resta);
    tiempo.textContent = t; tiempo.setAttribute('font-size', t.length > 4 ? 27 : 33);
    abajo.textContent = 'de ' + Fmt.reloj(Math.max(1, total));
    aro.setAttribute('stroke-dashoffset', String(L * (1 - Math.min(1, Math.max(0, queda)))));
    // Con nada que mostrar, el aro con el extremo redondeado deja un punto: se oculta.
    aro.style.opacity = queda <= 0.002 ? 0 : 1;
  };
  return el;
}
