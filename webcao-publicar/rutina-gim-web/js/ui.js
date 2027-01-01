// Rutina Gim (web). Desarrollado por Cristian Ojeda.
// Piezas de pantalla con el mismo estilo de la app Android: colores, textos, botones, ventanas y pantallas.

import { Marca } from './marca.js';
import { Datos, inicioDia } from './modelo.js';

// ---------- Colores (cambian según Yo > Colores) ----------
export const TEMAS = ['Oscuro', 'Negro', 'Claro'];
/** nombre, color para fondo oscuro, color para fondo claro */
export const ACENTOS = [
  [Marca.GIMNASIO, Marca.COLOR, Marca.COLOR_CLARO],
  ['Lima', '#C5F25E', '#4D7C0F'],
  ['Naranja', '#FF9F43', '#C2410C'],
  ['Celeste', '#5CC8FF', '#0369A1'],
  ['Violeta', '#B49CFF', '#6D28D9'],
  ['Rosa', '#FF7EB6', '#BE185D'],
  ['Rojo', '#FF6B6B', '#B91C1C'],
  ['Turquesa', '#4FE3C1', '#0F766E'],
  ['Dorado', '#FFC34D', '#A16207'],
];

export const C = { claro: false };

export function aplicarTema() {
  const tema = Datos.tema, claro = tema === 2;
  C.claro = claro;
  const f = tema === 1 ? ['#000000', '#121214', '#1E1E22', '#2C2C31'] : claro ? ['#F3F5F8', '#FFFFFF', '#E9EDF2', '#DCE1E8'] : ['#0D1015', '#161B22', '#202733', '#2A3240'];
  const t = claro ? ['#111827', '#4B5563', '#8A94A6'] : ['#F2F4F7', '#98A2B3', '#667085'];
  const a = ACENTOS[Math.min(ACENTOS.length - 1, Math.max(0, Datos.acento))];
  const acento = claro ? a[2] : a[1];
  Object.assign(C, {
    FONDO: f[0], SUP: f[1], SUP2: f[2], LINEA: f[3], TEXTO: t[0], TEXTO2: t[1], TEXTO3: t[2], ACENTO: acento,
    SOBRE_ACENTO: claro ? '#FFFFFF' : '#10150A',
    ACENTO_SUAVE: alfa(acento, claro ? 0x22 : 0x1F),
    ORO: claro ? '#A16207' : '#FFC34D', ROJO: claro ? '#DC2626' : '#FF6B6B',
    CELESTE: claro ? '#0284C7' : '#6CC7FF', VIOLETA: claro ? '#7C3AED' : '#B49CFF',
  });
  const r = document.documentElement.style;
  const vars = { fondo: C.FONDO, sup: C.SUP, sup2: C.SUP2, linea: C.LINEA, texto: C.TEXTO, texto2: C.TEXTO2, texto3: C.TEXTO3, acento: C.ACENTO,
    'sobre-acento': C.SOBRE_ACENTO, 'acento-suave': C.ACENTO_SUAVE, oro: C.ORO, rojo: C.ROJO, celeste: C.CELESTE, violeta: C.VIOLETA,
    'oro-suave': alfa(C.ORO, 0x22), 'rojo-suave': alfa(C.ROJO, 0x1F), onda: claro ? 'rgba(0,0,0,.08)' : 'rgba(255,255,255,.10)' };
  for (const k in vars) r.setProperty('--' + k, vars[k]);
  document.documentElement.classList.toggle('claro', claro);
  const meta = document.querySelector('meta[name=theme-color]');
  if (meta) meta.setAttribute('content', C.FONDO);
}

