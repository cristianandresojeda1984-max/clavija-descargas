// Rutina Gim (web). Desarrollado por Cristian Ojeda.
// La app: las cinco pestañas (Hoy, Rutina, Historial, Progreso, Yo), la presentación del logo,
// la credencial del socio, instalar en el teléfono, versiones nuevas y copias de los datos.

import {
  Datos, Tipo, cargar, guardar, aJson, desdeJson, dia, ejercicio, hoyDia, hayRutina, entrenaDia, nuevoEntreno, seriesHechas,
  volumen, duracionMin, marcas, records, racha, inicioDia, inicioSemana, diaDeSemana, PLANTILLAS, aplicarPlantilla, entrenoJson,
  NOMBRES_DIA, INICIAL_DIA,
} from './modelo.js';
import {
  h, texto, etiqueta, icono, boton, chip, campo, fila, interruptor, Ventana, preguntar, elegirDe, aviso, tostada, separador,
  aplicarTema, TEMAS, ACENTOS, C, Fmt, hayCapas, alfa,
} from './ui.js';
import { miniatura, vistaAnimada, PELOS, colorPelo, olvidar, repintarTodas } from './anim.js';
import { graficoBarras, graficoLinea, barraFina } from './graficos.js';
import { abrirDiaRutina, abrirEntreno, abrirEjercicio, editarEjercicio, conectar, repsTexto, logo } from './pantallas.js';
import { Marca, Socio } from './marca.js';
import { VERSION } from './version.js';
import { iniciarGimnasio, tarjetaHoy, filasYo, abrirGimnasio, sincronizar } from './gimnasio.js';

const TABS = [['Hoy', 'hoy'], ['Rutina', 'rutina'], ['Historial', 'historial'], ['Progreso', 'progreso'], ['Yo', 'yo']];
let tab = 0, mesHistorial = 0, alTic = null, insignia = null, presentando = false;
const contenido = document.getElementById('contenido');
const nav = document.getElementById('nav');

function mostrar(t) {
  tab = t; alTic = null;
  try { sessionStorage.setItem('rg.tab', String(t)); } catch (_) { }
  contenido.textContent = '';
  contenido.appendChild([vistaHoy, vistaRutina, vistaHistorial, vistaProgreso, vistaYo][t]());
  contenido.scrollTop = 0;
  pintarNav();
}

function pintarNav() {
  nav.textContent = '';
  TABS.forEach(([nombre, ic], i) => {
    nav.appendChild(h('button.nav-item' + (i === tab ? '.activo' : ''), { type: 'button', onclick: () => { if (tab !== i) mostrar(i); else contenido.scrollTo({ top: 0, behavior: 'smooth' }); } },
      h('span.pastilla', null, icono(ic, 22)), h('span.nav-t', null, nombre)));
  });
}

/** Contenedor estándar de una pestaña: título grande + contenido. */
function pagina(titulo, sub, accion) {
  const col = h('div.pagina');
  col.appendChild(h('div.cabecera', null, h('div.col', null, sub ? h('div.sub', null, sub) : null, h('h1.titulo', null, titulo)), accion || null, insigniaMarca()));
  return col;
}

// ==================== Hoy ====================
function vistaHoy() {
  const ahora = Date.now();
  const col = pagina(Datos.nombre ? `¡Hola, ${Datos.nombre}!` : '¡A darle!', Fmt.fechaLarga(ahora));
  const avisoInstalar = tarjetaInstalar();
  if (avisoInstalar) col.appendChild(avisoInstalar);
  const gim = tarjetaHoy();
  if (gim) col.appendChild(gim);
  sincronizar();

  // Semana
  const iniSem = inicioSemana(ahora);
  const hechos = new Set(Datos.entrenos.filter(e => e.inicio >= iniSem).map(e => diaDeSemana(e.inicio)));
  const hoy = hoyDia();
  const filaSem = h('div.semana');
  for (let d = 1; d <= 7; d++) {
    const hecho = hechos.has(d), descansa = !entrenaDia(d);
    filaSem.appendChild(h('div.sem-dia', null, h('div.sem-l' + (d === hoy ? '.hoy' : ''), null, INICIAL_DIA[d - 1]),
      h('div.sem-c' + (hecho ? '.hecho' : d === hoy ? '.hoy' : descansa ? '.descansa' : ''), null, hecho ? icono('check', 18) : null)));
  }
  col.appendChild(h('div.tarjeta', null, h('div.fila-cab', null, etiqueta('Esta semana'), h('div.chico2', null, `${hechos.size} ${hechos.size === 1 ? 'entreno' : 'entrenos'}`)), filaSem));

  // Entreno en curso
  const e = Datos.enCurso;
  if (e) {
    const reloj = h('div.curso-reloj');
    col.appendChild(h('div.tarjeta.en-curso.tocable', { onclick: () => abrirEntreno('curso') },
      h('div.etiqueta', null, 'Entreno en curso'), h('div.fila-cab', null, h('div.curso-t', null, e.nombre), reloj),
      h('div.curso-s', null, `${seriesHechas(e)} series hechas · tocá para seguir`)));
    alTic = () => { reloj.textContent = Fmt.reloj(Math.floor((Date.now() - e.inicio) / 1000)); };
    alTic();
  }

  // Lo que toca hoy
  const dr = dia(hoy);
  const hoyHecho = Datos.entrenos.find(x => inicioDia(x.inicio) === inicioDia(ahora));
  const t = h('div.tarjeta');
  if (!hayRutina()) {
    t.append(etiqueta('Para arrancar'), h('div.t-hoy', null, 'Armá tu rutina de la semana'),
      texto('Elegí qué hacés cada día, con sus series, repeticiones y peso. Podés partir de una rutina de ejemplo y cambiarla a tu gusto.', 'gris alto'),
      boton('Armar mi rutina', 0, () => mostrar(1)));
  } else if (!entrenaDia(hoy)) {
    t.append(etiqueta('Hoy'), h('div.t-hoy', null, 'Toca descansar'));
    const prox = [1, 2, 3, 4, 5, 6, 7].map(k => (hoy - 1 + k) % 7 + 1).find(entrenaDia);
    if (prox) t.appendChild(texto(`Lo próximo: ${NOMBRES_DIA[prox - 1].toLowerCase()}, ${dia(prox).nombre || 'entreno'}.`, 'gris'));
    t.appendChild(boton('Entrenar igual', 1, () => elegirDia(empezar)));
  } else {
    t.append(h('div.fila-cab', null, etiqueta('Hoy toca'), hoyHecho ? h('div.ya-hecho', null, '✓ Ya entrenaste hoy') : null),
      h('div.t-hoy.grande', null, dr.nombre || NOMBRES_DIA[hoy - 1]));
    dr.items.forEach(it => {
      const ej = ejercicio(it.ej);
      t.appendChild(h('div.item-hoy', null, miniatura(ej, 42, true), h('div.col', null, ej.nombre), h('div.item-hoy-r', null, `${it.series} × ${repsTexto(ej, it)}`)));
    });
    const b = boton(hoyHecho ? 'Entrenar de nuevo' : 'Empezar entreno', hoyHecho ? 1 : 0, () => empezar(hoy), 56);
    t.appendChild(b);
  }
  col.appendChild(t);
  if (hayRutina()) col.appendChild(h('div.dos-botones', null, boton('Otro día', 1, () => elegirDia(empezar), 50), boton('Entreno libre', 1, () => empezar(0), 50)));

  const ult = Datos.entrenos[0];
  if (ult) col.append(h('div.etiqueta.titulo-seccion', null, 'Último entreno'), tarjetaEntreno(ult));
  return col;
}

