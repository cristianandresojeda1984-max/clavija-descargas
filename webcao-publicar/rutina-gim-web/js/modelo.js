// Rutina Gim (web). Desarrollado por Cristian Ojeda.
// Datos de la app: todo queda guardado en este teléfono (localStorage), con el mismo formato que datos.json
// de la app Android, así una copia se puede recuperar en cualquiera de las dos.

import { EJERCICIOS, GRUPOS } from './datos-base.js';

export const Tipo = { PESO: 'peso', CORPORAL: 'corporal', TIEMPO: 'tiempo', CARDIO: 'cardio' };
export { GRUPOS };

const CLAVE = 'rutinaGim.datos';
export const NOMBRES_DIA = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
export const INICIAL_DIA = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

const porId = new Map(EJERCICIOS.map(e => [e.id, e]));

function diaVacio(d) { return { dia: d, nombre: '', descanso: true, items: [] }; }

export const Datos = {
  nombre: '', altura: 0, descansoDef: 90, vibrar: true, sonido: true, pantallaEncendida: true,
  ultimaBusqueda: 0, tema: 0, acento: 0, muneco: 0, pelo: 0,
  propios: [], rutina: [1, 2, 3, 4, 5, 6, 7].map(diaVacio), entrenos: [], pesajes: [], enCurso: null,
  /** Si el guardado falla (memoria llena), se avisa una vez. */
  alFallarGuardado: null,
};

// ---------- Guardar y cargar ----------
export function cargar() {
  let txt = null;
  try { txt = localStorage.getItem(CLAVE); } catch (_) { }
  if (!txt) return;
  try { desdeJson(JSON.parse(txt)); } catch (_) {
    // Si quedó roto, no lo pisamos: lo guardamos aparte.
    try { localStorage.setItem(CLAVE + '.roto.' + Date.now(), txt); localStorage.removeItem(CLAVE); } catch (_) { }
  }
}

export function guardar() {
  try { localStorage.setItem(CLAVE, JSON.stringify(aJson())); }
  catch (e) { if (Datos.alFallarGuardado) Datos.alFallarGuardado(e); }
}

export function aJson() {
  const d = Datos;
  const j = {
    version: 1, nombre: d.nombre, altura: d.altura, descansoDef: d.descansoDef, vibrar: d.vibrar, sonido: d.sonido,
    pantallaEncendida: d.pantallaEncendida, ultimaBusqueda: d.ultimaBusqueda, tema: d.tema, acento: d.acento, acentoV: 2,
    muneco: d.muneco, pelo: d.pelo,
    propios: d.propios.map(e => ({ id: e.id, nombre: e.nombre, musculo: e.musculo, tipo: e.tipo })),
    rutina: d.rutina.map(diaJson),
    entrenos: d.entrenos.map(entrenoJson),
    pesajes: d.pesajes.map(p => ({ fecha: p.fecha, kg: p.kg })),
  };
  if (d.enCurso) j.enCurso = entrenoJson(d.enCurso);
  return j;
}

const num = (v, def = 0) => (typeof v === 'number' && isFinite(v)) ? v : (v != null && v !== '' && isFinite(Number(v)) ? Number(v) : def);
const ent = (v, def = 0) => Math.trunc(num(v, def));
const bool = (v, def) => typeof v === 'boolean' ? v : def;
const txt = (v, def = '') => typeof v === 'string' ? v : def;

