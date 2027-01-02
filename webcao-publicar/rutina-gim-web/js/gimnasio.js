// Rutina Gim (web). Desarrollado por Cristian Ojeda.
// La conexión con el panel del gimnasio (gim.webcao.com.ar): entrar con el código de socio, la rutina que manda el
// gimnasio, el salón, los mensajes, las playlists, la tienda y el QR para marcar asistencia.
// Todo sigue andando sin internet: se guarda la última copia y se pone al día cuando hay conexión.

import { Datos, guardar, hayRutina, entrenoJson } from './modelo.js';
import { h, texto, etiqueta, boton, campo, fila, Ventana, Pantalla, preguntar, aviso, tostada, separador, aplicarTema, ACENTOS, alfa, Fmt } from './ui.js';
import { Marca, Socio } from './marca.js';

const SERVIDOR = (() => { try { return localStorage.getItem('rutinaGim.servidorPrueba') || 'https://gim.webcao.com.ar'; } catch (_) { return 'https://gim.webcao.com.ar'; } })();
const CLAVE = 'rutinaGim.gimnasio';
const MARCA_ORIGINAL = { ...Marca };
const ACENTO_ORIGINAL = [...ACENTOS[0]];

let G = null;         // { slug, token, estado, rutinaAplicada, rutinaDescartada, enviados: {id: fin}, vistoPub }
let alCambiar = () => { };
let ultimaSinc = 0, sincronizando = null;

function leer() { try { G = JSON.parse(localStorage.getItem(CLAVE) || 'null'); } catch (_) { G = null; } }
function escribir() { try { G ? localStorage.setItem(CLAVE, JSON.stringify(G)) : localStorage.removeItem(CLAVE); } catch (_) { } }
const base = () => `${SERVIDOR}/${G.slug}`;

export const Gim = {
  get conectado() { return !!(G && G.token); },
  get estado() { return G && G.estado; },
  get tiene() { const f = (G && G.estado && G.estado.gimnasio.funciones) || []; return x => f.includes(x); },
  get activo() { return !!(G && G.estado && G.estado.gimnasio.activo); },
};

