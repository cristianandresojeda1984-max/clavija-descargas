// Rutina Gim (web). Desarrollado por Cristian Ojeda.
// Pantallas secundarias: armar un día de la rutina, anotar un entreno, elegir ejercicios y ver el progreso de uno.

import {
  Datos, Tipo, GRUPOS, guardar, dia, ejercicio, todos, sinAcentos, nuevoItem, nuevaSerie, vacia, anterior, seriesHechas,
  volumen, duracionMin, unoRM, marcas, records, copia, entrenoJson, ordenar, NOMBRES_DIA,
} from './modelo.js';
import {
  h, texto, etiqueta, icono, boton, chip, campo, fila, interruptor, chipsHorizontales, Pantalla, Ventana, preguntar, elegirDe,
  aviso, tostada, vibrar, Fmt, C,
} from './ui.js';
import { miniatura, armarGuia, inicialMusculo, hay } from './anim.js';
import { graficoLinea, relojCircular } from './graficos.js';
import { Marca } from './marca.js';

let refrescar = () => { };
export function conectar(fn) { refrescar = fn; }

export function repsTexto(ej, i) {
  if (ej.tipo === Tipo.TIEMPO) return i.repsMax > i.repsMin ? `${i.repsMin}–${i.repsMax} s` : `${i.repsMin} s`;
  if (ej.tipo === Tipo.CARDIO) return `${i.repsMin} min`;
  return Fmt.reps(i.repsMin, i.repsMax);
}
const conMin = s => Fmt.seg(s) + (s >= 60 ? ' min' : '');
const entero = (v, def) => { const n = parseInt(String(v).trim(), 10); return isNaN(n) ? def : n; };
const limitar = (v, a, b) => Math.min(b, Math.max(a, v));

/** Logo del gimnasio con esquinas redondeadas. */
export function logo(tam, radio, extra = {}) {
  return h('img.logo', Object.assign({ src: Marca.LOGO, alt: Marca.GIMNASIO, style: { width: tam + 'px', height: tam + 'px', borderRadius: radio + 'px' } }, extra));
}

// ==================== Elegir ejercicios ====================
export function elegirEjercicios(varios, alElegir) {
  const elegidos = [];
  let grupo = '', filtro = '';
  const p = new Pantalla(varios ? 'Agregar ejercicios' : 'Elegir ejercicio', {
    icono: 'cerrar',
    accion: h('button.accion-texto', { type: 'button', onclick: () => editarEjercicio(null, nuevo => { p.cerrar(); alElegir([nuevo.id]); }) }, '+ Crear'),
  });
  p.el.classList.add('elegir');
  const buscador = campo('Buscar ejercicio'); buscador.type = 'search'; buscador.classList.add('buscador');
  const chips = h('div.chips.chips-elegir');
  const lista = h('div.lista-ej');
  p.cuerpo.append(lista);
  p.scroll.before(h('div.elegir-arriba', null, buscador, chips));
  const confirmar = boton('Agregar', 0, () => { if (elegidos.length) { p.cerrar(); alElegir(elegidos.slice()); } });
  if (varios) p.el.appendChild(h('div.pie-boton', null, confirmar));

  const pintarChips = () => {
    chips.textContent = '';
    [''].concat(GRUPOS).forEach(g => chips.appendChild(chip(g === '' ? 'Todos' : g, g === grupo, () => { grupo = g; pintarChips(); pintar(); })));
  };
  const pintar = () => {
    lista.textContent = '';
    const f = sinAcentos(filtro.trim());
    const usados = {};
    Datos.entrenos.forEach(e => e.ejercicios.forEach(x => { usados[x.ej] = (usados[x.ej] || 0) + 1; }));
    const lista0 = todos().filter(e => (grupo === '' || e.musculo === grupo) && (!f || sinAcentos(e.nombre).includes(f)));
    const recientes = (grupo === '' && !f) ? lista0.filter(e => usados[e.id] > 0).sort((a, b) => usados[b.id] - usados[a.id]).slice(0, 6) : [];
    const filaEj = e => {
      const marcado = elegidos.includes(e.id);
      const sub = e.musculo + ({ corporal: ' · peso corporal', tiempo: ' · por tiempo', cardio: ' · cardio' }[e.tipo] || '') + (e.propio ? ' · creado por vos' : '');
      const f2 = h('div.item-ej.tocable' + (marcado ? '.marcado' : ''), null,
        miniatura(e, 56, true),
        h('div.col', null, h('div.item-t', null, e.nombre), h('div.item-s', null, sub)),
        marcado ? icono('check', 22, C.ACENTO) : null);
      f2.addEventListener('click', () => {
        if (!varios) { p.cerrar(); alElegir([e.id]); return; }
        const i = elegidos.indexOf(e.id);
        if (i >= 0) elegidos.splice(i, 1); else elegidos.push(e.id);
        confirmar.textContent = elegidos.length ? `Agregar (${elegidos.length})` : 'Agregar';
        const y = p.scroll.scrollTop; pintar(); p.scroll.scrollTop = y;
      });
      lista.appendChild(f2);
    };
    if (lista0.some(e => hay(e.id))) lista.appendChild(texto('Tocá el dibujo para ver cómo se hace cada ejercicio.', 'pista'));
    if (recientes.length) {
      lista.appendChild(etiqueta('Los que más usás'));
      recientes.forEach(filaEj);
      lista.appendChild(h('div.etiqueta.separado', null, 'Todos'));
    }
    lista0.slice().sort((a, b) => sinAcentos(a.nombre).localeCompare(sinAcentos(b.nombre))).forEach(filaEj);
    if (!lista0.length) lista.appendChild(texto('No hay ejercicios con ese nombre. Tocá "+ Crear" para agregarlo.', 'vacio'));
  };
  buscador.addEventListener('input', () => { filtro = buscador.value; pintar(); p.scroll.scrollTop = 0; });
  pintarChips(); pintar();
}