export function desdeJson(j) {
  const d = Datos;
  d.nombre = txt(j.nombre); d.altura = ent(j.altura); d.descansoDef = ent(j.descansoDef, 90);
  d.vibrar = bool(j.vibrar, true); d.sonido = bool(j.sonido, true); d.pantallaEncendida = bool(j.pantallaEncendida, true);
  d.ultimaBusqueda = num(j.ultimaBusqueda); d.tema = ent(j.tema);
  // Igual que en Android: las copias viejas (acentoV < 2) tienen los colores corridos uno.
  d.acento = ent(j.acento) + ((ent(j.acentoV, 1) < 2 && 'acento' in j) ? 1 : 0);
  d.muneco = ent(j.muneco); d.pelo = ent(j.pelo);
  d.propios = (Array.isArray(j.propios) ? j.propios : []).map(e => ({
    id: String(e.id), nombre: txt(e.nombre, 'Ejercicio'), musculo: txt(e.musculo, 'Otros'), tipo: txt(e.tipo, Tipo.PESO), propio: true,
  }));
  d.rutina = [1, 2, 3, 4, 5, 6, 7].map(diaVacio);
  (Array.isArray(j.rutina) ? j.rutina : []).forEach(o => { const x = diaDe(o); if (x.dia >= 1 && x.dia <= 7) d.rutina[x.dia - 1] = x; });
  d.entrenos = (Array.isArray(j.entrenos) ? j.entrenos : []).map(entrenoDe);
  d.pesajes = (Array.isArray(j.pesajes) ? j.pesajes : []).map(p => ({ fecha: num(p.fecha), kg: num(p.kg) }));
  d.enCurso = j.enCurso ? entrenoDe(j.enCurso) : null;
  ordenar();
}

export function ordenar() {
  Datos.entrenos.sort((a, b) => b.inicio - a.inicio);
  Datos.pesajes.sort((a, b) => b.fecha - a.fecha);
}

function diaJson(d) {
  return { dia: d.dia, nombre: d.nombre, descanso: d.descanso, items: d.items.map(i => ({ ej: i.ej, series: i.series, repsMin: i.repsMin, repsMax: i.repsMax, kg: i.kg, descanso: i.descanso, nota: i.nota })) };
}
function diaDe(o) {
  return {
    dia: ent(o.dia), nombre: txt(o.nombre), descanso: bool(o.descanso, true),
    items: (Array.isArray(o.items) ? o.items : []).map(i => nuevoItem(String(i.ej), ent(i.series, 3), ent(i.repsMin, 8), ent(i.repsMax, 12), num(i.kg), ent(i.descanso, 90), txt(i.nota))),
  };
}
export function nuevoItem(ej, series = 3, repsMin = 8, repsMax = 12, kg = 0, descanso = 90, nota = '') {
  return { ej, series, repsMin, repsMax, kg, descanso, nota };
}
export function nuevaSerie(kg = 0, reps = 0, tipo = 'N', hecha = false) { return { kg, reps, tipo, hecha }; }
export const vacia = s => s.kg === 0 && s.reps === 0;

export function entrenoJson(e) {
  return {
    id: e.id, inicio: e.inicio, fin: e.fin, nombre: e.nombre, dia: e.dia, nota: e.nota,
    ejercicios: e.ejercicios.map(x => ({ ej: x.ej, nota: x.nota, descanso: x.descanso, series: x.series.map(s => ({ kg: s.kg, reps: s.reps, tipo: s.tipo, hecha: s.hecha })) })),
  };
}
export function entrenoDe(o) {
  return {
    id: num(o.id), inicio: num(o.inicio), fin: num(o.fin), nombre: txt(o.nombre), dia: ent(o.dia), nota: txt(o.nota),
    ejercicios: (Array.isArray(o.ejercicios) ? o.ejercicios : []).map(x => ({
      ej: String(x.ej), nota: txt(x.nota), descanso: ent(x.descanso, 90),
      series: (Array.isArray(x.series) ? x.series : []).map(s => nuevaSerie(num(s.kg), ent(s.reps), txt(s.tipo, 'N'), bool(s.hecha, false))),
    })),
  };
}
export const copia = e => entrenoDe(entrenoJson(e));

// ---------- Ejercicios ----------
export function todos() { return EJERCICIOS.concat(Datos.propios); }
export function buscar(id) { return porId.get(id) || Datos.propios.find(e => e.id === id) || null; }
export function ejercicio(id) { return buscar(id) || { id, nombre: 'Ejercicio borrado', musculo: 'Otros', tipo: Tipo.PESO }; }
export function sinAcentos(s) { return s.toLowerCase().normalize('NFD').replace(/\p{M}+/gu, ''); }

// ---------- Cuentas ----------
export const dia = d => Datos.rutina[Math.min(6, Math.max(0, d - 1))];
export const hoyDia = () => diaDeSemana(Date.now());
export const hayRutina = () => Datos.rutina.some(d => !d.descanso && d.items.length > 0);
export const entrenaDia = d => !dia(d).descanso && dia(d).items.length > 0;

/** Arma un entreno nuevo a partir de un día de la rutina (0 = entreno libre). */
export function nuevoEntreno(d) {
  const ahora = Date.now();
  const e = { id: ahora, inicio: ahora, fin: 0, nombre: '', dia: d, nota: '', ejercicios: [] };
  if (d >= 1 && d <= 7) {
    const r = dia(d);
    e.nombre = r.nombre.trim() || NOMBRES_DIA[d - 1];
    r.items.forEach(i => {
      const x = { ej: i.ej, nota: i.nota, descanso: i.descanso, series: [] };
      for (let k = 0; k < Math.max(1, i.series); k++) x.series.push(nuevaSerie());
      e.ejercicios.push(x);
    });
  } else e.nombre = 'Entreno libre';
  return e;
}

/** Las series de la última vez que se hizo este ejercicio (antes de este entreno). */
export function anterior(ej, actual) {
  for (const e of Datos.entrenos) {
    if (e.id === actual.id || (e.inicio >= actual.inicio && actual.fin !== 0)) continue;
    const x = e.ejercicios.find(y => y.ej === ej && y.series.some(s => s.hecha));
    if (!x) continue;
    return x.series.filter(s => s.hecha);
  }
  return [];
}

export const seriesHechas = e => e.ejercicios.reduce((n, x) => n + x.series.filter(s => s.hecha).length, 0);

export function volumen(e) {
  let v = 0;
  for (const x of e.ejercicios) {
    const t = ejercicio(x.ej).tipo;
    if (t === Tipo.PESO || t === Tipo.CORPORAL) for (const s of x.series) if (s.hecha) v += s.kg * s.reps;
  }
  return v;
}

export const duracionMin = e => e.fin > e.inicio ? Math.floor((e.fin - e.inicio) / 60000) : 0;

export function unoRM(kg, reps) {
  if (reps <= 0 || kg <= 0) return 0;
  if (reps === 1) return kg;
  return kg * (1 + Math.min(reps, 15) / 30);
}

/** Mejores marcas de un ejercicio en los entrenos anteriores a antesDe (0 = todos). */
export function marcas(ej, antesDe = 0, sinId = -1) {
  let kg = 0, rm = 0, reps = 0, vol = 0, fechaKg = 0, fechaRm = 0;
  for (const e of Datos.entrenos) {
    if (e.id === sinId || (antesDe !== 0 && e.inicio >= antesDe)) continue;
    for (const x of e.ejercicios) if (x.ej === ej) for (const s of x.series) if (s.hecha) {
      if (s.kg > kg && s.reps > 0) { kg = s.kg; fechaKg = e.inicio; }
      const r = unoRM(s.kg, s.reps); if (r > rm) { rm = r; fechaRm = e.inicio; }
      if (s.reps > reps) reps = s.reps;
      if (s.kg * s.reps > vol) vol = s.kg * s.reps;
    }
  }
  return { kg, rm, reps, vol, fechaKg, fechaRm };
}

/** Récords que se lograron en este entreno, en palabras. */
export function records(e, fmt) {
  const r = [];
  for (const x of e.ejercicios) {
    const hechas = x.series.filter(s => s.hecha);
    if (!hechas.length) continue;
    const ej = ejercicio(x.ej);
    const antes = marcas(x.ej, e.inicio, e.id);
    const huboAntes = Datos.entrenos.some(o => o.id !== e.id && o.inicio < e.inicio && o.ejercicios.some(y => y.ej === x.ej && y.series.some(s => s.hecha)));
    if (!huboAntes) continue;
    const maxDe = f => hechas.reduce((m, s) => Math.max(m, f(s)), 0);
    if (ej.tipo === Tipo.PESO) {
      const mk = hechas.filter(s => s.reps > 0).reduce((m, s) => Math.max(m, s.kg), 0);
      const mr = maxDe(s => unoRM(s.kg, s.reps));
      if (mk > antes.kg) r.push(`${ej.nombre}: peso máximo ${fmt.kg(mk)} kg`);
      else if (mr > antes.rm + 0.01) r.push(`${ej.nombre}: mejor serie (1RM est. ${fmt.kg(Math.round(mr * 10) / 10)} kg)`);
    } else if (ej.tipo === Tipo.CORPORAL) {
      const mr = maxDe(s => s.reps), mk = maxDe(s => s.kg);
      if (mk > antes.kg && mk > 0) r.push(`${ej.nombre}: más peso extra (+${fmt.kg(mk)} kg)`);
      else if (mr > antes.reps) r.push(`${ej.nombre}: más repeticiones (${mr})`);
    } else if (ej.tipo === Tipo.TIEMPO) {
      const m = maxDe(s => s.reps); if (m > antes.reps) r.push(`${ej.nombre}: más tiempo (${fmt.seg(m)})`);
    } else if (ej.tipo === Tipo.CARDIO) {
      const m = maxDe(s => s.kg); if (m > antes.kg) r.push(`${ej.nombre}: más distancia (${fmt.kg(m)} km)`);
    }
  }
  return r;
}

// ---------- Fechas ----------
/** 1 = lunes … 7 = domingo. */
export function diaDeSemana(ms) { return (new Date(ms).getDay() + 6) % 7 + 1; }
export function inicioDia(ms) { const d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime(); }
export function inicioSemana(ms) { const d = new Date(inicioDia(ms)); d.setDate(d.getDate() - (diaDeSemana(ms) - 1)); return d.getTime(); }
const SEMANA = 7 * 86400000;

/** Semanas seguidas (hasta esta o la anterior) con al menos un entreno. */
export function racha() {
  if (!Datos.entrenos.length) return 0;
  const semanas = new Set(Datos.entrenos.map(e => inicioSemana(e.inicio)));
  let s = inicioSemana(Date.now());
  if (!semanas.has(s)) s = inicioSemana(s - SEMANA / 2);
  let n = 0;
  while (semanas.has(s)) { n++; s = inicioSemana(s - SEMANA / 2); }
  return n;
}

// ---------- Rutinas de ejemplo (las mismas de la app Android) ----------
const i = (ej, series, min, max, desc = 90) => nuevoItem(ej, series, min, max, 0, desc);
const EMPUJE = () => [i('press_banca', 4, 6, 8, 150), i('press_inclinado_manc', 3, 8, 10, 120), i('press_militar', 3, 8, 10, 120), i('vuelos_laterales', 3, 12, 15, 60), i('triceps_polea', 3, 10, 12, 60), i('press_frances', 3, 10, 12, 60)];
const TIRON = () => [i('dominadas', 3, 6, 10, 120), i('remo_barra', 4, 8, 10, 120), i('jalon_pecho', 3, 10, 12, 90), i('face_pull', 3, 12, 15, 60), i('curl_barra', 3, 8, 12, 60), i('curl_martillo', 3, 10, 12, 60)];
const PIERNA = () => [i('sentadilla', 4, 6, 8, 150), i('peso_muerto_rumano', 3, 8, 10, 120), i('prensa', 3, 10, 12, 90), i('camilla_isquios', 3, 10, 12, 60), i('gemelos_pie', 4, 12, 15, 60), i('plancha', 3, 30, 60, 60)];
const FULL_A = () => [i('sentadilla', 3, 6, 8, 150), i('press_banca', 3, 6, 8, 150), i('remo_barra', 3, 8, 10, 120), i('press_hombro_manc', 2, 10, 12, 90), i('curl_mancuernas', 2, 10, 12, 60), i('plancha', 3, 30, 60, 60)];
const FULL_B = () => [i('peso_muerto', 3, 5, 6, 180), i('press_inclinado_manc', 3, 8, 10, 120), i('jalon_pecho', 3, 10, 12, 90), i('estocadas', 2, 10, 12, 90), i('triceps_polea', 2, 10, 12, 60), i('crunch', 3, 12, 15, 60)];
const TORSO = () => [i('press_banca', 4, 6, 8, 150), i('remo_barra', 4, 6, 8, 150), i('press_hombro_manc', 3, 8, 10, 120), i('jalon_pecho', 3, 10, 12, 90), i('curl_barra', 2, 10, 12, 60), i('triceps_polea', 2, 10, 12, 60)];
const PIERNA_B = () => [i('prensa', 4, 8, 10, 120), i('peso_muerto_rumano', 3, 8, 10, 120), i('bulgara', 3, 10, 12, 90), i('sillon_cuadriceps', 3, 12, 15, 60), i('gemelos_sentado', 4, 12, 15, 60), i('elevacion_piernas', 3, 10, 15, 60)];

