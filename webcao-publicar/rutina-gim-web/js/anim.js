// Rutina Gim (web). Desarrollado por Cristian Ojeda.
// Animaciones de los ejercicios: las mismas tiras hechas en 3D (Blender) de la app Android, 12 cuadros por
// ejercicio y por muñeco (hombre / mujer), con una máscara para teñir el pelo del color elegido.

import { Datos, ejercicio } from './modelo.js';
import { GUIA } from './datos-base.js';
import { ANIM } from './anim-lista.js';
import { h, texto, etiqueta, Ventana, vivo, alfa, C } from './ui.js';

export const LIENZO = '#EEF2F7';
const CUADROS = 12;
const CICLO = new Set(['cinta', 'paseo_granjero', 'bici', 'eliptico', 'remo_cardio', 'escaladora', 'soga']);
export const PELOS = [
  ['Castaño', '#5B3A25'], ['Castaño claro', '#8C5E3C'], ['Negro', '#262120'], ['Rubio', '#D9B16A'],
  ['Pelirrojo', '#B4532B'], ['Canoso', '#BDBDBD'], ['Rosa', '#E77FAE'], ['Azul', '#4C7BD9'],
];
const hayAnim = new Set(ANIM);

export const hay = id => hayAnim.has(id);
const genero = () => Datos.muneco === 1 ? 'm' : 'h';
export const colorPelo = () => (PELOS[Datos.pelo] || PELOS[0])[1];

// ---------- Tiras teñidas, guardadas en memoria (con límite, para que el iPhone no se quede sin memoria) ----------
const LIMITE = 60 * 1024 * 1024;
const cache = new Map(); // clave -> {lienzo, bytes}
let usados = 0;
const pendientes = new Map();

function tamCuadro(px) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  return Math.min(480, Math.max(60, Math.ceil(px * dpr / 20) * 20));
}

function cargarImagen(url) {
  return new Promise((ok, mal) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = mal; i.src = url; });
}

async function armarTira(id, g, col, f) {
  const base = await cargarImagen(`anim/${id}_${g}.webp`);
  let masc = null;
  try { masc = await cargarImagen(`anim/${id}_${g}_p.png`); } catch (_) { }
  const w = f * CUADROS, hh = f;
  const lienzo = document.createElement('canvas');
  lienzo.width = w; lienzo.height = hh;
  const cx = lienzo.getContext('2d', { willReadFrequently: true });
  cx.imageSmoothingQuality = 'high';
  cx.drawImage(base, 0, 0, w, hh);
  if (masc) {
    const m = document.createElement('canvas'); m.width = w; m.height = hh;
    const mx = m.getContext('2d', { willReadFrequently: true });
    mx.drawImage(masc, 0, 0, w, hh);
    const px = cx.getImageData(0, 0, w, hh), mk = mx.getImageData(0, 0, w, hh).data, d = px.data;
    const n = parseInt(col.slice(1), 16), cr = (n >> 16) & 255, cg = (n >> 8) & 255, cb = n & 255;
    for (let k = 0; k < d.length; k += 4) {
      const a = mk[k]; // la máscara es gris: el rojo alcanza
      if (a < 8) continue;
      const r = d[k], gg = d[k + 1], b = d[k + 2];
      const lum = (r * 77 + gg * 150 + b * 29) >> 8;
      const tr = Math.min(255, cr * lum / 150 | 0), tg = Math.min(255, cg * lum / 150 | 0), tb = Math.min(255, cb * lum / 150 | 0);
      d[k] = r + ((tr - r) * a / 255 | 0); d[k + 1] = gg + ((tg - gg) * a / 255 | 0); d[k + 2] = b + ((tb - b) * a / 255 | 0);
    }
    cx.putImageData(px, 0, 0);
    m.width = 0; m.height = 0;
  }
  return lienzo;
}

function guardarEnCache(k, lienzo) {
  const bytes = lienzo.width * lienzo.height * 4;
  cache.set(k, { lienzo, bytes }); usados += bytes;
  for (const [kk, v] of cache) {
    if (usados <= LIMITE) break;
    if (kk === k) continue;
    cache.delete(kk); usados -= v.bytes; v.lienzo.width = 0; v.lienzo.height = 0;
  }
}

function tira(id, f, listo) {
  const k = `${id}|${genero()}|${colorPelo()}|${f}`;
  const c = cache.get(k);
  if (c) { cache.delete(k); cache.set(k, c); return c.lienzo; } // queda como usado recién
  if (!pendientes.has(k)) {
    pendientes.set(k, []);
    armarTira(id, genero(), colorPelo(), f).then(l => guardarEnCache(k, l)).catch(() => { }).finally(() => {
      const l = pendientes.get(k) || []; pendientes.delete(k); l.forEach(fn => fn());
    });
  }
  pendientes.get(k).push(listo);
  return null;
}

export function olvidar() { for (const v of cache.values()) { v.lienzo.width = 0; } cache.clear(); usados = 0; }

// ---------- Vista animada: se mueve solo mientras está a la vista ----------
const vistas = new Set();
const todas = new Set();
// Limpieza: las vistas que ya no están en pantalla (se cerró la ventana o la pantalla) sueltan su memoria.
setInterval(() => {
  for (const v of todas) if (!v.el.isConnected) { todas.delete(v); vistas.delete(v); if (observador) observador.unobserve(v.el); v.lienzo.width = 0; v.lienzo.height = 0; }
}, 8000);
const observador = 'IntersectionObserver' in window ? new IntersectionObserver(entradas => {
  for (const e of entradas) { const v = e.target._anim; if (!v) continue; v.visible = e.isIntersecting; if (v.visible) { vistas.add(v); v.pedido = false; v.dibujar(true); } else vistas.delete(v); }
  arrancar();
}, { rootMargin: '80px' }) : null;

let corriendo = false;
function bucle() {
  if (!vistas.size || document.hidden) { corriendo = false; return; }
  for (const v of vistas) { if (!v.el.isConnected) { vistas.delete(v); observador && observador.unobserve(v.el); continue; } v.dibujar(false); }
  requestAnimationFrame(bucle);
}
function arrancar() { if (!corriendo && vistas.size && !document.hidden) { corriendo = true; requestAnimationFrame(bucle); } }
document.addEventListener('visibilitychange', arrancar);

class VistaAnimada {
  constructor(id, radio) {
    this.id = id; this.ciclo = CICLO.has(id); this.desfase = Math.random() * 2000 | 0;
    this.ultimo = -1; this.visible = false;
    this.lienzo = h('canvas');
    this.el = h('div.anim', { style: { borderRadius: radio + 'px' } }, this.lienzo);
    this.el._anim = this;
    todas.add(this);
    if (observador) observador.observe(this.el); else { this.visible = true; vistas.add(this); setTimeout(arrancar, 0); }
  }
  cuadro() {
    const t = performance.now() + this.desfase;
    if (this.ciclo) return Math.floor(t / 85) % CUADROS;
    const k = Math.floor(t / 75) % (2 * CUADROS - 2);
    return k < CUADROS ? k : 2 * CUADROS - 2 - k;
  }
  dibujar(forzar) {
    const w = this.el.clientWidth, hh = this.el.clientHeight;
    if (!w || !hh) return;
    const lado = Math.min(w, hh), f = tamCuadro(lado);
    if (this.esperando) return;
    const t = tira(this.id, f, () => { this.esperando = false; this.ultimo = -1; if (this.visible) { vistas.add(this); this.dibujar(true); arrancar(); } });
    if (!t) { this.esperando = true; return; }
    const i = this.cuadro();
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const W = Math.round(w * dpr), H = Math.round(hh * dpr);
    if (this.lienzo.width !== W || this.lienzo.height !== H) { this.lienzo.width = W; this.lienzo.height = H; this.ultimo = -1; }
    if (!forzar && i === this.ultimo && this.tira === t) return;
    this.ultimo = i; this.tira = t;
    const cx = this.lienzo.getContext('2d');
    cx.fillStyle = LIENZO; cx.fillRect(0, 0, W, H);
    const L = Math.min(W, H);
    cx.imageSmoothingQuality = 'high';
    cx.drawImage(t, i * f, 0, f, f, (W - L) / 2, (H - L) / 2, L, L);
  }
}

/** Vuelve a dibujar todo (por ejemplo, al cambiar el muñeco o el pelo). */
export function repintarTodas() { for (const v of vistas) { v.ultimo = -1; v.dibujar(true); } }

export function vistaAnimada(id, radio = 20) { return new VistaAnimada(id, radio).el; }

const COLORES_MUSCULO = { Pecho: '#FF8A65', Espalda: '#6CC7FF', Piernas: '#C5F25E', 'Glúteos': '#FF7EB6', Hombros: '#FFC34D', 'Bíceps': '#B49CFF',
  'Tríceps': '#7CE0C3', Abdominales: '#FFB067', Antebrazos: '#9FB4FF', Cardio: '#FF6B6B' };

/** Círculo con la inicial del grupo muscular, con un color por grupo. */
export function inicialMusculo(musculo, tam = 40) {
  const col = vivo(COLORES_MUSCULO[musculo] || C.TEXTO2);
  const fondo = col.startsWith('#') ? alfa(col, 0x24) : col.replace('rgb(', 'rgba(').replace(')', ',.14)');
  return h('div.inicial', { style: { width: tam + 'px', height: tam + 'px', color: col, background: fondo } }, musculo.slice(0, 2));
}

/** Dibujo animado chico del ejercicio; si es uno creado por el usuario, las iniciales del músculo. */
export function miniatura(ej, tam = 48, guiaAlTocar = false) {
  if (!hay(ej.id)) return inicialMusculo(ej.musculo, tam);
  const el = vistaAnimada(ej.id, tam * 0.24);
  el.style.width = tam + 'px'; el.style.height = tam + 'px'; el.classList.add('mini');
  el.setAttribute('aria-label', ej.nombre); el.setAttribute('role', 'img');
  if (guiaAlTocar) { el.classList.add('tocable'); el.addEventListener('click', e => { e.stopPropagation(); verGuia(ej.id); }); }
  return el;
}

/** Arma la explicación (animación grande, pasos, consejos y músculos) dentro de col. Devuelve false si no tiene. */
export function armarGuia(col, id, alto = 300) {
  const g = GUIA[id];
  if (!hay(id) && !g) return false;
  if (hay(id)) { const a = vistaAnimada(id, 22); a.style.height = alto + 'px'; a.classList.add('grande'); col.appendChild(a); }
  if (!g) return true;
  col.append(etiqueta('Trabaja'), texto(g.musculos, 'guia-musculos'), etiqueta('Cómo se hace'));
  g.pasos.forEach((p, i) => col.appendChild(h('div.paso', null, h('div.paso-n', null, String(i + 1)), h('div.paso-t', null, p))));
  if (g.consejos.length) {
    col.appendChild(h('div.etiqueta.oro.separado', null, 'Consejos'));
    g.consejos.forEach(c => col.appendChild(h('div.consejo', null, '•  ' + c)));
  }
  return true;
}

/** Ventana con la explicación del ejercicio. */
export function verGuia(id) {
  const ej = ejercicio(id);
  const col = h('div');
  if (!armarGuia(col, id, 280)) col.appendChild(texto('Este ejercicio lo creaste vos, así que no tiene explicación.', 'gris'));
  const v = new Ventana(ej.nombre).agregar(col).boton('Listo', 1);
  v.sinFoco = true; v.mostrar();
}