/** Crear (e == null) o editar un ejercicio propio. */
export function editarEjercicio(e, listo) {
  const v = new Ventana(e ? 'Editar ejercicio' : 'Nuevo ejercicio');
  const nombre = campo('Nombre (ej.: Press en máquina Smith)', e ? e.nombre : '');
  let musculo = e ? e.musculo : 'Pecho', tipo = e ? e.tipo : Tipo.PESO;
  const filaM = h('div.chips-envueltos'), filaT = h('div.chips-envueltos');
  const error = h('div.error');
  v.agregar(nombre, error, h('div.etiqueta.separado', null, 'Músculo'), filaM, h('div.etiqueta.separado', null, 'Cómo se anota'), filaT);
  const tipos = [[Tipo.PESO, 'Peso y repeticiones'], [Tipo.CORPORAL, 'Peso corporal (repeticiones)'], [Tipo.TIEMPO, 'Por tiempo'], [Tipo.CARDIO, 'Cardio (km y minutos)']];
  const pintar = () => {
    filaM.textContent = ''; filaT.textContent = '';
    GRUPOS.forEach(g => filaM.appendChild(chip(g, g === musculo, () => { musculo = g; pintar(); })));
    tipos.forEach(([t, n]) => filaT.appendChild(chip(n, t === tipo, () => { tipo = t; pintar(); })));
  };
  pintar();
  v.boton('Guardar', 0, () => {
    const n = nombre.value.trim();
    if (!n) { error.textContent = 'Poné un nombre'; nombre.focus(); return; }
    v.cerrar();
    let ej = e;
    if (!ej) { ej = { id: 'p' + Date.now(), nombre: n, musculo, tipo, propio: true }; Datos.propios.push(ej); }
    ej.nombre = n; ej.musculo = musculo; ej.tipo = tipo;
    guardar(); listo(ej);
  }, false);
  v.boton('Cancelar', 2).mostrar();
}