export const PLANTILLAS = [
  { nombre: 'Por grupo muscular (5 días)', detalle: 'Un grupo por día: pecho, espalda, piernas, hombros y brazos. La clásica del gimnasio.', dias: {
    1: ['Pecho', () => [i('press_banca', 4, 8, 10, 120), i('press_inclinado_manc', 3, 8, 10, 120), i('aperturas', 3, 10, 12, 60), i('cruce_poleas', 3, 12, 15, 60), i('fondos', 3, 8, 12, 90)]],
    2: ['Espalda', () => [i('dominadas', 3, 6, 10, 120), i('remo_barra', 4, 8, 10, 120), i('jalon_pecho', 3, 10, 12, 90), i('remo_polea', 3, 10, 12, 90), i('hiperextensiones', 3, 12, 15, 60)]],
    3: ['Piernas', () => [i('sentadilla', 4, 6, 8, 150), i('prensa', 3, 10, 12, 90), i('sillon_cuadriceps', 3, 12, 15, 60), i('camilla_isquios', 3, 10, 12, 60), i('gemelos_pie', 4, 12, 15, 60)]],
    4: ['Hombros', () => [i('press_militar', 4, 8, 10, 120), i('vuelos_laterales', 4, 12, 15, 60), i('pajaros', 3, 12, 15, 60), i('face_pull', 3, 12, 15, 60), i('encogimientos', 3, 10, 12, 60)]],
    5: ['Brazos', () => [i('curl_barra', 3, 8, 10, 60), i('press_frances', 3, 8, 10, 60), i('curl_martillo', 3, 10, 12, 60), i('triceps_soga', 3, 10, 12, 60), i('curl_scott', 3, 10, 12, 60), i('plancha', 3, 30, 60, 60)]],
  } },
  { nombre: 'Empuje, tirón y pierna (3 días)', detalle: 'Lunes empuje (pecho, hombros, tríceps), miércoles tirón (espalda, bíceps), viernes pierna.', dias: {
    1: ['Empuje', EMPUJE], 3: ['Tirón', TIRON], 5: ['Pierna', PIERNA],
  } },
  { nombre: 'Torso y pierna (4 días)', detalle: 'Dos días de torso y dos de pierna: lunes, martes, jueves y viernes.', dias: {
    1: ['Torso', TORSO], 2: ['Pierna', PIERNA], 4: ['Torso', TORSO], 5: ['Pierna', PIERNA_B],
  } },
  { nombre: 'Cuerpo completo (3 días)', detalle: 'Todo el cuerpo cada día, alternando A y B. Ideal para arrancar.', dias: {
    1: ['Cuerpo completo A', FULL_A], 3: ['Cuerpo completo B', FULL_B], 5: ['Cuerpo completo A', FULL_A],
  } },
];

export function aplicarPlantilla(p) {
  for (let d = 1; d <= 7; d++) {
    const r = dia(d);
    const x = p.dias[d];
    if (!x) { r.nombre = ''; r.descanso = true; r.items = []; }
    else { r.nombre = x[0]; r.descanso = false; r.items = x[1](); }
  }
  guardar();
}