/** Color con transparencia (alfa de 0 a 255). */
export function alfa(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${(a / 255).toFixed(3)})`;
}
/** Un color vivo, oscurecido si el fondo es claro (para que se lea). */
export function vivo(hex) {
  if (!C.claro) return hex;
  const n = parseInt(hex.slice(1), 16);
  const f = v => Math.floor(v * 0.62);
  return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

// ---------- Formatos ----------
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const DIAS3 = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MESES3 = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic'];
const may = s => s.charAt(0).toUpperCase() + s.slice(1);
const dec = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 });
const mil = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 });
const dos = n => String(n).padStart(2, '0');

export const Fmt = {
  kg: d => dec.format(d),
  miles: d => mil.format(d),
  seg: s => s >= 60 ? `${Math.floor(s / 60)}:${dos(s % 60)}` : `${s} s`,
  reloj: s => s >= 3600 ? `${Math.floor(s / 3600)}:${dos(Math.floor(s / 60) % 60)}:${dos(s % 60)}` : `${Math.floor(s / 60)}:${dos(s % 60)}`,
  duracion: m => m <= 0 ? '—' : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${dos(m % 60)} min`,
  fechaLarga: ms => { const d = new Date(ms); return may(`${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}`); },
  fechaCorta: ms => { const d = new Date(ms); return may(`${DIAS3[d.getDay()]} ${d.getDate()} ${MESES3[d.getMonth()]}`); },
  fechaAnio: ms => { const d = new Date(ms); return `${d.getDate()} ${MESES3[d.getMonth()]} ${d.getFullYear()}`; },
  mesAnio: ms => { const d = new Date(ms); return may(`${MESES[d.getMonth()]} ${d.getFullYear()}`); },
  hora: ms => { const d = new Date(ms); return `${dos(d.getHours())}:${dos(d.getMinutes())}`; },
  diaMes: ms => { const d = new Date(ms); return `${d.getDate()}/${d.getMonth() + 1}`; },
  relativa: ms => {
    const dias = Math.round((inicioDia(Date.now()) - inicioDia(ms)) / 86400000);
    return dias === 0 ? 'Hoy' : dias === 1 ? 'Ayer' : (dias >= 2 && dias <= 6) ? `Hace ${dias} días` : Fmt.fechaCorta(ms);
  },
  num: s => { const t = String(s).trim().replace(',', '.'); if (t === '' || !/^\d*\.?\d*$/.test(t)) return null; const v = parseFloat(t); return isFinite(v) ? v : null; },
  /** Número para poner dentro de un campo (sin separador de miles, coma decimal). */
  campo: d => d === 0 ? '' : Number.isInteger(d) ? String(d) : String(Math.round(d * 100) / 100).replace('.', ','),
  reps: (min, max) => max > min ? `${min}–${max}` : `${min}`,
};

// ---------- Armar elementos ----------
/** h('div.clase', {atributos y eventos}, hijos...) */
export function h(sel, props, ...hijos) {
  const [tag, ...clases] = sel.split('.');
  const el = document.createElement(tag || 'div');
  if (clases.length) el.className = clases.join(' ');
  if (props && (typeof props !== 'object' || props instanceof Node || Array.isArray(props))) { hijos.unshift(props); props = null; }
  if (props) for (const k in props) {
    const v = props[k];
    if (v == null || v === false) continue;
    if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'texto') el.textContent = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k in el && k !== 'list' && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  agregar(el, hijos);
  return el;
}
function agregar(el, hijos) {
  for (const c of hijos) {
    if (c == null || c === false) continue;
    if (Array.isArray(c)) agregar(el, c);
    else el.appendChild(c instanceof Node ? c : document.createTextNode(String(c)));
  }
}

export const texto = (s, clase = '', estilo) => h('div.t' + (clase ? '.' + clase.split(' ').join('.') : ''), { style: estilo }, s);
export const etiqueta = (s, color) => h('div.etiqueta', { style: color ? { color } : null }, s);