// ==================== Un día de la rutina ====================
export function abrirDiaRutina(d) {
  const dr = dia(d);
  const p = new Pantalla(NOMBRES_DIA[d - 1]);
  p.alSalir = refrescar;
  const sw = interruptor(!dr.descanso, x => { dr.descanso = !x; guardar(); pintar(); });
  const estado = h('div.tarjeta.compacta', null, fila('Este día entreno', 'Apagado = día de descanso', sw, () => sw.cambiar()));
  const avisoDescanso = texto('Día de descanso. Encendé "Este día entreno" para cargarle ejercicios.', 'aviso-descanso');
  const nombre = campo('Ej.: Pecho y tríceps', dr.nombre);
  nombre.addEventListener('input', () => { dr.nombre = nombre.value.trim(); guardar(); });
  const lista = h('div');
  const entreno = h('div', null, etiqueta('Nombre del día'), nombre, lista,
    boton('+ Agregar ejercicios', 0, () => elegirEjercicios(true, ids => {
      ids.forEach(id => {
        const ej = ejercicio(id);
        dr.items.push(ej.tipo === Tipo.TIEMPO ? nuevoItem(id, 3, 30, 60, 0, 60) : ej.tipo === Tipo.CARDIO ? nuevoItem(id, 1, 20, 20, 0, 0) : nuevoItem(id, 3, 8, 12, 0, Datos.descansoDef));
      });
      guardar(); pintar();
    })),
    boton('Copiar otro día', 1, copiarDe));
  entreno.lastChild.previousSibling.classList.add('separado-arriba');
  p.cuerpo.append(estado, avisoDescanso, entreno);

  function pintar() {
    entreno.hidden = dr.descanso; avisoDescanso.hidden = !dr.descanso;
    lista.textContent = '';
    if (!dr.items.length) lista.appendChild(texto('Todavía no hay ejercicios.', 'vacio-izq'));
    dr.items.forEach((it, i) => {
      const ej = ejercicio(it.ej);
      const partes = [`${it.series} ${it.series === 1 ? 'serie' : 'series'}`, repsTexto(ej, it) + (ej.tipo === Tipo.PESO || ej.tipo === Tipo.CORPORAL ? ' reps' : '')];
      if (it.kg > 0) partes.push(`${Fmt.kg(it.kg)} kg`);
      if (it.descanso > 0) partes.push(`descanso ${Fmt.seg(it.descanso)}`);
      const mas = h('button.icono-boton', { type: 'button', 'aria-label': 'Opciones', onclick: ev => {
        ev.stopPropagation();
        const ops = ['Editar']; if (i > 0) ops.push('Subir'); if (i < dr.items.length - 1) ops.push('Bajar'); ops.push('Cambiar ejercicio', 'Quitar');
        elegirDe(ej.nombre, ops, k => {
          const o = ops[k];
          if (o === 'Editar') return editarItem(it);
          if (o === 'Subir') { dr.items.splice(i, 1); dr.items.splice(i - 1, 0, it); }
          if (o === 'Bajar') { dr.items.splice(i, 1); dr.items.splice(i + 1, 0, it); }
          if (o === 'Cambiar ejercicio') return elegirEjercicios(false, ids => { it.ej = ids[0]; guardar(); pintar(); });
          if (o === 'Quitar') dr.items.splice(i, 1);
          guardar(); pintar();
        });
      } }, icono('mas', 22, C.TEXTO2));
      lista.appendChild(h('div.item-dia.tocable', { onclick: () => editarItem(it) },
        miniatura(ej, 52, true),
        h('div.col', null, h('div.item-t', null, ej.nombre), h('div.item-s', null, partes.join(' · ')), it.nota ? h('div.item-n', null, it.nota) : null),
        mas));
    });
  }

  function editarItem(it) {
    const ej = ejercicio(it.ej);
    const v = new Ventana(ej.nombre);
    const [nMin, nMax] = ej.tipo === Tipo.TIEMPO ? ['Segundos mín.', 'Segundos máx.'] : ej.tipo === Tipo.CARDIO ? ['Minutos', ''] : ['Reps mín.', 'Reps máx.'];
    const series = campo('Series', String(it.series), 'numero');
    const min = campo(nMin, String(it.repsMin), 'numero');
    const max = campo(nMax, String(it.repsMax), 'numero');
    const kg = campo(ej.tipo === Tipo.CORPORAL ? 'Peso extra (kg)' : 'Peso objetivo (kg)', it.kg > 0 ? Fmt.campo(it.kg) : '', 'decimal');
    const desc = campo('Descanso (segundos)', String(it.descanso), 'numero');
    const nota = campo('Nota (ej.: agarre abierto)', it.nota);
    const par = (a, ta, b, tb) => h('div.par', null, h('div.col', null, h('div.rotulo', null, ta), a), h('div.col', null, h('div.rotulo', null, tb), b));
    if (ej.tipo === Tipo.CARDIO) v.agregar(par(series, 'Series', min, nMin));
    else {
      v.agregar(par(min, nMin, max, nMax), par(series, 'Series', desc, 'Descanso (seg)'));
      if (ej.tipo === Tipo.PESO || ej.tipo === Tipo.CORPORAL) v.agregar(h('div.rotulo', null, ej.tipo === Tipo.CORPORAL ? 'Peso extra (opcional)' : 'Peso objetivo (opcional)'), kg);
    }
    v.agregar(h('div.rotulo', null, 'Nota'), nota);
    v.sinFoco = true;
    v.boton('Guardar', 0, () => {
      it.series = limitar(entero(series.value, it.series), 1, 20);
      it.repsMin = Math.max(1, entero(min.value, it.repsMin));
      it.repsMax = ej.tipo === Tipo.CARDIO ? it.repsMin : Math.max(it.repsMin, entero(max.value, it.repsMax));
      it.kg = Fmt.num(kg.value) || 0;
      it.descanso = limitar(entero(desc.value, it.descanso), 0, 900);
      it.nota = nota.value.trim();
      guardar(); pintar();
    }).boton('Cancelar', 2).mostrar();
  }

  function copiarDe() {
    const otros = [1, 2, 3, 4, 5, 6, 7].filter(x => x !== dr.dia && dia(x).items.length);
    if (!otros.length) return aviso('No hay otros días cargados', 'Cuando tengas otro día con ejercicios, lo podés copiar acá.');
    elegirDe('Copiar de…', otros.map(x => NOMBRES_DIA[x - 1] + ' · ' + (dia(x).nombre || 'sin nombre')), k => {
      const o = dia(otros[k]);
      const hacer = () => {
        dr.items = o.items.map(x => nuevoItem(x.ej, x.series, x.repsMin, x.repsMax, x.kg, x.descanso, x.nota));
        if (!dr.nombre) { dr.nombre = o.nombre; nombre.value = o.nombre; }
        dr.descanso = false; guardar();
        sw.fijar(true);
        pintar();
      };
      if (!dr.items.length) hacer();
      else preguntar('¿Reemplazar los ejercicios?', `Se cambian los de este día por los de ${NOMBRES_DIA[o.dia - 1].toLowerCase()}.`, 'Reemplazar', false, hacer);
    });
  }
  pintar();
}

// ==================== Progreso de un ejercicio ====================
export function abrirEjercicio(id) {
  let modo = 0;
  const ej = ejercicio(id);
  const editar = ej.propio ? h('button.accion-texto', { type: 'button', onclick: () => {
    elegirDe(ej.nombre, ['Cambiar nombre o músculo', 'Borrar ejercicio'], op => {
      if (op === 0) return editarEjercicio(ej, () => { p.tituloEl.textContent = ej.nombre; pintar(); });
      const usado = Datos.entrenos.some(e => e.ejercicios.some(x => x.ej === id)) || Datos.rutina.some(d => d.items.some(x => x.ej === id));
      preguntar(`¿Borrar ${ej.nombre}?`, usado ? 'Lo usás en tu rutina o en entrenos anotados. Ahí va a aparecer como "Ejercicio borrado".' : 'Se borra de tu lista de ejercicios.', 'Borrar', true, () => {
        Datos.propios = Datos.propios.filter(x => x.id !== id); guardar(); p.cerrar();
      });
    });
  } }, 'Editar') : null;
  const p = new Pantalla(ej.nombre, { accion: editar });
  p.alSalir = refrescar;

  function pintar() {
    const col = p.cuerpo; col.textContent = '';
    const guia = h('div.tarjeta');
    if (armarGuia(guia, id, 330)) col.append(guia, h('div.etiqueta.titulo-seccion', null, 'Tu progreso'));
    else col.appendChild(h('div.fila-musculo', null, inicialMusculo(ej.musculo, 32), texto(ej.musculo, 'gris')));

    const sesiones = [];
    Datos.entrenos.slice().reverse().forEach(e => {
      const x = e.ejercicios.find(y => y.ej === id && y.series.some(s => s.hecha));
      if (x) sesiones.push([e, x.series.filter(s => s.hecha)]);
    });
    if (!sesiones.length) {
      col.appendChild(h('div.tarjeta', null, h('div.t-grande', null, 'Todavía no lo hiciste'), texto('Cuando lo anotes en un entreno, acá vas a ver cómo progresás.', 'gris arriba6')));
      return;
    }
    const max = (s, f) => s.reduce((m, x) => Math.max(m, f(x)), 0), suma = (s, f) => s.reduce((m, x) => m + f(x), 0);
    const modos = ej.tipo === Tipo.PESO ? [
      ['Peso máximo', s => max(s.filter(x => x.reps > 0), x => x.kg)],
      ['1RM estimado', s => Math.round(max(s, x => unoRM(x.kg, x.reps)) * 10) / 10],
      ['Volumen', s => suma(s, x => x.kg * x.reps)],
    ] : ej.tipo === Tipo.CORPORAL ? [
      ['Reps máximas', s => max(s, x => x.reps)], ['Reps totales', s => suma(s, x => x.reps)], ['Peso extra', s => max(s, x => x.kg)],
    ] : ej.tipo === Tipo.TIEMPO ? [
      ['Tiempo máximo (s)', s => max(s, x => x.reps)], ['Tiempo total (s)', s => suma(s, x => x.reps)],
    ] : [['Distancia (km)', s => suma(s, x => x.kg)], ['Minutos', s => suma(s, x => x.reps)]];
    if (modo >= modos.length) modo = 0;
    col.appendChild(h('div.tarjeta', null,
      chipsHorizontales(modos.map(([n], i) => chip(n, i === modo, () => { modo = i; pintar(); }))),
      graficoLinea(sesiones.map(([e, s]) => [e.inicio, modos[modo][1](s)]).slice(-40))));

    const m = marcas(id);
    const tr = h('div.tarjeta', null, h('div.etiqueta.oro', null, 'Récords'));
    const rec = (n, v, fecha = 0) => tr.appendChild(h('div.record', null, h('div.col', null, h('div.gris', null, n), fecha ? h('div.chico3', null, Fmt.fechaAnio(fecha)) : null), h('div.record-v', null, v)));
    if (ej.tipo === Tipo.PESO) {
      rec('Peso máximo', `${Fmt.kg(m.kg)} kg`, m.fechaKg); rec('1RM estimado', `${Fmt.kg(Math.round(m.rm * 10) / 10)} kg`, m.fechaRm); rec('Mejor serie (peso × reps)', `${Fmt.miles(m.vol)} kg`);
    } else if (ej.tipo === Tipo.CORPORAL) { rec('Más repeticiones', String(m.reps)); if (m.kg > 0) rec('Más peso extra', `+${Fmt.kg(m.kg)} kg`, m.fechaKg); }
    else if (ej.tipo === Tipo.TIEMPO) rec('Más tiempo', Fmt.seg(m.reps));
    else { rec('Más distancia', `${Fmt.kg(m.kg)} km`, m.fechaKg); rec('Más minutos', String(m.reps)); }
    rec('Veces que lo hiciste', String(sesiones.length));
    if (ej.tipo === Tipo.PESO) tr.appendChild(texto('El 1RM estimado es el peso que podrías levantar una sola vez, calculado con tus series.', 'chico3 arriba12'));
    col.appendChild(tr);

    col.appendChild(h('div.etiqueta.titulo-seccion', null, 'Historial'));
    sesiones.slice().reverse().slice(0, 30).forEach(([e, s]) => {
      const txt = s.map(x => (ej.tipo === Tipo.TIEMPO ? Fmt.seg(x.reps) : ej.tipo === Tipo.CARDIO ? `${Fmt.kg(x.kg)} km en ${x.reps} min`
        : ej.tipo === Tipo.CORPORAL ? (x.kg > 0 ? `+${Fmt.kg(x.kg)}×${x.reps}` : `${x.reps}`) : `${Fmt.kg(x.kg)}×${x.reps}`) + (x.tipo === 'C' ? 'ᶜ' : '')).join('   ');
      col.appendChild(h('div.tarjeta.historial-ej', null, h('div.gris.negrita', null, Fmt.fechaCorta(e.inicio) + ' · ' + e.nombre), h('div.series-txt', null, txt)));
    });
  }
  pintar();
}

// ==================== Anotar un entreno ====================
// El descanso queda guardado acá, así si salís de la pantalla y volvés, sigue corriendo.
const descanso = { fin: 0, total: 0, entreno: 0 };
let despertador = null; // bloqueo de pantalla (Wake Lock)
let audio = null;

function prepararSonido() {
  try {
    if (!audio) { const A = window.AudioContext || window.webkitAudioContext; if (A) audio = new A(); }
    if (audio && audio.state === 'suspended') audio.resume();
    if (navigator.audioSession) navigator.audioSession.type = 'transient';
  } catch (_) { }
}
function pitido() {
  try {
    if (!audio) return;
    const t0 = audio.currentTime;
    [0, 0.28].forEach(d => {
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = 'sine'; o.frequency.value = 880;
      g.gain.setValueAtTime(0.0001, t0 + d); g.gain.exponentialRampToValueAtTime(0.5, t0 + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.22);
      o.connect(g).connect(audio.destination); o.start(t0 + d); o.stop(t0 + d + 0.25);
    });
  } catch (_) { }
}
async function mantenerPantalla(si) {
  try {
    if (si && 'wakeLock' in navigator && !document.hidden) { if (!despertador) { despertador = await navigator.wakeLock.request('screen'); despertador.addEventListener('release', () => { despertador = null; }); } }
    else if (!si && despertador) { await despertador.release(); despertador = null; }
  } catch (_) { despertador = null; }
}

/**
 * Tres modos: en curso (modo 'curso'), editar uno guardado ('editar', con id) o cargar un día pasado ('nuevo', con el entreno).
 */
export function abrirEntreno(modo, dato) {
  let e, esNuevo = false;
  const enCurso = modo === 'curso';
  if (modo === 'editar') { const x = Datos.entrenos.find(y => y.id === dato); if (!x) return; e = copia(x); }
  else if (modo === 'nuevo') { e = dato; esNuevo = true; }
  else { e = Datos.enCurso; if (!e) return; }
  const original = esNuevo ? '' : JSON.stringify(entrenoJson(e));

  const tituloTv = h('div.entreno-t', null, e.nombre || 'Entreno');
  const subtitulo = h('div.entreno-s' + (enCurso ? '.activo' : ''));
  const p = new Pantalla('', { icono: enCurso ? 'abajo' : 'atras', accion: boton(enCurso ? 'Terminar' : 'Guardar', 0, () => terminar(), 40) });
  p.el.classList.add('entreno');
  p.tituloEl.replaceWith(h('div.entreno-cab.tocable', { onclick: cambiarNombre }, tituloTv, subtitulo));
  p.alSalir = () => { clearInterval(tic); document.removeEventListener('visibilitychange', alVolverALaApp); if (enCurso) { guardar(); mantenerPantalla(false); } refrescar(); };
  p.alVolver = () => {
    if (enCurso) { guardar(); p.cerrar(); return; }
    if (JSON.stringify(entrenoJson(e)) === original) { p.cerrar(); return; }
    new Ventana('¿Guardar los cambios?').boton('Guardar', 0, terminar).boton('Salir sin guardar', 3, () => p.cerrar()).boton('Seguir editando', 2).mostrar();
  };

  const col = p.cuerpo;
  const fecha = enCurso ? null : h('div');
  const lista = h('div');
  const notaBtn = boton('', 2, notaEntreno, 44);
  col.append(...[fecha, lista,
    boton('+ Agregar ejercicio', 1, agregarEjercicio),
    notaBtn,
    enCurso ? boton('Descartar entreno', 3, () => preguntar('¿Descartar el entreno?', 'Se pierde todo lo que anotaste en este entreno.', 'Descartar', true, () => {
      Datos.enCurso = null; descanso.fin = 0; guardar(); p.cerrar();
    }), 48) : !esNuevo ? boton('Borrar este entreno', 3, () => preguntar('¿Borrar el entreno?', 'Se borra del historial y del progreso. No se puede deshacer.', 'Borrar', true, () => {
      Datos.entrenos = Datos.entrenos.filter(x => x.id !== e.id); guardar(); p.cerrar();
    }), 48) : null].filter(Boolean));
  if (!esNuevo) col.lastChild.classList.add('peligro-abajo');
  col.appendChild(h('div.espacio-descanso'));

  // Panel del descanso: ocupa la mitad de abajo de la pantalla, con el reloj enorme.
  const reloj = relojCircular();
  const accion = (s, principal, hacer) => h('button.desc-boton' + (principal ? '.principal' : ''), { type: 'button', onclick: hacer }, s);
  const panel = h('div.panel-descanso', { hidden: true }, reloj, h('div.desc-botones', null,
    accion('−15 s', false, () => { descanso.fin -= 15000; if (descanso.fin <= Date.now()) cerrarDescanso(); else actualizarReloj(); }),
    accion('+15 s', false, () => { descanso.fin += 15000; descanso.total += 15; actualizarReloj(); }),
    accion('Saltar', true, cerrarDescanso)));
  p.el.appendChild(panel);

  function cerrarDescanso() { descanso.fin = 0; panel.hidden = true; }
  function empezarDescanso(seg) {
    if (!enCurso || seg <= 0) return;
    descanso.total = seg; descanso.fin = Date.now() + seg * 1000; descanso.entreno = e.id;
    panel.hidden = false; actualizarReloj();
  }
  function avisoFin() {
    if (Datos.vibrar) vibrar([0, 250, 120, 250]);
    if (Datos.sonido) pitido();
    tostada('¡Terminó el descanso!');
  }
  function actualizarReloj() {
    subtitulo.textContent = enCurso ? '⏱ ' + Fmt.reloj(Math.floor((Date.now() - e.inicio) / 1000)) + ` · ${seriesHechas(e)} series`
      : Fmt.fechaLarga(e.inicio) + ' · ' + Fmt.duracion(duracionMin(e));
    if (descanso.fin > 0 && descanso.entreno === e.id && enCurso) {
      const falta = descanso.fin - Date.now();
      if (falta <= 0) {
        // Si el teléfono estuvo apagado mucho más que el descanso, no hace falta avisar tarde.
        const tarde = falta < -5000; cerrarDescanso(); if (!tarde) avisoFin(); return;
      }
      panel.hidden = false;
      reloj.fijar(Math.ceil(falta / 1000), descanso.total, falta / (Math.max(1, descanso.total) * 1000));
    }
  }
  const tic = setInterval(actualizarReloj, 100);
  const alVolverALaApp = () => { if (!document.hidden) { actualizarReloj(); if (enCurso && Datos.pantallaEncendida) mantenerPantalla(true); } };
  document.addEventListener('visibilitychange', alVolverALaApp);
  if (enCurso && Datos.pantallaEncendida) mantenerPantalla(true);

  const guardarSiCurso = () => { if (enCurso) guardar(); };
  const objetivo = ej => (e.dia >= 1 && e.dia <= 7) ? dia(e.dia).items.find(i => i.ej === ej) || null : null;

  function pintar() {
    const y = p.scroll.scrollTop;
    if (fecha) { fecha.textContent = ''; fecha.appendChild(filaFecha()); }
    notaBtn.textContent = e.nota ? 'Nota: ' + e.nota : 'Agregar una nota';
    lista.textContent = '';
    if (!e.ejercicios.length) lista.appendChild(texto('Todavía no hay ejercicios. Agregá el primero.', 'vacio'));
    e.ejercicios.forEach((x, i) => lista.appendChild(tarjetaEjercicio(i, x)));
    actualizarReloj();
    p.scroll.scrollTop = y;
  }

  function tarjetaEjercicio(i, x) {
    const ej = ejercicio(x.ej);
    const obj = objetivo(x.ej);
    const sub = [];
    if (obj) sub.push(`Objetivo: ${obj.series} × ${repsTexto(ej, obj)}` + (obj.kg > 0 ? ` · ${Fmt.kg(obj.kg)} kg` : ''));
    if (x.descanso > 0 && ej.tipo !== Tipo.CARDIO) sub.push(`descanso ${Fmt.seg(x.descanso)}`);
    const t = h('div.tarjeta.ej-entreno', null,
      h('div.ej-cab', null, miniatura(ej, 48, true),
        h('div.col.tocable', { onclick: () => abrirEjercicio(x.ej) }, h('div.ej-nombre', null, ej.nombre), sub.length ? h('div.ej-sub', null, sub.join(' · ')) : null),
        h('button.icono-boton', { type: 'button', 'aria-label': 'Opciones', onclick: () => menuEjercicio(i, x) }, icono('mas', 22, C.TEXTO2))),
      x.nota ? h('div.ej-nota', null, x.nota) : null);
    const [colA, colB] = ej.tipo === Tipo.CORPORAL ? ['+KG', 'REPS'] : ej.tipo === Tipo.TIEMPO ? ['', 'SEG'] : ej.tipo === Tipo.CARDIO ? ['KM', 'MIN'] : ['KG', 'REPS'];
    t.appendChild(h('div.serie.encabezado', null, h('div.s-n', null, 'SERIE'), h('div.s-ant', null, 'ANTERIOR'), h('div.s-c', null, colA), h('div.s-c', null, colB), h('div.s-ok')));
    const anteriores = anterior(x.ej, e);
    let n = 0;
    x.series.forEach((s, k) => {
      if (s.tipo !== 'C') n++;
      t.appendChild(filaSerie(ej, x, k, s, s.tipo === 'C' ? 'C' : s.tipo === 'N' ? String(n) : s.tipo, anteriores[k] || null, obj));
    });
    t.appendChild(h('button.agregar-serie', { type: 'button', onclick: () => {
      const ult = x.series[x.series.length - 1];
      x.series.push(nuevaSerie(ult ? ult.kg : 0, ult ? ult.reps : 0, 'N', false));
      guardarSiCurso(); pintar();
    } }, '+ Agregar serie'));
    return t;
  }

  function celda(valor, pista, decimal, cambio) {
    const c = h('input.celda', { type: 'text', value: valor, placeholder: pista, autocomplete: 'off', enterkeyhint: 'next' });
    c.inputMode = decimal ? 'decimal' : 'numeric';
    c.addEventListener('focus', () => setTimeout(() => { try { c.select(); c.setSelectionRange(0, c.value.length); } catch (_) { } }, 0));
    c.addEventListener('input', () => {
      const limpio = c.value.replace(decimal ? /[^0-9.,]/g : /[^0-9]/g, '');
      if (limpio !== c.value) c.value = limpio;
      cambio(c.value);
    });
    c.addEventListener('keydown', ev => {
      if (ev.key !== 'Enter') return;
      ev.preventDefault();
      const todas = Array.from(lista.querySelectorAll('input.celda'));
      const sig = todas[todas.indexOf(c) + 1];
      if (sig) sig.focus(); else c.blur();
    });
    return c;
  }

  function filaSerie(ej, x, k, s, rotulo, ant, obj) {
    const colorRot = { C: 'var(--oro)', F: 'var(--rojo)', D: 'var(--violeta)' }[s.tipo] || 'var(--texto)';
    const antTxt = !ant ? '—' : ej.tipo === Tipo.TIEMPO ? Fmt.seg(ant.reps) : ej.tipo === Tipo.CARDIO ? `${Fmt.kg(ant.kg)} km · ${ant.reps}′`
      : ej.tipo === Tipo.CORPORAL ? (ant.kg > 0 ? `+${Fmt.kg(ant.kg)} × ${ant.reps}` : `${ant.reps} reps`) : `${Fmt.kg(ant.kg)} × ${ant.reps}`;
    const pistaKg = ant ? ant.kg : obj ? obj.kg : 0;
    const pistaReps = ant ? ant.reps : obj ? obj.repsMin : 0;
    const campoA = celda(Fmt.campo(s.kg), pistaKg > 0 ? Fmt.campo(pistaKg) : ej.tipo === Tipo.CORPORAL ? '0' : '', true, v => { s.kg = Fmt.num(v) || 0; guardarSiCurso(); });
    const campoB = celda(s.reps > 0 ? String(s.reps) : '', pistaReps > 0 ? String(pistaReps) : '', false, v => { s.reps = parseInt(v, 10) || 0; guardarSiCurso(); });
    const check = h('button.s-check' + (s.hecha ? '.hecha' : ''), { type: 'button', 'aria-label': s.hecha ? 'Desmarcar serie' : 'Marcar serie hecha' }, icono('check', 20));
    check.addEventListener('click', () => {
      prepararSonido();
      if (!s.hecha) {
        if (s.reps === 0 && pistaReps > 0) { s.reps = pistaReps; if (s.kg === 0) s.kg = pistaKg; }
        if (s.reps === 0) { tostada(ej.tipo === Tipo.TIEMPO ? 'Anotá los segundos' : ej.tipo === Tipo.CARDIO ? 'Anotá los minutos' : 'Anotá las repeticiones'); return; }
        s.hecha = true; vibrar(30);
        empezarDescanso(s.tipo !== 'C' ? x.descanso : Math.min(x.descanso, 60));
      } else s.hecha = false;
      guardarSiCurso(); pintar();
    });
    return h('div.serie' + (s.hecha ? '.hecha' : ''), null,
      h('button.s-n', { type: 'button', style: { color: colorRot }, onclick: () => menuSerie(x, k) }, rotulo),
      h('button.s-ant', { type: 'button', onclick: () => {
        if (!ant) return;
        campoA.value = Fmt.campo(ant.kg); s.kg = ant.kg;
        campoB.value = ant.reps > 0 ? String(ant.reps) : ''; s.reps = ant.reps; guardarSiCurso();
      } }, antTxt),
      ej.tipo === Tipo.TIEMPO ? h('div.s-c') : h('div.s-c', null, campoA),
      h('div.s-c', null, campoB),
      h('div.s-ok', null, check));
  }

  function menuSerie(x, k) {
    elegirDe(`Serie ${k + 1}`, ['Serie normal', 'Calentamiento', 'Al fallo', 'Drop set', 'Borrar serie'], op => {
      const s = x.series[k];
      if (op === 4) x.series.splice(k, 1); else s.tipo = ['N', 'C', 'F', 'D'][op];
      guardarSiCurso(); pintar();
    });
  }

  function menuEjercicio(i, x) {
    const ej = ejercicio(x.ej);
    const ops = [x.nota ? 'Cambiar nota' : 'Agregar nota'];
    if (ej.tipo !== Tipo.CARDIO) ops.push('Tiempo de descanso');
    ops.push('Ver progreso'); if (i > 0) ops.push('Subir'); if (i < e.ejercicios.length - 1) ops.push('Bajar');
    ops.push('Cambiar por otro ejercicio', 'Quitar ejercicio');
    elegirDe(ej.nombre, ops, k => {
      const o = ops[k];
      if (o === 'Agregar nota' || o === 'Cambiar nota') {
        const c = campo('Nota', x.nota);
        return new Ventana('Nota').agregar(c).boton('Guardar', 0, () => { x.nota = c.value.trim(); guardarSiCurso(); pintar(); }).boton('Cancelar', 2).mostrar();
      }
      if (o === 'Tiempo de descanso') {
        const tiempos = [0, 30, 45, 60, 90, 120, 150, 180, 240, 300];
        return elegirDe('Descanso entre series', tiempos.map(t => t === 0 ? 'Sin descanso' : conMin(t)), op => { x.descanso = tiempos[op]; guardarSiCurso(); pintar(); });
      }
      if (o === 'Ver progreso') return abrirEjercicio(x.ej);
      if (o === 'Subir') { e.ejercicios.splice(i, 1); e.ejercicios.splice(i - 1, 0, x); }
      if (o === 'Bajar') { e.ejercicios.splice(i, 1); e.ejercicios.splice(i + 1, 0, x); }
      if (o === 'Cambiar por otro ejercicio') return elegirEjercicios(false, ids => { x.ej = ids[0]; guardarSiCurso(); pintar(); });
      if (o === 'Quitar ejercicio') return preguntar(`¿Quitar ${ej.nombre}?`, 'Se borran sus series de este entreno.', 'Quitar', true, () => {
        e.ejercicios = e.ejercicios.filter(y => y !== x); guardarSiCurso(); pintar();
      });
      guardarSiCurso(); pintar();
    });
  }

  function agregarEjercicio() {
    elegirEjercicios(true, ids => {
      ids.forEach(id => {
        const ej = ejercicio(id);
        const x = { ej: id, nota: '', descanso: ej.tipo === Tipo.TIEMPO ? 60 : ej.tipo === Tipo.CARDIO ? 0 : Datos.descansoDef, series: [] };
        for (let k = 0; k < (ej.tipo === Tipo.CARDIO ? 1 : 3); k++) x.series.push(nuevaSerie());
        e.ejercicios.push(x);
      });
      guardarSiCurso(); pintar();
    });
  }

  function cambiarNombre() {
    const c = campo('Nombre del entreno', e.nombre);
    new Ventana('Nombre del entreno').agregar(c).boton('Guardar', 0, () => { e.nombre = c.value.trim(); tituloTv.textContent = e.nombre || 'Entreno'; guardarSiCurso(); }).boton('Cancelar', 2).mostrar();
  }

  function notaEntreno() {
    const c = campo('Cómo te sentiste, algo para recordar…', e.nota);
    new Ventana('Nota del entreno').agregar(c).boton('Guardar', 0, () => { e.nota = c.value.trim(); guardarSiCurso(); pintar(); }).boton('Cancelar', 2).mostrar();
  }

  function filaFecha() {
    const dos = n => String(n).padStart(2, '0');
    const aFecha = ms => { const d = new Date(ms); return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`; };
    return h('div.tarjeta.compacta', null,
      fila('Fecha y hora', Fmt.fechaLarga(e.inicio) + ' · ' + Fmt.hora(e.inicio), null, () => {
        const d = new Date(e.inicio);
        const f = h('input.campo', { type: 'date', value: aFecha(e.inicio), max: aFecha(Date.now()) });
        const hr = h('input.campo', { type: 'time', value: `${dos(d.getHours())}:${dos(d.getMinutes())}` });
        const v = new Ventana('Fecha y hora').agregar(h('div.rotulo', null, 'Día'), f, h('div.rotulo', null, 'Hora'), hr);
        v.sinFoco = true;
        v.boton('Guardar', 0, () => {
          if (!f.value) return;
          const [a, m, dd] = f.value.split('-').map(Number);
          const [hh, mm] = (hr.value || '19:00').split(':').map(Number);
          const dur = Math.max(0, e.fin - e.inicio);
          let ini = new Date(a, m - 1, dd, hh, mm).getTime();
          if (ini > Date.now()) ini = Date.now();
          e.inicio = ini; e.fin = ini + dur; pintar();
        }).boton('Cancelar', 2).mostrar();
      }),
      fila('Duración', Fmt.duracion(duracionMin(e)), null, () => {
        const c = campo('Minutos', String(duracionMin(e)), 'numero');
        new Ventana('¿Cuántos minutos duró?').agregar(c).boton('Guardar', 0, () => {
          const m = limitar(entero(c.value, 0), 0, 600); e.fin = e.inicio + m * 60000; pintar();
        }).boton('Cancelar', 2).mostrar();
      }));
  }

  // ---------- Terminar / guardar ----------
  function terminar() {
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    const sinMarcar = e.ejercicios.reduce((n, x) => n + x.series.filter(s => !s.hecha && !vacia(s)).length, 0);
    if (sinMarcar > 0) {
      return new Ventana(`Hay ${sinMarcar} ${sinMarcar === 1 ? 'serie cargada' : 'series cargadas'} sin marcar`, '¿Las contamos como hechas?')
        .boton('Sí, contarlas', 0, () => { e.ejercicios.forEach(x => x.series.forEach(s => { if (!vacia(s)) s.hecha = true; })); cerrarEntreno(); })
        .boton('No, descartarlas', 1, cerrarEntreno).boton('Volver', 2).mostrar();
    }
    cerrarEntreno();
  }

  function cerrarEntreno() {
    const limpio = copia(e);
    limpio.ejercicios.forEach(x => { x.series = x.series.filter(s => s.hecha); });
    limpio.ejercicios = limpio.ejercicios.filter(x => x.series.length);
    if (!limpio.ejercicios.length) {
      const v = new Ventana('No marcaste ninguna serie', 'Para guardar el entreno, marcá con ✓ las series que hiciste.');
      if (enCurso) v.boton('Descartar entreno', 3, () => { Datos.enCurso = null; descanso.fin = 0; guardar(); p.cerrar(); });
      v.boton('Volver', 2, pintar).mostrar();
      return;
    }
    e = limpio;
    if (enCurso) { e.fin = Date.now(); Datos.enCurso = null; descanso.fin = 0; }
    if (e.fin <= e.inicio) e.fin = e.inicio + 60 * 60000;
    Datos.entrenos = Datos.entrenos.filter(x => x.id !== e.id);
    Datos.entrenos.push(e);
    ordenar(); guardar();
    if (enCurso || esNuevo) resumen(); else p.cerrar();
  }

  function resumen() {
    const v = new Ventana(enCurso ? '¡Entreno terminado!' : 'Entreno guardado');
    const dato = (a, b) => h('div.col', null, h('div.dato-v', null, a), h('div.dato-n', null, b));
    v.agregar(h('div.datos', null, dato(Fmt.duracion(duracionMin(e)), 'Duración'), dato(Fmt.miles(volumen(e)) + ' kg', 'Volumen'), dato(String(seriesHechas(e)), 'Series')));
    const rec = records(e, Fmt);
    if (rec.length) { v.agregar(h('div.etiqueta.oro', null, 'Récords nuevos')); rec.forEach(r => v.agregar(h('div.record-nuevo', null, '★  ' + r))); }
    else v.agregar(texto('Bien ahí. Cada entreno suma.', 'gris'));
    v.agregar(h('div.firma', null, logo(32, 9), h('div', null, `Entrenaste en ${Marca.GIMNASIO}`)));
    v.boton('Listo', 0, () => p.cerrar());
    v.alCancelar = () => p.cerrar();
    v.sinFoco = true; v.mostrar();
  }

  pintar();
}