// ---------- servidor ----------
async function pedir(metodo, ruta, cuerpo) {
  const r = await fetch(`${base()}/api/socio/${ruta}`, {
    method: metodo, mode: 'cors', cache: 'no-store',
    headers: Object.assign({ 'Content-Type': 'application/json' }, G.token ? { Authorization: 'Bearer ' + G.token } : {}),
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  let d = {}; try { d = await r.json(); } catch (_) { }
  if (r.status === 401 && G.token) { // el gimnasio dio de baja el código o hizo uno nuevo
    const nombre = G.estado ? G.estado.gimnasio.nombre : 'tu gimnasio';
    G = null; escribir(); aplicarMarca(); alCambiar();
    aviso('Se cerró el acceso al gimnasio', `${nombre} cambió tu código o te dio de baja. Tu rutina y tus entrenos siguen acá. Para volver a conectarte, pedí un código nuevo en el mostrador.`);
    throw new Error('sin acceso');
  }
  if (!r.ok) throw new Error(d.error || 'No se pudo conectar con el gimnasio.');
  return d;
}

function guardarEstado(d) {
  const { token, ok, ...estado } = d;
  G.estado = estado; escribir(); aplicarMarca();
}

/** Código de socio: "SLUG-XXXXXX" (el slug puede tener guiones). */
function slugDe(codigo) {
  const c = String(codigo || '').trim().toUpperCase().replace(/\s+/g, '');
  const i = c.lastIndexOf('-');
  if (i < 2 || c.length - i - 1 < 6) return null;
  const s = c.slice(0, i).toLowerCase();
  return /^[a-z0-9-]{3,30}$/.test(s) ? { slug: s, codigo: c } : null;
}

export async function entrar(codigo) {
  const x = slugDe(codigo);
  if (!x) throw new Error('Ese código no parece de un gimnasio. Es como SGYM-AB12CD.');
  const previo = G;
  G = { slug: x.slug, token: null, enviados: {}, vistoPub: 0 };
  try {
    const d = await pedir('POST', 'entrar', { codigo: x.codigo });
    G.token = d.token; guardarEstado(d); ultimaSinc = Date.now();
    await subirEntrenos().catch(() => { });
    alCambiar();
    return d;
  } catch (e) { G = previo; throw e; }
}

export async function salir() {
  if (!G) return;
  try { await pedir('POST', 'salir'); } catch (_) { }
  G = null; escribir(); aplicarMarca(); alCambiar();
}

/** Pone al día con el gimnasio (como mucho una vez por minuto, salvo que se fuerce). */
export function sincronizar(forzar = false) {
  if (!Gim.conectado || !navigator.onLine) return Promise.resolve(false);
  if (!forzar && Date.now() - ultimaSinc < 60000) return Promise.resolve(false);
  if (sincronizando) return sincronizando;
  sincronizando = (async () => {
    try {
      const d = await pedir('GET', 'estado');
      guardarEstado(d); ultimaSinc = Date.now();
      await subirEntrenos().catch(() => { });
      alCambiar();
      return true;
    } catch (_) { return false; } finally { sincronizando = null; }
  })();
  return sincronizando;
}

/** Manda al gimnasio los entrenos nuevos o cambiados (si su plan tiene Progreso). */
async function subirEntrenos() {
  if (!Gim.conectado || !Gim.tiene('progreso') || !Gim.activo) return;
  G.enviados = G.enviados || {};
  const pendientes = Datos.entrenos.filter(e => e.fin > 0 && G.enviados[e.id] !== e.fin).slice(0, 60);
  if (!pendientes.length) return;
  await pedir('POST', 'entrenos', { entrenos: pendientes.map(entrenoJson) });
  for (const e of pendientes) G.enviados[e.id] = e.fin;
  escribir();
}

// ---------- marca del gimnasio (plan Full) ----------
function oscurecer(hex) {
  const n = parseInt(hex.slice(1), 16), f = v => Math.floor(v * 0.55).toString(16).padStart(2, '0');
  return '#' + f((n >> 16) & 255) + f((n >> 8) & 255) + f(n & 255);
}
export function aplicarMarca() {
  const g = G && G.estado && G.estado.gimnasio;
  Object.assign(Marca, MARCA_ORIGINAL);
  if (g) {
    Marca.GIMNASIO = g.nombre || MARCA_ORIGINAL.GIMNASIO;
    if (g.color) { Marca.COLOR = g.color; Marca.COLOR_CLARO = oscurecer(g.color); }
    if (g.logo) Marca.LOGO = g.logo;
  }
  ACENTOS[0][0] = Marca.GIMNASIO; ACENTOS[0][1] = Marca.COLOR; ACENTOS[0][2] = Marca.COLOR_CLARO;
  if (!g) { ACENTOS[0].splice(0, 3, ...ACENTO_ORIGINAL); }
  Socio.estado = (G && G.estado && G.estado.socio.estado) || 'Activo';
  aplicarTema();
}

// ---------- rutina que manda el gimnasio ----------
export function rutinaNueva() {
  const r = G && G.estado && G.estado.rutina;
  if (!r || r.actualizado === G.rutinaAplicada || r.actualizado === G.rutinaDescartada) return null;
  return r;
}
export function usarRutina(r) {
  Datos.rutina = [1, 2, 3, 4, 5, 6, 7].map(n => {
    const d = r.dias.find(x => x.dia === n) || { dia: n, nombre: '', descanso: true, items: [] };
    return { dia: n, nombre: d.nombre || '', descanso: !!d.descanso, items: d.items.map(i => ({ ej: i.ej, series: i.series, repsMin: i.repsMin, repsMax: i.repsMax, kg: i.kg, descanso: i.descanso, nota: i.nota || '' })) };
  });
  guardar(); G.rutinaAplicada = r.actualizado; escribir(); alCambiar();
}
export function descartarRutina(r) { G.rutinaDescartada = r.actualizado; escribir(); alCambiar(); }

/** Tarjeta para Hoy: la rutina nueva del gimnasio, publicaciones nuevas y marcar asistencia. */
export function tarjetaHoy() {
  if (!Gim.conectado || !G.estado) return null;
  const e = G.estado, t = h('div.tarjeta.gim-hoy');
  const nuevas = e.publicaciones.filter(p => p.id > (G.vistoPub || 0)).length;
  const sinLeer = e.mensajes.filter(m => m.de === 'gimnasio' && m.id > (G.vistoMsj || 0)).length;
  t.appendChild(h('div.fila-cab.tocable', { onclick: () => abrirGimnasio() },
    h('div.col', null, etiqueta('Tu gimnasio'), h('div.t-hoy', null, e.gimnasio.nombre)),
    nuevas + sinLeer ? h('div.gim-punto', null, String(nuevas + sinLeer)) : h('div.chico2', null, 'Abrir')));
  const r = rutinaNueva();
  if (r) {
    t.append(separador(), texto(`Te mandaron la rutina «${r.nombre}».`, 'negrita'), r.descripcion ? texto(r.descripcion, 'chico2 gris') : null,
      h('div.dos-botones', null, boton('Usarla', 0, () => preguntar('¿Usar la rutina del gimnasio?', hayRutina() ? 'Reemplaza la rutina que tenés ahora. Tus entrenos anotados no cambian.' : 'Se carga como tu rutina de la semana.', 'Usarla', false, () => { usarRutina(r); tostada('Rutina cargada'); })),
        boton('Ahora no', 1, () => descartarRutina(r))));
  }
  if (e.asistencia && e.asistencia.activa) {
    t.append(separador(), e.asistencia.hoy ? texto('✓ Ya marcaste asistencia hoy', 'chico2 verde-t') : boton('Marcar asistencia', 1, marcarAsistencia, 48));
  }
  if (!e.gimnasio.activo) t.append(separador(), texto('Tu gimnasio tiene la app en pausa. Tu rutina y tus entrenos siguen andando.', 'chico2 gris'));
  return t;
}

// ---------- Yo: entrar y salir ----------
export function filasYo(recargar) {
  if (!Gim.conectado) return [fila('Entrar con el código de tu gimnasio', 'Te lo dan en la recepción', null, () => pedirCodigo())];
  const e = G.estado;
  return [
    fila('Mi gimnasio', e ? e.gimnasio.nombre : G.slug, null, () => abrirGimnasio()),
    fila('Salir del gimnasio', 'Tu rutina y tus entrenos quedan en el teléfono', null, () => preguntar('¿Salir del gimnasio?', 'Dejás de ver el salón, los mensajes y la rutina que te mandan. Podés volver con un código nuevo.', 'Salir', true, () => salir().then(recargar))),
  ];
}
export function pedirCodigo(sugerido = '', nombreGym = '') {
  const c = campo('Ej.: SGYM-AB12CD', sugerido);
  c.setAttribute('autocapitalize', 'characters');
  const err = texto('', 'chico2 rojo-t');
  const v = new Ventana(nombreGym ? `Entrar a ${nombreGym}` : 'Tu gimnasio', 'Escribí el código de socio que te dieron en la recepción.');
  v.agregar(c, err);
  v.boton('Entrar', 0, async () => {
    err.textContent = 'Conectando…';
    try { const d = await entrar(c.value); v.cerrar(); tostada(`¡Listo! Estás en ${d.gimnasio.nombre}`); }
    catch (x) { err.textContent = x.message; }
  }, false).boton('Cancelar', 2).mostrar();
}

// ---------- pantalla del gimnasio ----------
export function abrirGimnasio(seccion) {
  if (!Gim.conectado) return pedirCodigo();
  const p = new Pantalla(G.estado ? G.estado.gimnasio.nombre : 'Mi gimnasio');
  const secciones = [['salon', 'Salón'], ['mensajes', 'Mensajes']];
  if (Gim.tiene('playlists')) secciones.push(['playlists', 'Música']);
  if (Gim.tiene('tienda')) secciones.push(['tienda', 'Tienda']);
  let actual = seccion || 'salon';
  const chips = h('div.chips');
  const cuerpo = h('div');
  p.cuerpo.append(chips, cuerpo);
  const pintar = () => {
    chips.textContent = '';
    secciones.forEach(([k, n]) => chips.appendChild(h('button.chip' + (k === actual ? '.activo' : ''), { type: 'button', onclick: () => { actual = k; pintar(); } }, n)));
    cuerpo.textContent = '';
    const e = G && G.estado;
    if (!e) { cuerpo.appendChild(texto('Conectando con el gimnasio…', 'gris')); return; }
    ({ salon: pSalon, mensajes: pMensajes, playlists: pPlaylists, tienda: pTienda })[actual](cuerpo, e, pintar, s => { actual = s; pintar(); });
  };
  const previo = alCambiar;
  alCambiar = () => { previo(); if (!p.cerrada) pintar(); };
  p.alSalir = () => { alCambiar = previo; previo(); };
  pintar();
  sincronizar(true);
}

function pSalon(c, e, repintar, ir) {
  if (e.publicaciones.length) { G.vistoPub = Math.max(G.vistoPub || 0, ...e.publicaciones.map(p => p.id)); escribir(); }
  if (!e.publicaciones.length) { c.appendChild(h('div.tarjeta', null, texto('Todavía no hay novedades de tu gimnasio.', 'gris'))); return; }
  e.publicaciones.forEach(pub => {
    const reac = h('div.reacciones');
    e.emojis.forEach(em => {
      const n = pub.reacciones[em] || 0, mia = pub.miReaccion === em;
      reac.appendChild(h('button.reac' + (mia ? '.mia' : ''), { type: 'button', disabled: !e.puedeEscribir, onclick: async () => {
        try { guardarEstado(await pedir('POST', 'reaccion', { publicacion_id: pub.id, emoji: mia ? null : em })); repintar(); } catch (x) { if (x.message !== 'sin acceso') tostada(x.message); }
      } }, em, n ? h('span', null, ' ' + n) : null));
    });
    c.appendChild(h('div.tarjeta.pub', null,
      h('div.fila-cab', null, h('div.chico3', null, `${pub.autor || e.gimnasio.nombre} · ${Fmt.relativa(pub.fecha)}`), pub.fijada ? h('div.chico3', null, '📌 Fijada') : pub.privada ? h('div.chico3', null, 'Solo para vos') : null),
      pub.titulo ? h('div.pub-t', null, pub.titulo) : null, h('div.pub-texto', null, pub.texto), reac,
      e.puedeEscribir ? h('button.accion-texto', { type: 'button', onclick: () => responder(pub, repintar) }, 'Contestar por privado') : null));
  });
}
function responder(pub, repintar) {
  const c = h('textarea.campo.area', { placeholder: 'Tu mensaje para el gimnasio', maxLength: 1000, rows: 4 });
  new Ventana('Contestar por privado', `Le llega solo al gimnasio. Sobre: ${pub.titulo || pub.texto.slice(0, 60)}`).agregar(c)
    .boton('Mandar', 0, async () => { if (!c.value.trim()) return; try { guardarEstado(await pedir('POST', 'mensajes', { texto: c.value, publicacion_id: pub.id })); tostada('Mensaje enviado'); repintar(); } catch (x) { if (x.message !== 'sin acceso') aviso('No se mandó', x.message); } })
    .boton('Cancelar', 2).mostrar();
}
function pMensajes(c, e, repintar) {
  const ms = e.mensajes;
  if (ms.length) { G.vistoMsj = Math.max(G.vistoMsj || 0, ...ms.map(m => m.id)); escribir(); }
  const lista = h('div.burbujas');
  if (!ms.length) lista.appendChild(texto('Escribile a tu gimnasio: horarios, dudas con la rutina, lo que necesites.', 'gris'));
  ms.forEach(m => lista.appendChild(h('div.burbuja' + (m.de === 'socio' ? '.mia' : ''), null, m.texto, h('div.hora', null, Fmt.relativa(m.fecha) + ' · ' + Fmt.hora(m.fecha)))));
  c.appendChild(lista);
  if (!e.puedeEscribir) { c.appendChild(texto('Los mensajes están pausados.', 'chico2 gris')); return; }
  const t = h('textarea.campo.area', { placeholder: 'Escribí tu mensaje', maxLength: 1000, rows: 3 });
  c.append(t, boton('Mandar', 0, async () => {
    if (!t.value.trim()) return;
    try { guardarEstado(await pedir('POST', 'mensajes', { texto: t.value })); repintar(); } catch (x) { if (x.message !== 'sin acceso') aviso('No se mandó', x.message); }
  }, 50));
  setTimeout(() => { lista.scrollIntoView({ block: 'end' }); }, 30);
}
function pPlaylists(c, e) {
  if (!e.playlists.length) { c.appendChild(h('div.tarjeta', null, texto('Tu gimnasio todavía no cargó playlists.', 'gris'))); return; }
  const nombre = { spotify: 'Spotify', youtube_music: 'YouTube Music' };
  e.playlists.forEach(pl => c.appendChild(h('a.tarjeta.playlist', { href: pl.url, target: '_blank', rel: 'noopener noreferrer' },
    h('div.pl-icono.' + pl.plataforma, null, pl.plataforma === 'spotify' ? '♫' : '▶'),
    h('div.col', null, h('div.negrita', null, pl.titulo), h('div.chico2', null, 'Abrir en ' + nombre[pl.plataforma])))));
  c.appendChild(texto('Se abre directo en la app de música, si la tenés instalada.', 'chico3 arriba6'));
}
const carrito = new Map();
const pesos = n => '$' + Math.round(n || 0).toLocaleString('es-AR');
function pTienda(c, e, repintar) {
  if (!e.productos.length) c.appendChild(h('div.tarjeta', null, texto('Tu gimnasio todavía no cargó productos.', 'gris')));
  for (const [id] of carrito) if (!e.productos.some(p => p.id === id)) carrito.delete(id);
  const grilla = h('div.productos');
  e.productos.forEach(pr => {
    const cant = carrito.get(pr.id) || 0;
    grilla.appendChild(h('div.producto', null, pr.foto ? h('img', { src: pr.foto, alt: '' }) : h('div.sin-foto', null, '🛍️'),
      h('div.pr-cuerpo', null, h('div.negrita', null, pr.nombre), pr.descripcion ? h('div.chico3', null, pr.descripcion) : null, h('div.precio', null, pesos(pr.precio)),
        h('div.cantidad', null, h('button.boton.b1', { type: 'button', onclick: () => { cant > 1 ? carrito.set(pr.id, cant - 1) : carrito.delete(pr.id); repintar(); } }, '−'),
          h('div.cant-n', null, String(cant)), h('button.boton.b1', { type: 'button', onclick: () => { carrito.set(pr.id, Math.min(50, cant + 1)); repintar(); } }, '+')))));
  });
  c.appendChild(grilla);
  const items = [...carrito].map(([id, cant]) => ({ p: e.productos.find(x => x.id === id), cant })).filter(x => x.p);
  if (items.length) {
    const total = items.reduce((a, x) => a + x.p.precio * x.cant, 0);
    const nota = h('input.campo', { type: 'text', placeholder: 'Nota para el gimnasio (opcional)', maxLength: 300 });
    c.appendChild(h('div.tarjeta.carrito', null, etiqueta('Tu pedido'),
      items.map(x => h('div.fila-cab.chico2', null, h('div', null, `${x.cant} × ${x.p.nombre}`), h('div', null, pesos(x.p.precio * x.cant)))),
      separador(), h('div.fila-cab', null, h('div.negrita', null, 'Total'), h('div.precio', null, pesos(total))),
      texto('No se paga en la app: lo abonás en el mostrador cuando lo retirás.', 'chico3'), nota,
      boton('Hacer el pedido', 0, () => preguntar('¿Hacer el pedido?', `Le llega a ${e.gimnasio.nombre}. Total ${pesos(total)}, a pagar en el mostrador.`, 'Pedir', false, async () => {
        try { guardarEstado(await pedir('POST', 'pedidos', { items: items.map(x => ({ id: x.p.id, cant: x.cant })), nota: nota.value })); carrito.clear(); tostada('Pedido enviado'); repintar(); }
        catch (x) { if (x.message !== 'sin acceso') aviso('No se hizo el pedido', x.message); }
      }), 52)));
  }
  if (e.pedidos.length) {
    const est = { nuevo: 'Enviado', listo: 'Listo para retirar', entregado: 'Entregado', cancelado: 'Cancelado' };
    c.appendChild(h('div.etiqueta.titulo-seccion', null, 'Mis pedidos'));
    e.pedidos.forEach(pd => c.appendChild(h('div.tarjeta.compacta', null, h('div.fila-cab', null, h('div.negrita', null, `${Fmt.relativa(pd.fecha)} · ${pesos(pd.total)}`), h('div.chico2', null, est[pd.estado] || pd.estado)),
      h('div.chico3', null, pd.items.map(i => `${i.cant} × ${i.nombre}`).join(', ')))));
  }
}

// ---------- asistencia con QR ----------
let jsqrCargado = null;
function cargarJsQR() {
  if (window.jsQR) return Promise.resolve();
  if (!jsqrCargado) jsqrCargado = new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'js/jsqr.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  return jsqrCargado;
}
export async function marcarAsistencia() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return aviso('Sin cámara', 'Este navegador no deja usar la cámara.');
  const video = h('video.escaner', { playsInline: true, muted: true, autoplay: true });
  video.setAttribute('playsinline', '');
  const estado = texto('Apuntá al código QR de la entrada del gimnasio.', 'chico2 gris centro');
  const v = new Ventana('Marcar asistencia');
  v.sinFoco = true;
  v.agregar(h('div.marco-escaner', null, video, h('div.mira')), estado);
  let flujo = null, activo = true, t = 0;
  const parar = () => { activo = false; clearTimeout(t); if (flujo) flujo.getTracks().forEach(x => x.stop()); };
  v.alCancelar = parar;
  v.boton('Cancelar', 2, parar).mostrar();
  try {
    flujo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
    video.srcObject = flujo; await video.play();
  } catch (_) { estado.textContent = 'No se pudo abrir la cámara. Revisá que la app tenga permiso.'; return; }
  let detector = null;
  if ('BarcodeDetector' in window) { try { detector = new window.BarcodeDetector({ formats: ['qr_code'] }); } catch (_) { } }
  if (!detector) { try { await cargarJsQR(); } catch (_) { estado.textContent = 'No se pudo preparar el lector de QR.'; return; } }
  const lienzo = document.createElement('canvas'), ctx = lienzo.getContext('2d', { willReadFrequently: true });
  const mirar = async () => {
    if (!activo) return;
    let leido = null;
    try {
      if (video.videoWidth) {
        if (detector) { const r = await detector.detect(video); leido = r[0] && r[0].rawValue; }
        else {
          const k = Math.min(1, 640 / video.videoWidth);
          lienzo.width = Math.round(video.videoWidth * k); lienzo.height = Math.round(video.videoHeight * k);
          ctx.drawImage(video, 0, 0, lienzo.width, lienzo.height);
          const img = ctx.getImageData(0, 0, lienzo.width, lienzo.height);
          const r = window.jsQR(img.data, img.width, img.height, { inversionAttempts: 'dontInvert' });
          leido = r && r.data;
        }
      }
    } catch (_) { }
    if (leido && /^RGA:/.test(leido)) {
      parar(); estado.textContent = 'Marcando…';
      try {
        const d = await pedir('POST', 'asistencia', { qr: leido });
        guardarEstado(d); v.cerrar(); alCambiar();
        aviso(d.yaEstaba ? 'Ya estabas anotado' : '¡Asistencia marcada!', d.yaEstaba ? 'Hoy ya habías marcado.' : `Bienvenido a ${d.gimnasio.nombre}. Este mes vas ${d.asistencia.mes} ${d.asistencia.mes === 1 ? 'vez' : 'veces'}.`);
      } catch (x) { v.cerrar(); if (x.message !== 'sin acceso') aviso('No se pudo marcar', x.message); }
      return;
    }
    t = setTimeout(mirar, 220);
  };
  mirar();
}

// ---------- arranque ----------
export function iniciarGimnasio(alCambio) {
  alCambiar = alCambio;
  leer(); aplicarMarca();
  // Enlaces: #codigo=SGYM-AB12CD (QR del socio) o #gim=sgym (afiche del gimnasio)
  const m = location.hash.match(/(?:^#|&)(codigo|gim)=([^&]+)/);
  if (m) {
    history.replaceState(null, '', location.pathname + location.search);
    const valor = decodeURIComponent(m[2]);
    if (m[1] === 'codigo' && !(Gim.conectado && G.estado && slugDe(valor) && slugDe(valor).slug === G.slug)) setTimeout(() => pedirCodigo(valor), 900);
    if (m[1] === 'gim' && !Gim.conectado) setTimeout(() => pedirCodigo(valor.toUpperCase() + '-'), 900);
  }
  sincronizar(true);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') sincronizar(); });
  addEventListener('online', () => sincronizar(true));
  setInterval(() => { if (document.visibilityState === 'visible') sincronizar(); }, 5 * 60000);
}