/** Tarjeta resumen de un entreno (para Hoy e Historial). */
function tarjetaEntreno(e) {
  const rec = records(e, Fmt).length;
  const dato = (v, n) => h('div.col', null, h('div.dato-v.chico', null, v), h('div.dato-n', null, n));
  const hechos = e.ejercicios.filter(x => x.series.some(s => s.hecha));
  return h('div.tarjeta.tocable', { onclick: () => abrirEntreno('editar', e.id) },
    h('div.fila-cab', null, h('div.col', null, h('div.te-t', null, e.nombre || 'Entreno'), h('div.chico2', null, Fmt.relativa(e.inicio) + ' · ' + Fmt.hora(e.inicio))),
      rec > 0 ? h('div.insignia-record', null, `★ ${rec} ${rec === 1 ? 'récord' : 'récords'}`) : null),
    h('div.datos', null, dato(Fmt.duracion(duracionMin(e)), 'Duración'), dato(Fmt.miles(volumen(e)) + ' kg', 'Volumen'), dato(String(seriesHechas(e)), 'Series')),
    hechos.slice(0, 4).map(x => h('div.te-ej', null, `${x.series.filter(s => s.hecha).length} × ${ejercicio(x.ej).nombre}`)),
    hechos.length > 4 ? h('div.chico3', null, `y ${hechos.length - 4} más`) : null);
}

// ---------- Entrenos ----------
function empezar(d) {
  const curso = Datos.enCurso;
  if (curso) {
    return new Ventana('Tenés un entreno sin terminar', `"${curso.nombre}" empezó a las ${Fmt.hora(curso.inicio)}.`)
      .boton('Seguir con ese', 0, () => abrirEntreno('curso'))
      .boton('Descartarlo y empezar otro', 3, () => { Datos.enCurso = null; guardar(); empezar(d); })
      .boton('Cancelar', 2).mostrar();
  }
  Datos.enCurso = nuevoEntreno(d);
  guardar();
  abrirEntreno('curso');
}

function cargarDiaPasado(fecha) {
  elegirDe('¿Qué hiciste ese día?', ['Un día de mi rutina', 'Entreno libre (lo armo yo)'], op => {
    const abrir = d => {
      const e = nuevoEntreno(d);
      const f = new Date(fecha); f.setHours(19, 0, 0, 0);
      e.id = Date.now(); e.inicio = f.getTime(); e.fin = e.inicio + 60 * 60000;
      abrirEntreno('nuevo', e);
    };
    if (op === 1) abrir(0); else elegirDia(abrir);
  });
}

function elegirDia(alElegir) {
  const dias = [1, 2, 3, 4, 5, 6, 7].filter(entrenaDia);
  if (!dias.length) return alElegir(0);
  elegirDe('¿Qué día de la rutina?', dias.map(d => NOMBRES_DIA[d - 1] + ' · ' + (dia(d).nombre || 'sin nombre')), i => alElegir(dias[i]));
}

// ==================== Rutina ====================
function vistaRutina() {
  const col = pagina('Tu rutina', 'Lo que hacés cada día de la semana');
  const hoy = hoyDia();
  for (let d = 1; d <= 7; d++) {
    const dr = dia(d), entrena = entrenaDia(d);
    const nombres = dr.items.map(i => ejercicio(i.ej).nombre);
    const sub = entrena ? nombres.slice(0, 2).join(', ') + (nombres.length > 2 ? ` y ${nombres.length - 2} más` : '') : 'Tocá para armar este día';
    col.appendChild(h('div.dia-rutina.tocable' + (d === hoy ? '.hoy' : ''), { onclick: () => abrirDiaRutina(d) },
      h('div.dia-circ' + (entrena ? '.entrena' : ''), null, NOMBRES_DIA[d - 1].slice(0, 3)),
      h('div.col', null, h('div.dia-arriba', null, h('span.dia-t' + (entrena ? '' : '.apagado'), null, entrena ? (dr.nombre || NOMBRES_DIA[d - 1]) : 'Descanso'),
        d === hoy ? h('span.marca-hoy', null, 'HOY') : null), h('div.dia-s', null, sub)),
      entrena ? h('div.dia-n', null, String(dr.items.length)) : null,
      icono('flecha', 18, C.TEXTO3)));
  }
  col.appendChild(boton('Usar una rutina de ejemplo', 1, elegirPlantilla));
  col.lastChild.classList.add('separado-arriba');
  const consejos = h('div.tarjeta', null, etiqueta('Para armarla bien'));
  ['Repeticiones: de 3 a 5 para fuerza, de 6 a 12 para ganar músculo y de 12 a 20 para resistencia.',
    'Subí el peso cuando completes todas las series llegando al número más alto de repeticiones.',
    'Descanso entre series: 2 a 3 minutos en los ejercicios pesados (sentadilla, press, peso muerto) y 1 minuto en los chicos.',
    'Cada músculo crece mejor si lo trabajás 2 veces por semana.'].forEach(c => consejos.appendChild(h('div.consejo', null, '•  ' + c)));
  col.appendChild(consejos);
  return col;
}