const RUTAS = {
  abajo: ['M5,9l7,7 7,-7', 2], atras: ['M15,5l-7,7 7,7', 2], cerrar: ['M6,6l12,12M18,6l-12,12', 2], check: ['M5,12.5l4.5,4.5 9.5,-10', 2.6],
  flecha: ['M9,5l7,7 -7,7', 2], historial: ['M12,3a9,9 0 1,1 -0.01,0zM12,7.5v5l3,2', 2], hoy: ['M6.5,6.5v11M17.5,6.5v11M3.5,9v6M20.5,9v6M6.5,12h11', 2],
  progreso: ['M3.5,19.5h17M5,15l4.5,-4.5 3.5,3 6,-6.5M15,7h4v4', 2],
  rutina: ['M5,5h14a1.5,1.5 0 0,1 1.5,1.5v12.5a1.5,1.5 0 0,1 -1.5,1.5h-14a1.5,1.5 0 0,1 -1.5,-1.5v-12.5a1.5,1.5 0 0,1 1.5,-1.5zM3.5,10h17M8,3v4M16,3v4', 2],
  yo: ['M12,4a4,4 0 1,1 -0.01,0zM4.5,20.5c0.8,-3.8 3.8,-6 7.5,-6s6.7,2.2 7.5,6', 2],
  compartir: ['M12,3v12M7.5,7.5 12,3l4.5,4.5M6,11H5a1,1 0 0,0 -1,1v8a1,1 0 0,0 1,1h14a1,1 0 0,0 1,-1v-8a1,1 0 0,0 -1,-1h-1', 2],
};
export function icono(nombre, tam = 24, color = 'currentColor') {
  const ns = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(ns, 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', tam); s.setAttribute('height', tam);
  s.setAttribute('class', 'ic'); s.setAttribute('aria-hidden', 'true');
  if (nombre === 'mas') {
    const p = document.createElementNS(ns, 'path');
    p.setAttribute('d', 'M12,4.5a1.8,1.8 0 1,1 -0.01,0zM12,10.2a1.8,1.8 0 1,1 -0.01,0zM12,15.9a1.8,1.8 0 1,1 -0.01,0z');
    p.setAttribute('fill', color); s.appendChild(p); return s;
  }
  const [d, w] = RUTAS[nombre];
  const p = document.createElementNS(ns, 'path');
  p.setAttribute('d', d); p.setAttribute('fill', 'none'); p.setAttribute('stroke', color); p.setAttribute('stroke-width', w);
  p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round');
  s.appendChild(p);
  return s;
}

/** Botón. estilo: 0 = principal, 1 = secundario, 2 = texto, 3 = peligro */
export function boton(s, estilo = 0, alClic, alto) {
  const b = h('button.boton.b' + estilo, { type: 'button', onclick: e => { e.stopPropagation(); alClic && alClic(e); } }, s);
  if (alto) b.style.height = alto + 'px';
  return b;
}
export const chip = (s, activo, alClic) => h('button.chip' + (activo ? '.activo' : ''), { type: 'button', onclick: alClic }, s);
export const tarjeta = (...hijos) => h('div.tarjeta', null, ...hijos);
export const separador = () => h('div.separador');

/** Campo de texto. tipo: 'texto' | 'numero' | 'decimal' */
export function campo(pista, valor = '', tipo = 'texto') {
  const c = h('input.campo', { type: 'text', placeholder: pista, value: valor, autocomplete: 'off', enterkeyhint: 'done' });
  if (tipo === 'numero') { c.inputMode = 'numeric'; c.pattern = '[0-9]*'; }
  else if (tipo === 'decimal') c.inputMode = 'decimal';
  else c.setAttribute('autocapitalize', 'sentences');
  c.addEventListener('keydown', e => { if (e.key === 'Enter') c.blur(); });
  return c;
}

/** Interruptor de encendido y apagado. */
export function interruptor(valor, alCambiar) {
  const s = h('button.interruptor' + (valor ? '.on' : ''), { type: 'button', role: 'switch', 'aria-checked': String(!!valor) }, h('span'));
  s.fijar = v => { valor = !!v; s.classList.toggle('on', valor); s.setAttribute('aria-checked', String(valor)); };
  s.cambiar = () => { s.fijar(!valor); alCambiar(valor); };
  s.addEventListener('click', e => { e.stopPropagation(); s.cambiar(); });
  return s;
}

/** Fila de ajustes: título + subtítulo, tocable. */
export function fila(titulo, sub, derecha, alClic) {
  const f = h('div.fila' + (alClic ? '.tocable' : ''), { onclick: alClic || null },
    h('div.col', null, h('div.fila-t', null, titulo), sub ? h('div.fila-s', null, sub) : null),
    derecha || null);
  return f;
}

export const chipsHorizontales = chips => h('div.chips', null, chips);

// ---------- Pantallas y ventanas (con el botón "atrás" del teléfono) ----------
const capas = [];
let trampa = false;
function asegurarTrampa() {
  if (!trampa && capas.length) { history.pushState({ rg: 1 }, ''); trampa = true; }
}
window.addEventListener('popstate', () => {
  trampa = false;
  const c = capas[capas.length - 1];
  if (c) c.alVolver();
  asegurarTrampa();
});

/** Registra algo que tapa la pantalla (una pantalla secundaria o una ventana). */
export function abrirCapa(el, alVolver) {
  const c = { el, alVolver };
  capas.push(c);
  document.getElementById('capas').appendChild(el);
  asegurarTrampa();
  return () => cerrarCapa(c);
}
function cerrarCapa(c) {
  const i = capas.indexOf(c);
  if (i >= 0) capas.splice(i, 1);
  c.el.remove();
}
export const hayCapas = () => capas.length > 0;

/** Pantalla secundaria a pantalla completa, con barra de arriba (volver + título + acción). */
export class Pantalla {
  constructor(titulo, { accion = null, icono: ic = 'atras' } = {}) {
    this.alSalir = null;
    this.el = h('section.pantalla');
    this.tituloEl = h('div.barra-t', null, titulo);
    this.barra = h('div.barra', null,
      h('button.icono-boton', { type: 'button', 'aria-label': 'Volver', onclick: () => this.volver() }, icono(ic)),
      this.tituloEl, accion);
    this.cuerpo = h('div.cuerpo');
    this.scroll = h('div.desplazable', null, this.cuerpo);
    this.el.append(this.barra, this.scroll);
    this._cerrar = abrirCapa(this.el, () => this.volver());
    requestAnimationFrame(() => this.el.classList.add('visible'));
  }
  /** El usuario quiere salir (botón de la barra o "atrás" del teléfono). */
  volver() { if (this.alVolver) this.alVolver(); else this.cerrar(); }
  cerrar() {
    if (this.cerrada) return;
    this.cerrada = true;
    this._cerrar();
    if (this.alSalir) this.alSalir();
  }
}

/** Ventana (diálogo) con el estilo de la app. */
export class Ventana {
  constructor(titulo, mensaje) {
    this.cuerpo = h('div.v-cuerpo');
    this.botones = h('div.v-botones');
    this.caja = h('div.ventana', { onclick: e => e.stopPropagation() },
      titulo ? h('div.v-titulo', null, titulo) : null,
      h('div.v-scroll', null, mensaje ? h('div.v-mensaje', null, mensaje) : null, this.cuerpo),
      this.botones);
    this.velo = h('div.velo', { onclick: () => this.cancelar() }, this.caja);
    this.alCancelar = null;
  }
  boton(s, estilo = 0, accion, cerrar = true) {
    this.botones.appendChild(boton(s, estilo, () => { if (cerrar) this.cerrar(); accion && accion(); }));
    return this;
  }
  agregar(...v) { this.cuerpo.append(...v.filter(Boolean)); return this; }
  mostrar() {
    this._cerrar = abrirCapa(this.velo, () => this.cancelar());
    requestAnimationFrame(() => this.velo.classList.add('visible'));
    const p = this.cuerpo.querySelector('input.campo');
    if (p && !this.sinFoco) setTimeout(() => { try { p.focus(); } catch (_) { } }, 60);
    return this;
  }
  cerrar() { if (this._cerrar && !this.cerrada) { this.cerrada = true; document.activeElement && document.activeElement.blur && document.activeElement.blur(); this._cerrar(); } }
  cancelar() { this.cerrar(); if (this.alCancelar) this.alCancelar(); }
}

export function preguntar(titulo, mensaje, si, peligro, accion) {
  new Ventana(titulo, mensaje).boton(si, peligro ? 3 : 0, accion).boton('Cancelar', 2).mostrar();
}

export function elegirDe(titulo, opciones, accion) {
  const v = new Ventana(titulo);
  opciones.forEach((o, i) => v.agregar(fila(o, null, null, () => { v.cerrar(); accion(i); })));
  v.boton('Cancelar', 2).mostrar();
}

export function aviso(titulo, mensaje) { new Ventana(titulo, mensaje).boton('Listo').mostrar(); }

let tostadaT = 0;
export function tostada(s) {
  let t = document.getElementById('tostada');
  if (!t) { t = h('div'); t.id = 'tostada'; document.body.appendChild(t); }
  t.textContent = s; t.classList.add('visible');
  clearTimeout(tostadaT); tostadaT = setTimeout(() => t.classList.remove('visible'), 2200);
}

/** Vibrar si el teléfono lo permite (el iPhone no lo permite desde la web). */
export function vibrar(patron) { try { if (navigator.vibrate) navigator.vibrate(patron); } catch (_) { } }