function elegirPlantilla() {
  const v = new Ventana('Rutinas de ejemplo', 'Se cargan los ejercicios con series y repeticiones. Después cambiás lo que quieras.');
  PLANTILLAS.forEach(p => v.agregar(fila(p.nombre, p.detalle, null, () => {
    v.cerrar();
    const hacer = () => { aplicarPlantilla(p); mostrar(1); };
    if (Datos.rutina.some(d => d.items.length)) preguntar('¿Reemplazar tu rutina?', `Se borra la rutina que tenés ahora y se carga "${p.nombre}". Tus entrenos anotados no se tocan.`, 'Reemplazar', true, hacer);
    else hacer();
  })));
  v.boton('Cancelar', 2).mostrar();
}

// ==================== Historial ====================
function vistaHistorial() {
  if (!mesHistorial) mesHistorial = Date.now();
  const n = Datos.entrenos.length;
  const col = pagina('Historial', `${n} ${n === 1 ? 'entreno anotado' : 'entrenos anotados'}`);
  const m0 = new Date(mesHistorial); m0.setDate(1); m0.setHours(0, 0, 0, 0);
  const iniMes = m0.getTime();
  const diasMes = new Date(m0.getFullYear(), m0.getMonth() + 1, 0).getDate();
  const primerDia = diaDeSemana(iniMes);
  const finMes = new Date(m0.getFullYear(), m0.getMonth() + 1, 1).getTime();
  const delMes = Datos.entrenos.filter(e => e.inicio >= iniMes && e.inicio < finMes);
  const conEntreno = new Set(delMes.map(e => new Date(e.inicio).getDate()));

  const flecha = (ic, delta, etq) => h('button.flecha-mes', { type: 'button', 'aria-label': etq, onclick: () => {
    const d = new Date(mesHistorial); d.setDate(1); d.setMonth(d.getMonth() + delta); mesHistorial = d.getTime(); mostrar(2);
  } }, icono(ic, 22));
  const t = h('div.tarjeta', null, h('div.mes-cab', null, flecha('atras', -1, 'Mes anterior'), h('div.mes-t', null, Fmt.mesAnio(iniMes)), flecha('flecha', 1, 'Mes siguiente')),
    h('div.cal-enc', null, INICIAL_DIA.map(x => h('div', null, x))));
  const hoy = inicioDia(Date.now());
  const grilla = h('div.cal');
  for (let k = 0; k < primerDia - 1; k++) grilla.appendChild(h('div'));
  for (let d = 1; d <= diasMes; d++) {
    const fechaD = new Date(m0.getFullYear(), m0.getMonth(), d).getTime();
    const hecho = conEntreno.has(d), esHoy = fechaD === hoy, futuro = fechaD > hoy;
    grilla.appendChild(h('div', null, h('button.cal-d' + (hecho ? '.hecho' : esHoy ? '.hoy' : futuro ? '.futuro' : ''), { type: 'button', onclick: () => {
      const delDia = delMes.filter(e => inicioDia(e.inicio) === fechaD);
      if (delDia.length === 1) abrirEntreno('editar', delDia[0].id);
      else if (delDia.length > 1) elegirDe(Fmt.fechaLarga(fechaD), delDia.map(e => e.nombre + ' · ' + Fmt.hora(e.inicio)), i => abrirEntreno('editar', delDia[i].id));
      else if (!futuro) preguntar('Cargar un entreno', `¿Querés anotar lo que hiciste el ${Fmt.fechaLarga(fechaD).toLowerCase()}?`, 'Cargar', false, () => cargarDiaPasado(fechaD));
    } }, String(d))));
  }
  t.appendChild(grilla);
  col.appendChild(t);

  col.appendChild(boton('+ Cargar un día que no anotaste', 1, () => {
    const dos = x => String(x).padStart(2, '0');
    const aF = ms => { const d = new Date(ms); return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`; };
    const f = h('input.campo', { type: 'date', value: aF(Date.now()), max: aF(Date.now()) });
    const v = new Ventana('¿Qué día fue?').agregar(f);
    v.sinFoco = true;
    v.boton('Seguir', 0, () => { if (!f.value) return; const [a, m, d] = f.value.split('-').map(Number); cargarDiaPasado(new Date(a, m - 1, d, 12).getTime()); })
      .boton('Cancelar', 2).mostrar();
  }));
  col.lastChild.classList.add('abajo16');

  if (!delMes.length) col.appendChild(texto(n === 0 ? 'Cuando termines tu primer entreno, aparece acá.' : 'No hay entrenos en este mes.', 'vacio'));
  else {
    col.appendChild(h('div.etiqueta.titulo-seccion', null, `${delMes.length} ${delMes.length === 1 ? 'entreno' : 'entrenos'} · ${Fmt.miles(delMes.reduce((s, e) => s + volumen(e), 0))} kg en total`));
    delMes.forEach(e => col.appendChild(tarjetaEntreno(e)));
  }
  return col;
}

// ==================== Progreso ====================
function vistaProgreso() {
  const col = pagina('Progreso', 'Cómo venís');
  const SEM = 7 * 86400000, iniSem = inicioSemana(Date.now());
  const cuadro = (v, n, color) => h('div.cuadro', null, h('div.cuadro-v', { style: { color } }, v), h('div.cuadro-n', null, n));
  const r = racha();
  col.appendChild(h('div.cuadros', null, cuadro(String(Datos.entrenos.length), 'Entrenos', 'var(--texto)'),
    cuadro(String(Datos.entrenos.filter(e => e.inicio >= iniSem).length), 'Esta semana', 'var(--acento)'),
    cuadro(String(r), r === 1 ? 'Semana seguida' : 'Semanas seguidas', 'var(--oro)')));

  if (!Datos.entrenos.length) {
    col.appendChild(h('div.tarjeta', null, h('div.t-grande', null, 'Acá vas a ver tu progreso'),
      texto('Cuando anotes entrenos, aparecen tus récords, el volumen de cada semana y cómo sube el peso en cada ejercicio.', 'gris alto arriba6')));
  } else {
    const semanas = [7, 6, 5, 4, 3, 2, 1, 0].map(k => inicioSemana(iniSem - k * SEM + SEM / 2));
    const valores = semanas.map(ini => Datos.entrenos.filter(e => e.inicio >= ini && e.inicio < ini + SEM).reduce((s, e) => s + volumen(e), 0));
    col.appendChild(h('div.tarjeta', null, etiqueta('Volumen por semana'), texto('Kilos levantados en total (peso × repeticiones)', 'chico3 abajo10'),
      graficoBarras(valores, semanas.map((ini, i) => i === 7 ? 'Esta' : Fmt.diaMes(ini)))));

    const porMusculo = {};
    Datos.entrenos.filter(e => e.inicio >= iniSem).forEach(e => e.ejercicios.forEach(x => {
      const m = ejercicio(x.ej).musculo, c = x.series.filter(s => s.hecha && s.tipo !== 'C').length;
      if (c > 0) porMusculo[m] = (porMusculo[m] || 0) + c;
    }));
    const tm = h('div.tarjeta', null, etiqueta('Series por músculo esta semana'));
    const ent = Object.entries(porMusculo).sort((a, b) => b[1] - a[1]);
    if (!ent.length) tm.appendChild(texto('Todavía no entrenaste esta semana.', 'gris arriba8'));
    else { const max = ent[0][1]; ent.forEach(([m, c]) => tm.appendChild(h('div.musculo', null, h('div.musculo-t', null, m), barraFina(c / max), h('div.musculo-n', null, String(c))))); }
    col.appendChild(tm);

    const usados = new Map();
    Datos.entrenos.forEach(e => e.ejercicios.forEach(x => { if (x.series.some(s => s.hecha) && !usados.has(x.ej)) usados.set(x.ej, e.inicio); }));
    col.appendChild(h('div.etiqueta.titulo-seccion', null, 'Tus ejercicios'));
    usados.forEach((ultima, id) => {
      const ej = ejercicio(id), m = marcas(id);
      const mejor = ej.tipo === Tipo.PESO ? `${Fmt.kg(m.kg)} kg` : ej.tipo === Tipo.CORPORAL ? (m.kg > 0 ? `+${Fmt.kg(m.kg)} kg` : `${m.reps} reps`) : ej.tipo === Tipo.TIEMPO ? Fmt.seg(m.reps) : `${Fmt.kg(m.kg)} km`;
      col.appendChild(h('div.item-ej.tocable', { onclick: () => abrirEjercicio(id) }, miniatura(ej, 48),
        h('div.col', null, h('div.item-t', null, ej.nombre), h('div.chico3', null, 'Última vez: ' + Fmt.relativa(ultima).toLowerCase())),
        h('div.mejor', null, h('div.mejor-v', null, mejor), h('div.chico3', null, 'mejor'))));
    });
  }

  if (Datos.pesajes.length >= 2) {
    const dif = Datos.pesajes[0].kg - Datos.pesajes[Datos.pesajes.length - 1].kg;
    col.appendChild(h('div.tarjeta.arriba12', null, h('div.fila-cab', null, etiqueta('Peso corporal'), h('div.chico2.negrita', null, (dif > 0 ? '+' : '') + Fmt.kg(Math.round(dif * 10) / 10) + ' kg')),
      graficoLinea(Datos.pesajes.slice().reverse().slice(-30).map(p => [p.fecha, p.kg]), C.CELESTE)));
  }
  return col;
}

// ==================== Yo ====================
function vistaYo() {
  const col = pagina('Yo', 'Tus datos y ajustes');
  const colorEstado = Socio.color();
  col.appendChild(h('div.tarjeta.tu-gimnasio.tocable', { onclick: verEstadoSocio }, logo(56, 14),
    h('div.col', null, h('div.etiqueta.gris-marca', null, 'Tu gimnasio'), h('div.gim-nombre', null, Marca.GIMNASIO)),
    h('div.estado-chip', { style: { color: colorEstado, background: alfa(colorEstado, 0x26) } }, Socio.estado)));
  col.appendChild(h('div.tarjeta.compacta', null, filasYo(() => mostrar(4))));

  col.appendChild(h('div.tarjeta.compacta', null,
    fila('Nombre', Datos.nombre || 'Sin cargar', null, () => {
      const c = campo('Cómo te llamo', Datos.nombre);
      new Ventana('Tu nombre').agregar(c).boton('Guardar', 0, () => { Datos.nombre = c.value.trim(); guardar(); mostrar(4); }).boton('Cancelar', 2).mostrar();
    }),
    fila('Altura', Datos.altura > 0 ? `${Datos.altura} cm` : 'Sin cargar', null, () => {
      const c = campo('Centímetros', Datos.altura > 0 ? String(Datos.altura) : '', 'numero');
      new Ventana('Tu altura').agregar(c).boton('Guardar', 0, () => { Datos.altura = Math.min(250, Math.max(0, parseInt(c.value, 10) || 0)); guardar(); mostrar(4); }).boton('Cancelar', 2).mostrar();
    })));

  const ult = Datos.pesajes[0];
  const pc = h('div.tarjeta', null, h('div.fila-cab', null, h('div.col', null, etiqueta('Peso corporal'), h('div.peso-v', null, ult ? `${Fmt.kg(ult.kg)} kg` : '—'), ult ? h('div.chico3', null, Fmt.relativa(ult.fecha)) : null),
    boton('Anotar', 0, () => editarPesaje(null), 44)));
  if (Datos.pesajes.length) {
    pc.appendChild(separador());
    Datos.pesajes.slice(0, 6).forEach(x => pc.appendChild(h('div.pesaje.tocable', { onclick: () => editarPesaje(x) }, h('div.col.gris', null, Fmt.fechaAnio(x.fecha)), h('div.negrita', null, `${Fmt.kg(x.kg)} kg`))));
    if (Datos.pesajes.length > 6) pc.appendChild(texto('El gráfico completo está en Progreso.', 'chico3'));
  }
  col.appendChild(pc);

  col.appendChild(h('div.etiqueta.titulo-seccion', null, 'Ajustes'));
  const a = h('div.tarjeta.compacta');
  const acento = ACENTOS[Math.min(ACENTOS.length - 1, Math.max(0, Datos.acento))];
  a.append(
    fila('Colores', TEMAS[Math.min(2, Math.max(0, Datos.tema))] + ' con ' + acento[0].toLowerCase(), h('div.muestra', { style: { background: C.ACENTO } }), elegirColores),
    fila('Muñeco de los ejercicios', (Datos.muneco === 1 ? 'Mujer' : 'Hombre') + ' · pelo ' + (PELOS[Datos.pelo] || PELOS[0])[0].toLowerCase(), h('div.muestra', { style: { background: colorPelo() } }), elegirMuneco),
    fila('Descanso entre series', 'Para los ejercicios que agregues: ' + Fmt.seg(Datos.descansoDef) + (Datos.descansoDef >= 60 ? ' min' : ''), null, () => {
      const tiempos = [30, 45, 60, 90, 120, 150, 180, 240];
      elegirDe('Descanso por defecto', tiempos.map(t => Fmt.seg(t) + (t >= 60 ? ' min' : '')), i => { Datos.descansoDef = tiempos[i]; guardar(); mostrar(4); });
    }));
  const inter = (t, sub, v, cambio) => { const s = interruptor(v, x => { cambio(x); guardar(); }); a.appendChild(fila(t, sub, s, () => s.cambiar())); };
  const esIos = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!esIos) inter('Vibrar al terminar el descanso', '', Datos.vibrar, x => { Datos.vibrar = x; });
  inter('Sonido al terminar el descanso', esIos ? 'Con la app abierta y el sonido del teléfono activado' : '', Datos.sonido, x => { Datos.sonido = x; });
  inter('Pantalla encendida', 'Mientras anotás un entreno', Datos.pantallaEncendida, x => { Datos.pantallaEncendida = x; });
  a.appendChild(fila('Mis ejercicios', `${Datos.propios.length} creados por vos`, null, misEjercicios));
  col.appendChild(a);

  col.appendChild(h('div.etiqueta.titulo-seccion', null, 'Tus datos'));
  col.appendChild(h('div.tarjeta.compacta', null,
    texto('Todo queda guardado en este teléfono. Si cambiás de celular, guardá una copia y recuperala en el nuevo. La copia sirve también en la app de Android.', 'chico2 alto pad'),
    fila('Guardar una copia', 'Un archivo con tu rutina y tus entrenos', null, exportarCopia),
    fila('Recuperar una copia', 'Reemplaza lo que hay ahora', null, importarCopia)));

  col.appendChild(h('div.etiqueta.titulo-seccion', null, 'Rutina Gim'));
  const ap = h('div.tarjeta.compacta');
  if (!instalada() && (avisoInstalacion.puede || esIos)) ap.appendChild(fila('Instalar en el teléfono', 'Queda como una app más y anda sin internet', null, instalar));
  ap.append(fila('Compartir Rutina Gim', 'Mandale el enlace a quien quieras', null, compartirApp),
    fila('Buscar versión nueva', `Tenés la versión ${VERSION}`, null, () => buscarVersion(true)));
  col.appendChild(ap);
  col.append(h('div.pie', null, `Rutina Gim ${VERSION} · versión web`), h('div.pie', null, 'Desarrollado por Cristian Ojeda'), h('div.pie.offline', { id: 'estado-offline' }, textoOffline()));
  return col;
}

function elegirColores() {
  const v = new Ventana('Colores');
  const temas = h('div.chips-envueltos');
  TEMAS.forEach((n, i) => temas.appendChild(chip(n, i === Datos.tema, () => { Datos.tema = i; cambiarColores(v); })));
  const grilla = h('div.colores');
  const vistos = new Set();
  ACENTOS.forEach(([n, oscuro, claro], i) => {
    if (vistos.has(oscuro) && i !== Datos.acento) return; // la marca genérica tiene el mismo color que Lima
    vistos.add(oscuro);
    const col = C.claro ? claro : oscuro, activo = i === Datos.acento;
    grilla.appendChild(h('button.color', { type: 'button', onclick: () => { Datos.acento = i; cambiarColores(v); } },
      h('span.circ' + (activo ? '.activo' : ''), { style: { background: col } }, activo ? icono('check', 18, C.claro ? '#FFFFFF' : '#10150A') : null), h('span.color-t', null, n)));
  });
  v.agregar(h('div.etiqueta', null, 'Fondo'), temas, h('div.etiqueta.separado', null, 'Color principal'), grilla).boton('Listo').mostrar();
}
function cambiarColores(v) { v.cerrar(); aplicarTema(); guardar(); mostrar(4); elegirColores(); }

function elegirMuneco() {
  const v = new Ventana('Muñeco de los ejercicios');
  const muestra = vistaAnimada('curl_mancuernas', 20); muestra.style.height = '220px'; muestra.classList.add('grande');
  const generos = h('div.chips-envueltos'), filas = h('div.colores');
  const pintar = () => {
    generos.textContent = ''; filas.textContent = '';
    ['Hombre', 'Mujer'].forEach((n, i) => generos.appendChild(chip(n, i === Datos.muneco, () => { Datos.muneco = i; guardar(); pintar(); })));
    PELOS.forEach(([n, col], i) => {
      const activo = i === Datos.pelo;
      filas.appendChild(h('button.color', { type: 'button', onclick: () => { Datos.pelo = i; guardar(); pintar(); } },
        h('span.circ' + (activo ? '.activo' : ''), { style: { background: col } }, activo ? icono('check', 18, '#FFFFFF') : null), h('span.color-t', null, n)));
    });
    repintarTodas();
  };
  pintar();
  v.agregar(muestra, generos, h('div.etiqueta.separado', null, 'Color de pelo'), filas);
  v.sinFoco = true;
  v.boton('Listo', 0, () => mostrar(4)).mostrar();
  v.alCancelar = () => mostrar(4);
}

function editarPesaje(x) {
  const c = campo('Kilos (ej.: 78,5)', x ? Fmt.campo(x.kg) : '', 'decimal');
  const error = h('div.error');
  const v = new Ventana(x ? `Peso del ${Fmt.fechaAnio(x.fecha)}` : 'Anotar peso de hoy').agregar(c, error);
  v.boton('Guardar', 0, () => {
    const kg = Fmt.num(c.value);
    if (kg == null || kg < 20 || kg > 400) { error.textContent = 'Poné el peso en kilos'; return; }
    v.cerrar();
    if (!x) { const hoy = inicioDia(Date.now()); Datos.pesajes = Datos.pesajes.filter(p => inicioDia(p.fecha) !== hoy); Datos.pesajes.push({ fecha: Date.now(), kg }); }
    else x.kg = kg;
    Datos.pesajes.sort((a, b) => b.fecha - a.fecha); guardar(); mostrar(4);
  }, false);
  if (x) v.boton('Borrar', 3, () => { Datos.pesajes = Datos.pesajes.filter(p => p !== x); guardar(); mostrar(4); });
  v.boton('Cancelar', 2).mostrar();
}

function misEjercicios() {
  const v = new Ventana('Mis ejercicios', Datos.propios.length ? null : 'Todavía no creaste ninguno. Si un ejercicio no está en la lista, crealo acá.');
  Datos.propios.slice().sort((a, b) => a.nombre.localeCompare(b.nombre)).forEach(e => v.agregar(fila(e.nombre, e.musculo, null, () => { v.cerrar(); abrirEjercicio(e.id); })));
  v.boton('+ Crear ejercicio', 0, () => editarEjercicio(null, () => mostrar(4))).boton('Cerrar', 2).mostrar();
}

// ---------- Copia de los datos (el mismo archivo que la app Android) ----------
async function exportarCopia() {
  const d = new Date(), dos = n => String(n).padStart(2, '0');
  const nombre = `rutina-gim-copia-${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}.json`;
  const txt = JSON.stringify(aJson(), null, 1);
  const archivo = new File([txt], nombre, { type: 'application/json' });
  try {
    if (navigator.canShare && navigator.canShare({ files: [archivo] })) {
      await navigator.share({ files: [archivo], title: 'Copia de Rutina Gim' });
      return aviso('Copia lista', 'Guardala en un lugar seguro (por ejemplo en Archivos, en Drive o mandátela por mail).');
    }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  const url = URL.createObjectURL(archivo);
  const a = h('a', { href: url, download: nombre }); document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  aviso('Copia guardada', 'Quedó en Descargas. Guardala en un lugar seguro (por ejemplo en Drive o mandátela por mail).');
}

function importarCopia() {
  const entrada = h('input', { type: 'file', accept: '.json,application/json,text/plain' });
  entrada.addEventListener('change', async () => {
    const f = entrada.files && entrada.files[0]; if (!f) return;
    try {
      const j = JSON.parse(await f.text());
      if (!j || !Array.isArray(j.rutina) || !Array.isArray(j.entrenos)) throw new Error();
      preguntar('¿Recuperar esta copia?', `Tiene ${j.entrenos.length} entrenos. Se reemplaza todo lo que hay ahora en la app.`, 'Recuperar', true, () => {
        desdeJson(j); aplicarTema(); olvidar(); guardar(); mostrar(0); aviso('Listo', 'Se recuperaron tu rutina y tus entrenos.');
      });
    } catch (_) { aviso('No se pudo', 'Ese archivo no es una copia de Rutina Gim.'); }
  });
  entrada.click();
}

// ---------- Compartir e instalar ----------
function enlaceApp() { return location.href.split('#')[0].split('?')[0].replace(/index\.html$/, ''); }

async function compartirApp() {
  const url = enlaceApp();
  const txt = 'Te paso Rutina Gim, una app gratis para anotar la rutina del gimnasio y ver cómo vas progresando. Abrila desde acá:';
  try { if (navigator.share) { await navigator.share({ title: 'Rutina Gim', text: txt, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(`${txt} ${url}`); tostada('Enlace copiado'); } catch (_) { aviso('Compartir Rutina Gim', `${txt} ${url}`); }
}

const avisoInstalacion = { puede: false, evento: null };
window.addEventListener('beforeinstallprompt', ev => { ev.preventDefault(); avisoInstalacion.evento = ev; avisoInstalacion.puede = true; if (!hayCapas() && (tab === 0 || tab === 4)) mostrar(tab); });
window.addEventListener('appinstalled', () => { avisoInstalacion.puede = false; avisoInstalacion.evento = null; try { localStorage.setItem('rg.instalada', '1'); } catch (_) { } if (!hayCapas()) mostrar(tab); });

function instalada() {
  return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
}
const esIphone = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

function tarjetaInstalar() {
  if (instalada()) return null;
  let cerrado = 0; try { cerrado = parseInt(localStorage.getItem('rg.noInstalar') || '0', 10); } catch (_) { }
  if (Date.now() - cerrado < 3 * 86400000) return null;
  if (!esIphone() && !avisoInstalacion.puede) return null;
  const t = h('div.tarjeta.instalar', null,
    h('div.fila-cab', null, etiqueta('Instalala en tu teléfono'),
      h('button.icono-boton.chico', { type: 'button', 'aria-label': 'Ahora no', onclick: () => { try { localStorage.setItem('rg.noInstalar', String(Date.now())); } catch (_) { } t.remove(); } }, icono('cerrar', 18))),
    texto(esIphone() ? 'Queda como una app más en la pantalla de inicio, anda sin internet y el iPhone no borra tus datos.' : 'Queda como una app más en la pantalla de inicio y anda sin internet.', 'gris alto'),
    boton(esIphone() ? 'Cómo se instala' : 'Instalar', 0, instalar, 48));
  return t;
}

function instalar() {
  if (avisoInstalacion.evento) { avisoInstalacion.evento.prompt(); avisoInstalacion.evento.userChoice.finally(() => { avisoInstalacion.evento = null; avisoInstalacion.puede = false; }); return; }
  if (esIphone()) {
    const enSafari = /Safari/.test(navigator.userAgent) && !/CriOS|FxiOS|EdgiOS/.test(navigator.userAgent);
    const v = new Ventana('Instalar en el iPhone');
    if (!enSafari) v.agregar(texto('Abrí este enlace en Safari (en otros navegadores del iPhone no se puede instalar).', 'gris alto abajo10'));
    [['1', h('span', null, 'Tocá ', h('b', null, 'Compartir'), ' ', icono('compartir', 18), ' abajo (o arriba) de Safari.')],
      ['2', h('span', null, 'Bajá y tocá ', h('b', null, 'Agregar a inicio'), '.')],
      ['3', h('span', null, 'Tocá ', h('b', null, 'Agregar'), '. Abrila siempre desde ese ícono.')]].forEach(([n, t]) =>
      v.agregar(h('div.paso', null, h('div.paso-n', null, n), h('div.paso-t', null, t))));
    v.boton('Listo').mostrar();
    return;
  }
  aviso('Instalar', 'Abrí el menú del navegador (los tres puntos) y tocá "Instalar app" o "Agregar a la pantalla principal".');
}

// ---------- Sin conexión y versiones nuevas ----------
let estadoSW = 'preparando', progresoSW = 0;
function textoOffline() {
  if (!('serviceWorker' in navigator)) return 'Este navegador no puede guardar la app para usarla sin internet.';
  if (estadoSW === 'lista') return '✓ Lista para usar sin internet';
  if (estadoSW === 'error') return 'Falta terminar de guardar la app para usarla sin internet. Se reintenta solo con conexión.';
  if (navigator.serviceWorker.controller && estadoSW === 'actualizando') return `Bajando la versión nueva… ${progresoSW}%`;
  return `Guardando la app para usarla sin internet… ${progresoSW}%`;
}
function refrescarOffline() { const el = document.getElementById('estado-offline'); if (el) el.textContent = textoOffline(); }

let registro = null, recargando = false;
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', ev => {
    const m = ev.data || {};
    if (m.tipo === 'progreso') { progresoSW = m.pct; estadoSW = navigator.serviceWorker.controller && estadoSW !== 'preparando' ? 'actualizando' : 'preparando'; refrescarOffline(); }
    if (m.tipo === 'listo') { estadoSW = 'lista'; refrescarOffline(); }
    if (m.tipo === 'error') { estadoSW = 'error'; refrescarOffline(); }
    if (m.tipo === 'estado') { if (estadoSW !== 'actualizando') estadoSW = m.completa ? 'lista' : 'preparando'; refrescarOffline(); }
  });
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (recargando) location.reload(); });
  window.addEventListener('load', async () => {
    try {
      registro = await navigator.serviceWorker.register('sw.js');
      if (navigator.serviceWorker.controller) navigator.serviceWorker.controller.postMessage({ tipo: 'estado' });
      else if (registro.active) estadoSW = 'lista';
      if (registro.waiting && navigator.serviceWorker.controller) ofrecerVersion(registro.waiting);
      registro.addEventListener('updatefound', () => {
        const nuevo = registro.installing;
        nuevo && nuevo.addEventListener('statechange', () => {
          if (nuevo.state === 'installed' && navigator.serviceWorker.controller) { estadoSW = 'lista'; refrescarOffline(); ofrecerVersion(nuevo); }
          if (nuevo.state === 'activated' && !navigator.serviceWorker.controller) { estadoSW = 'lista'; refrescarOffline(); }
        });
      });
      refrescarOffline();
      // Como Android: se busca versión nueva una vez por día.
      if (Date.now() - Datos.ultimaBusqueda > 20 * 3600000) { Datos.ultimaBusqueda = Date.now(); guardar(); registro.update().catch(() => { }); }
    } catch (_) { estadoSW = 'error'; refrescarOffline(); }
  });
}

async function leerNovedades() {
  try { const r = await fetch('version.json?x=' + Date.now(), { cache: 'no-store' }); if (r.ok) return await r.json(); } catch (_) { }
  return null;
}

const ofrecidas = new WeakSet();
async function ofrecerVersion(sw) {
  if (ofrecidas.has(sw)) return;
  ofrecidas.add(sw);
  const v = await leerNovedades();
  new Ventana('Hay una versión nueva', `Rutina Gim ${v && v.versionName ? v.versionName : ''}` + (v && v.novedades ? `\n\n${v.novedades}` : '') + '\n\nTus rutinas y entrenos no se tocan.')
    .boton('Actualizar ahora', 0, () => { recargando = true; sw.postMessage({ tipo: 'activar' }); setTimeout(() => location.reload(), 4000); })
    .boton('Más tarde', 2).mostrar();
}

async function buscarVersion(avisar) {
  if (!registro) return avisar && aviso('Sin conexión', 'Para buscar una versión nueva hace falta internet.');
  if (!navigator.onLine) return aviso('Sin conexión', 'Para buscar una versión nueva hace falta internet.');
  tostada('Buscando…');
  try { await registro.update(); } catch (_) { return aviso('No se pudo', 'No se pudo buscar la versión nueva. Probá de nuevo con internet.'); }
  setTimeout(() => {
    const w = registro.waiting || registro.installing;
    if (w) { if (registro.waiting) ofrecerVersion(registro.waiting); else tostada('Bajando la versión nueva…'); }
    else if (avisar) aviso('Estás al día', 'Tenés la última versión de Rutina Gim.');
  }, 1500);
}

// ==================== Logo: presentación, insignia del rincón y credencial ====================
const CURVA = 'cubic-bezier(0.2, 0, 0, 1)';

function insigniaMarca() {
  const b = h('button.insignia', { type: 'button', 'aria-label': `${Marca.GIMNASIO}: ver credencial`, onclick: verEstadoSocio }, logo(52, 14));
  if (presentando) b.style.opacity = '0';
  insignia = b;
  return b;
}

function presentacion() {
  presentando = true;
  if (insignia) insignia.style.opacity = '0';
  const w = innerWidth, hh = innerHeight, tam = Math.round(Math.min(w, hh, 560) * 0.72);
  const capa = h('div.presentacion');
  const img = logo(tam, 0);
  img.classList.add('presentacion-logo');
  const palabra = Datos.muneco === 1 ? 'Bienvenida' : 'Bienvenido';
  const bien = h('div.bienvenida', null, h('div.bien-t', null, `¡${palabra} a ${Marca.GIMNASIO}!`), Datos.nombre ? h('div.bien-n', null, Datos.nombre) : null);
  capa.append(img, bien);
  document.body.appendChild(capa);
  const subida = hh * 0.07;
  img.style.left = (w - tam) / 2 + 'px'; img.style.top = (hh - tam) / 2 + 'px';
  bien.style.top = (hh / 2 + tam * 0.43 - subida) + 'px';
  const anima = (el, k, o) => el.animate ? el.animate(k, Object.assign({ fill: 'forwards' }, o)) : null;
  anima(img, [{ opacity: 0, transform: 'scale(.88)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 520, easing: 'cubic-bezier(.1,.6,.3,1)' });
  let salio = false;
  const t1 = setTimeout(() => {
    anima(img, [{ transform: 'translateY(0)' }, { transform: `translateY(${-subida}px)` }], { duration: 520, easing: CURVA });
    anima(bien, [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 520, easing: CURVA });
  }, 560);
  const salir = () => {
    if (salio) return; salio = true; clearTimeout(t1); clearTimeout(t2);
    anima(bien, [{ opacity: getComputedStyle(bien).opacity }, { opacity: 0, transform: 'translateY(-10px)' }], { duration: 220 });
    volarAlRincon(capa, img, tam, salioSubida());
  };
  const salioSubida = () => { const r = img.getBoundingClientRect(); return r; };
  capa.addEventListener('click', salir);
  const t2 = setTimeout(salir, 2500);
}

function volarAlRincon(capa, img, tam, r0) {
  const terminar = () => { capa.remove(); presentando = false; if (insignia) insignia.style.opacity = '1'; };
  const destino = insignia && insignia.isConnected ? insignia.getBoundingClientRect() : null;
  img.getAnimations && img.getAnimations().forEach(a => a.cancel());
  img.style.left = r0.left + 'px'; img.style.top = r0.top + 'px'; img.style.width = r0.width + 'px'; img.style.height = r0.height + 'px';
  if (!destino || !destino.width || !img.animate) { capa.style.transition = 'opacity .32s'; capa.style.opacity = '0'; setTimeout(terminar, 340); return; }
  const escala = destino.width / r0.width;
  const dx = (destino.left + destino.width / 2) - (r0.left + r0.width / 2);
  const dy = (destino.top + destino.height / 2) - (r0.top + r0.height / 2);
  const radio = 14 / escala;
  img.animate([{ transform: 'translate(0,0) scale(1)', borderRadius: '0px', boxShadow: '0 18px 40px rgba(0,0,0,.45)' },
    { transform: `translate(${dx}px,${dy}px) scale(${escala})`, borderRadius: radio + 'px', boxShadow: '0 2px 4px rgba(0,0,0,.3)' }],
  { duration: 780, easing: CURVA, fill: 'forwards' }).onfinish = terminar;
  capa.animate([{ backgroundColor: Marca.FONDO }, { backgroundColor: 'rgba(13,20,30,0)' }], { duration: 560, delay: 140, easing: 'ease-out', fill: 'forwards' });
  setTimeout(terminar, 1200);
}

let cerrarCredencial = null;
function verEstadoSocio() {
  if (cerrarCredencial || !insignia) return;
  const d = insignia.getBoundingClientRect();
  const color = Socio.color();
  const velo = h('div.velo-credencial');
  const ancho = Math.min(innerWidth - 32, 360);
  const tarjetaC = h('div.credencial', { style: { width: ancho + 'px', top: d.top + 'px', right: (innerWidth - d.right) + 'px' } },
    h('div.cred-in', null,
      h('div.fila-cab', null, logo(48, 12), h('div.col.cred-nombre', null, h('div.cred-gim', null, Marca.GIMNASIO), h('div.cred-s', null, 'Credencial de socio')),
        h('button.icono-boton', { type: 'button', 'aria-label': 'Cerrar', onclick: () => cerrarCredencial && cerrarCredencial() }, icono('cerrar', 22, '#97A3B6'))),
      h('div.etiqueta.gris-marca.arriba22', null, 'Socio'),
      h('div.cred-socio', null, Datos.nombre || `Socio de ${Marca.GIMNASIO}`),
      h('div.cred-estado', { style: { background: alfa(color, 0x24), borderColor: alfa(color, 0x66) } },
        h('div.punto', { style: { background: color } }),
        h('div.col', null, h('div.etiqueta', { style: { color: alfa(color, 0xCC) } }, 'Estado'), h('div.cred-estado-t', { style: { color } }, Socio.estado)))),
    h('div.franja', { style: { background: Marca.COLOR } }));
  document.body.append(velo, tarjetaC);
  tarjetaC.style.transformOrigin = `${ancho - d.width / 2}px ${d.height / 2}px`;
  const e = d.width / ancho;
  const abrir = tarjetaC.animate ? tarjetaC.animate([{ opacity: 0, transform: `scale(${e})` }, { opacity: 1, transform: 'scale(1)' }], { duration: 380, easing: CURVA, fill: 'forwards' }) : null;
  velo.animate && velo.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, fill: 'forwards' });
  const quitar = () => { velo.remove(); tarjetaC.remove(); };
  const cerrar = () => {
    if (!cerrarCredencial) return;
    cerrarCredencial = null; window.removeEventListener('popstate', alAtras);
    if (abrir) abrir.cancel();
    if (tarjetaC.animate) {
      tarjetaC.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: `scale(${e})` }], { duration: 260, easing: CURVA, fill: 'forwards' });
      velo.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' });
    }
    setTimeout(quitar, 280);
  };
  const alAtras = () => cerrar();
  window.addEventListener('popstate', alAtras);
  history.pushState({ rg: 'credencial' }, '');
  cerrarCredencial = () => { history.back(); };
  velo.addEventListener('click', () => cerrarCredencial && cerrarCredencial());
}

// ---------- Arranque (al final, cuando ya está todo definido) ----------
Datos.alFallarGuardado = (() => { let avisado = false; return () => { if (!avisado) { avisado = true; aviso('No se pudo guardar', 'El teléfono no dejó guardar los datos. Si estás en modo privado del navegador, abrí Rutina Gim en una ventana común.'); } }; })();
cargar();
aplicarTema();
conectar(() => mostrar(tab));
iniciarGimnasio(() => { if (tab === 0 || tab === 4) { const y = contenido.scrollTop; mostrar(tab); contenido.scrollTop = y; } });
try { tab = Math.min(4, Math.max(0, parseInt(sessionStorage.getItem('rg.tab') || '0', 10))); } catch (_) { }
mostrar(tab);
setInterval(() => { if (alTic) alTic(); }, 1000);
if (!sessionStorage.getItem('rg.presentado')) presentacion();
try { sessionStorage.setItem('rg.presentado', '1'); } catch (_) { }
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });

