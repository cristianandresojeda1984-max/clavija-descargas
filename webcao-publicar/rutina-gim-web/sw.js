// Rutina Gim (web). Desarrollado por Cristian Ojeda.
// Guarda la app entera en el teléfono la primera vez, para que después ande sin internet.
const VERSION = '1.1';
const CACHE = 'rutina-gim-' + VERSION;
const LISTA = [["anim/abductores_h.webp","e22b0c5645"],["anim/abductores_h_p.png","71716c7b5b"],["anim/abductores_m.webp","dd55c9009f"],["anim/abductores_m_p.png","3723d59b83"],["anim/aductores_h.webp","ac62628a0b"],["anim/aductores_h_p.png","3dbd9e3a8b"],["anim/aductores_m.webp","4b44e1099d"],["anim/aductores_m_p.png","67e1863d6b"],["anim/aperturas_h.webp","d306b59bac"],["anim/aperturas_h_p.png","866dba7bd3"],["anim/aperturas_m.webp","959a570327"],["anim/aperturas_m_p.png","12c27e0c62"],["anim/bici_h.webp","3f5395424b"],["anim/bici_h_p.png","33bbe68043"],["anim/bici_m.webp","c6bc791b15"],["anim/bici_m_p.png","4d92958821"],["anim/bulgara_h.webp","9b70cd8346"],["anim/bulgara_h_p.png","03f694e31a"],["anim/bulgara_m.webp","5a1773efc8"],["anim/bulgara_m_p.png","3daa71df55"],["anim/camilla_isquios_h.webp","592a7b57c4"],["anim/camilla_isquios_h_p.png","7970d28f30"],["anim/camilla_isquios_m.webp","10ad4bd214"],["anim/camilla_isquios_m_p.png","ba09976d10"],["anim/cinta_h.webp","666c665c60"],["anim/cinta_h_p.png","7f609b32ed"],["anim/cinta_m.webp","dd11d11f95"],["anim/cinta_m_p.png","e9c12c402e"],["anim/cruce_poleas_h.webp","fa1f2892c4"],["anim/cruce_poleas_h_p.png","4ad4996679"],["anim/cruce_poleas_m.webp","6df103cfef"],["anim/cruce_poleas_m_p.png","28fc295bab"],["anim/crunch_h.webp","6bace45b85"],["anim/crunch_h_p.png","72c1f51e77"],["anim/crunch_m.webp","7ca8bffd64"],["anim/crunch_m_p.png","69938b609a"],["anim/crunch_polea_h.webp","5251874df1"],["anim/crunch_polea_h_p.png","8b4b8f310f"],["anim/crunch_polea_m.webp","661d36f5e7"],["anim/crunch_polea_m_p.png","06cb8d4de8"],["anim/curl_barra_h.webp","6607f15a87"],["anim/curl_barra_h_p.png","ca5870aa29"],["anim/curl_barra_m.webp","9683792138"],["anim/curl_barra_m_p.png","f257dd7a45"],["anim/curl_concentrado_h.webp","6de1d2a4aa"],["anim/curl_concentrado_h_p.png","66fa970633"],["anim/curl_concentrado_m.webp","60493e71c0"],["anim/curl_concentrado_m_p.png","bb45bff654"],["anim/curl_femoral_sentado_h.webp","a3df9770cc"],["anim/curl_femoral_sentado_h_p.png","59f08a51e6"],["anim/curl_femoral_sentado_m.webp","b93000c23b"],["anim/curl_femoral_sentado_m_p.png","2e0c5377c5"],["anim/curl_mancuernas_h.webp","076b724d7c"],["anim/curl_mancuernas_h_p.png","722d7c23af"],["anim/curl_mancuernas_m.webp","15f3e802f4"],["anim/curl_mancuernas_m_p.png","757a4c5c8a"],["anim/curl_martillo_h.webp","3f0c5832c2"],["anim/curl_martillo_h_p.png","91e1603fb6"],["anim/curl_martillo_m.webp","02f17a156b"],["anim/curl_martillo_m_p.png","f3c0810ba0"],["anim/curl_muneca_h.webp","76070ce33c"],["anim/curl_muneca_h_p.png","23a3ba3acb"],["anim/curl_muneca_m.webp","7fcb6232f0"],["anim/curl_muneca_m_p.png","6782291e5e"],["anim/curl_polea_h.webp","43a8189035"],["anim/curl_polea_h_p.png","34c0bb269d"],["anim/curl_polea_m.webp","e4b0f12614"],["anim/curl_polea_m_p.png","4d4a908a11"],["anim/curl_scott_h.webp","fc5e9cc983"],["anim/curl_scott_h_p.png","52df77f536"],["anim/curl_scott_m.webp","f520ea6221"],["anim/curl_scott_m_p.png","62309451f2"],["anim/dominadas_h.webp","ece7d5c1dc"],["anim/dominadas_h_p.png","4d0547b37e"],["anim/dominadas_m.webp","068a856997"],["anim/dominadas_m_p.png","7bedabdfee"],["anim/elevacion_piernas_h.webp","50786faf9f"],["anim/elevacion_piernas_h_p.png","90c73d4b3e"],["anim/elevacion_piernas_m.webp","e4fb1ba05f"],["anim/elevacion_piernas_m_p.png","c4d5221d1a"],["anim/eliptico_h.webp","4c922f9622"],["anim/eliptico_h_p.png","f37e8bdb7b"],["anim/eliptico_m.webp","c3f766d1b5"],["anim/eliptico_m_p.png","c3d3b7d46f"],["anim/encogimientos_h.webp","746cbd8c1d"],["anim/encogimientos_h_p.png","76941adbbf"],["anim/encogimientos_m.webp","2f82d96f03"],["anim/encogimientos_m_p.png","20c1a2637e"],["anim/escaladora_h.webp","be1d4a520f"],["anim/escaladora_h_p.png","bb50681bab"],["anim/escaladora_m.webp","b4343cdb6c"],["anim/escaladora_m_p.png","b49bc9527b"],["anim/estocadas_h.webp","62e55272b0"],["anim/estocadas_h_p.png","0c52a4f82f"],["anim/estocadas_m.webp","09b49f142a"],["anim/estocadas_m_p.png","2626866a51"],["anim/face_pull_h.webp","4a818bb055"],["anim/face_pull_h_p.png","cf949a573a"],["anim/face_pull_m.webp","beaf53b4ee"],["anim/face_pull_m_p.png","8ac01460a9"],["anim/flexiones_h.webp","9666e2a3c9"],["anim/flexiones_h_p.png","6b0f89b742"],["anim/flexiones_m.webp","5df18841c8"],["anim/flexiones_m_p.png","9a8a632de5"],["anim/fondos_banco_h.webp","da9b6d3591"],["anim/fondos_banco_h_p.png","3650a440a0"],["anim/fondos_banco_m.webp","65ca67db6b"],["anim/fondos_banco_m_p.png","faf1c9ce63"],["anim/fondos_h.webp","83abf89007"],["anim/fondos_h_p.png","db3f7e6ced"],["anim/fondos_m.webp","39e8c1dacb"],["anim/fondos_m_p.png","3d969b8319"],["anim/gemelos_pie_h.webp","9052d988cd"],["anim/gemelos_pie_h_p.png","f57eff8a15"],["anim/gemelos_pie_m.webp","c948c9f12c"],["anim/gemelos_pie_m_p.png","8aa833daf8"],["anim/gemelos_sentado_h.webp","7a6b02a6a3"],["anim/gemelos_sentado_h_p.png","850ad9a2e4"],["anim/gemelos_sentado_m.webp","0d0a2a59ec"],["anim/gemelos_sentado_m_p.png","18aad16b51"],["anim/hack_h.webp","d6a1fec3af"],["anim/hack_h_p.png","e21c1f9116"],["anim/hack_m.webp","907a28b48a"],["anim/hack_m_p.png","45e81cea02"],["anim/hip_thrust_h.webp","2e38177800"],["anim/hip_thrust_h_p.png","e19e581d88"],["anim/hip_thrust_m.webp","40c3a9b2dd"],["anim/hip_thrust_m_p.png","e8d8392c2f"],["anim/hiperextensiones_h.webp","c25aeafd0a"],["anim/hiperextensiones_h_p.png","a7ec14cbbd"],["anim/hiperextensiones_m.webp","323dc6ce6a"],["anim/hiperextensiones_m_p.png","1de4c2aead"],["anim/jalon_cerrado_h.webp","dfcc2cb273"],["anim/jalon_cerrado_h_p.png","9245f0ede4"],["anim/jalon_cerrado_m.webp","f7990b09ae"],["anim/jalon_cerrado_m_p.png","07ed51678b"],["anim/jalon_pecho_h.webp","ef74761ec6"],["anim/jalon_pecho_h_p.png","9cc42964c8"],["anim/jalon_pecho_m.webp","4767294337"],["anim/jalon_pecho_m_p.png","a3457361a8"],["anim/pajaros_h.webp","459c7bd24c"],["anim/pajaros_h_p.png","4c8e996696"],["anim/pajaros_m.webp","31ecdf702d"],["anim/pajaros_m_p.png","6d2c957d43"],["anim/paseo_granjero_h.webp","577e03446b"],["anim/paseo_granjero_h_p.png","189ee04257"],["anim/paseo_granjero_m.webp","d87b1dd6b3"],["anim/paseo_granjero_m_p.png","da069ffe52"],["anim/patada_polea_h.webp","23a62e1b22"],["anim/patada_polea_h_p.png","f54b207d2a"],["anim/patada_polea_m.webp","04db4cf98d"],["anim/patada_polea_m_p.png","9e094d4a3a"],["anim/patada_triceps_h.webp","9262f2f29c"],["anim/patada_triceps_h_p.png","b20025ce7e"],["anim/patada_triceps_m.webp","7fef090ecc"],["anim/patada_triceps_m_p.png","db74951071"],["anim/pec_deck_h.webp","f8926be1e7"],["anim/pec_deck_h_p.png","c35883fd1d"],["anim/pec_deck_m.webp","bf22e6e0d9"],["anim/pec_deck_m_p.png","7351018f36"],["anim/peso_muerto_h.webp","b4abc4c389"],["anim/peso_muerto_h_p.png","5905ae1aa5"],["anim/peso_muerto_m.webp","8d047f3fac"],["anim/peso_muerto_m_p.png","68917a3ccf"],["anim/peso_muerto_rumano_h.webp","415efadda5"],["anim/peso_muerto_rumano_h_p.png","3747bd6048"],["anim/peso_muerto_rumano_m.webp","485b1f37c4"],["anim/peso_muerto_rumano_m_p.png","9fdf69d1e1"],["anim/plancha_h.webp","ab93964934"],["anim/plancha_h_p.png","d3260a6225"],["anim/plancha_lateral_h.webp","04fbb9e932"],["anim/plancha_lateral_h_p.png","80b27be7c1"],["anim/plancha_lateral_m.webp","c4de260d95"],["anim/plancha_lateral_m_p.png","94b51b1968"],["anim/plancha_m.webp","e3f8e25f58"],["anim/plancha_m_p.png","47cf6af317"],["anim/prensa_h.webp","4e1967318a"],["anim/prensa_h_p.png","f7bad727b7"],["anim/prensa_m.webp","34fe7f0943"],["anim/prensa_m_p.png","4662b1e344"],["anim/press_arnold_h.webp","a46ce2c5c8"],["anim/press_arnold_h_p.png","0d884656d7"],["anim/press_arnold_m.webp","b624be09e0"],["anim/press_arnold_m_p.png","152270a0e1"],["anim/press_banca_h.webp","636d4582ad"],["anim/press_banca_h_p.png","a6fa125b86"],["anim/press_banca_m.webp","7eec662752"],["anim/press_banca_m_p.png","dc247c938c"],["anim/press_cerrado_h.webp","fcfa674671"],["anim/press_cerrado_h_p.png","19a597586e"],["anim/press_cerrado_m.webp","23181d720f"],["anim/press_cerrado_m_p.png","f015ce6e3f"],["anim/press_declinado_h.webp","1fd0291e54"],["anim/press_declinado_h_p.png","003643136c"],["anim/press_declinado_m.webp","f963cafd91"],["anim/press_declinado_m_p.png","530d12957e"],["anim/press_frances_h.webp","21df8b3616"],["anim/press_frances_h_p.png","cb58140cb0"],["anim/press_frances_m.webp","7961fd6163"],["anim/press_frances_m_p.png","1c844e5398"],["anim/press_hombro_manc_h.webp","2f12baab22"],["anim/press_hombro_manc_h_p.png","e40b95fcf4"],["anim/press_hombro_manc_m.webp","19c3cb1d1d"],["anim/press_hombro_manc_m_p.png","5eeb0897bc"],["anim/press_hombro_maquina_h.webp","84b4ce0df0"],["anim/press_hombro_maquina_h_p.png","8bbb11d697"],["anim/press_hombro_maquina_m.webp","02e067f097"],["anim/press_hombro_maquina_m_p.png","8d1e172d36"],["anim/press_inclinado_h.webp","b014d81740"],["anim/press_inclinado_h_p.png","3192a0f11f"],["anim/press_inclinado_m.webp","56f9f012f1"],["anim/press_inclinado_m_p.png","3f5b4307fc"],["anim/press_inclinado_manc_h.webp","74e55f2d66"],["anim/press_inclinado_manc_h_p.png","397d0135a5"],["anim/press_inclinado_manc_m.webp","145e5aaab2"],["anim/press_inclinado_manc_m_p.png","0d4c2f0830"],["anim/press_mancuernas_h.webp","535b4476f2"],["anim/press_mancuernas_h_p.png","34fbc98264"],["anim/press_mancuernas_m.webp","347c1c5e70"],["anim/press_mancuernas_m_p.png","27c2e5797d"],["anim/press_maquina_pecho_h.webp","57fde6435f"],["anim/press_maquina_pecho_h_p.png","8fe8c278d8"],["anim/press_maquina_pecho_m.webp","f7a676f23d"],["anim/press_maquina_pecho_m_p.png","4b397a20ce"],["anim/press_militar_h.webp","1c8fb0726f"],["anim/press_militar_h_p.png","82560e083d"],["anim/press_militar_m.webp","c70a3c2fcd"],["anim/press_militar_m_p.png","d8c8752149"],["anim/puente_gluteo_h.webp","ef0b34c78b"],["anim/puente_gluteo_h_p.png","00eae19c63"],["anim/puente_gluteo_m.webp","a07f5f10ec"],["anim/puente_gluteo_m_p.png","88ea48a56c"],["anim/pullover_polea_h.webp","19a9d9625f"],["anim/pullover_polea_h_p.png","28eeb68254"],["anim/pullover_polea_m.webp","ca1e5dadd9"],["anim/pullover_polea_m_p.png","e0f91b65b6"],["anim/remo_barra_h.webp","58aa90a839"],["anim/remo_barra_h_p.png","c80bf774df"],["anim/remo_barra_m.webp","b7e691e606"],["anim/remo_barra_m_p.png","139ca4a454"],["anim/remo_cardio_h.webp","d087200d04"],["anim/remo_cardio_h_p.png","82935297de"],["anim/remo_cardio_m.webp","a83744828c"],["anim/remo_cardio_m_p.png","1c64ae1adf"],["anim/remo_mancuerna_h.webp","3b532862b4"],["anim/remo_mancuerna_h_p.png","9a7364e900"],["anim/remo_mancuerna_m.webp","cf58b27b3f"],["anim/remo_mancuerna_m_p.png","68c937016b"],["anim/remo_maquina_h.webp","edac2c2135"],["anim/remo_maquina_h_p.png","b5c55dabbc"],["anim/remo_maquina_m.webp","0c3757b64c"],["anim/remo_maquina_m_p.png","e0bca935e1"],["anim/remo_menton_h.webp","3467228495"],["anim/remo_menton_h_p.png","29eae1a50e"],["anim/remo_menton_m.webp","138d27fbd6"],["anim/remo_menton_m_p.png","d18febc0e1"],["anim/remo_polea_h.webp","54e7f7768a"],["anim/remo_polea_h_p.png","1b7fa6129e"],["anim/remo_polea_m.webp","06851bf731"],["anim/remo_polea_m_p.png","ce78f710b2"],["anim/remo_t_h.webp","48e10fd7d6"],["anim/remo_t_h_p.png","469a762163"],["anim/remo_t_m.webp","06d9ebcd05"],["anim/remo_t_m_p.png","da2b13d0bd"],["anim/rueda_h.webp","daee933361"],["anim/rueda_h_p.png","6cb48b726c"],["anim/rueda_m.webp","bc5de73913"],["anim/rueda_m_p.png","46c7ab2064"],["anim/russian_twist_h.webp","ab1f92e411"],["anim/russian_twist_h_p.png","012d495550"],["anim/russian_twist_m.webp","7e54de8865"],["anim/russian_twist_m_p.png","f29bb7993f"],["anim/sentadilla_frontal_h.webp","11124f3817"],["anim/sentadilla_frontal_h_p.png","cc1c903e3b"],["anim/sentadilla_frontal_m.webp","a0b25d00d4"],["anim/sentadilla_frontal_m_p.png","e199d41fd2"],["anim/sentadilla_goblet_h.webp","1d6926cd4f"],["anim/sentadilla_goblet_h_p.png","3519ee122d"],["anim/sentadilla_goblet_m.webp","7d2f9c23ef"],["anim/sentadilla_goblet_m_p.png","7591c1452c"],["anim/sentadilla_h.webp","61b3baacdc"],["anim/sentadilla_h_p.png","3c9823f866"],["anim/sentadilla_m.webp","7a62a4e488"],["anim/sentadilla_m_p.png","b41ef51cd6"],["anim/sillon_cuadriceps_h.webp","7af8b87952"],["anim/sillon_cuadriceps_h_p.png","0323138bab"],["anim/sillon_cuadriceps_m.webp","3ae89c8693"],["anim/sillon_cuadriceps_m_p.png","a63b5c6699"],["anim/soga_h.webp","e9b0a2fa9d"],["anim/soga_h_p.png","9d29d04631"],["anim/soga_m.webp","fd5d0fd799"],["anim/soga_m_p.png","4893f04ff2"],["anim/triceps_nuca_h.webp","d9af50d40d"],["anim/triceps_nuca_h_p.png","4d86ff54b4"],["anim/triceps_nuca_m.webp","2dc0880592"],["anim/triceps_nuca_m_p.png","16a55b1640"],["anim/triceps_polea_h.webp","2eccd3d1c1"],["anim/triceps_polea_h_p.png","fe32386971"],["anim/triceps_polea_m.webp","44e85739f3"],["anim/triceps_polea_m_p.png","64ad249b60"],["anim/triceps_soga_h.webp","fb21418382"],["anim/triceps_soga_h_p.png","7b9e322482"],["anim/triceps_soga_m.webp","b78272d1fd"],["anim/triceps_soga_m_p.png","52846d013a"],["anim/vuelos_frontales_h.webp","5a3508d2ae"],["anim/vuelos_frontales_h_p.png","d4a08ab4ef"],["anim/vuelos_frontales_m.webp","d83a9e1579"],["anim/vuelos_frontales_m_p.png","9041b201e3"],["anim/vuelos_laterales_h.webp","3e72da61b2"],["anim/vuelos_laterales_h_p.png","e75dea25de"],["anim/vuelos_laterales_m.webp","a2f58756c3"],["anim/vuelos_laterales_m_p.png","2ebb24972f"],["app.css","bd327d1d94"],["img/icono-180.png","0f1e12232b"],["img/icono-192.png","8b675046a4"],["img/icono-512.png","eac95e0752"],["img/icono-mascara-512.png","af5a59b779"],["img/logo.png","eac95e0752"],["index.html","4d6cbe83db"],["js/anim-lista.js","abfa9a6e70"],["js/anim.js","d45e2444a2"],["js/app.js","d34e387e67"],["js/datos-base.js","8bbcfe7efd"],["js/gimnasio.js","bfa10d03a6"],["js/graficos.js","c7120f96a1"],["js/jsqr-LICENCIA.txt","c6596eb7be"],["js/jsqr.js","9d67520226"],["js/marca.js","408588b17f"],["js/modelo.js","f91ed6b1af"],["js/pantallas.js","bf1ec2d7b4"],["js/ui.js","1b2eff80e6"],["js/version.js","cff0558f6c"],["manifest.webmanifest","ebf9e9d745"]]; // [archivo, huella]
const MARCA_COMPLETA = '__completa__';
const base = new URL('./', self.location).href;
const clave = ([archivo, huella]) => new URL(archivo, base).href + '?h=' + huella;

async function avisar(m) {
  const todos = await self.clients.matchAll({ includeUncontrolled: true, type: 'window' });
  todos.forEach(c => c.postMessage(m));
}

async function bajar(req, intentos = 3) {
  for (let i = 0; i < intentos; i++) {
    try { const r = await fetch(req, { cache: 'reload' }); if (r.ok) return r; } catch (_) { }
    await new Promise(ok => setTimeout(ok, 700 * (i + 1)));
  }
  throw new Error('No se pudo bajar ' + req);
}

async function instalar() {
  const cache = await caches.open(CACHE);
  const viejas = (await caches.keys()).filter(k => k.startsWith('rutina-gim-') && k !== CACHE);
  const tengo = new Set((await cache.keys()).map(r => r.url));
  let hechos = 0, ultimo = -1;
  const faltan = LISTA.filter(e => !tengo.has(clave(e)));
  hechos = LISTA.length - faltan.length;
  const uno = async e => {
    const k = clave(e);
    // Si una versión anterior ya tiene el mismo archivo (misma huella), se copia sin volver a bajarlo.
    let r = null;
    for (const v of viejas) { r = await (await caches.open(v)).match(k); if (r) break; }
    if (!r) r = await bajar(k);
    await cache.put(k, r);
    hechos++;
    const pct = Math.floor(hechos * 100 / LISTA.length);
    if (pct !== ultimo) { ultimo = pct; avisar({ tipo: 'progreso', pct }); }
  };
  const cola = faltan.slice();
  await Promise.all(Array.from({ length: 6 }, async () => { while (cola.length) await uno(cola.shift()); }));
  await cache.put(new URL(MARCA_COMPLETA, base).href, new Response('1'));
}

self.addEventListener('install', ev => {
  ev.waitUntil(instalar().then(() => {
    // La primera vez entra en uso enseguida; las versiones nuevas esperan a que el usuario toque "Actualizar".
    if (!self.registration.active) return self.skipWaiting();
  }).catch(e => { avisar({ tipo: 'error' }); throw e; }));
});

self.addEventListener('activate', ev => {
  ev.waitUntil((async () => {
    const claves = await caches.keys();
    await Promise.all(claves.filter(k => k.startsWith('rutina-gim-') && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
    avisar({ tipo: 'listo' });
  })());
});

self.addEventListener('message', ev => {
  const m = ev.data || {};
  if (m.tipo === 'activar') self.skipWaiting();
  if (m.tipo === 'estado') ev.waitUntil((async () => {
    const c = await caches.open(CACHE);
    const ok = !!(await c.match(new URL(MARCA_COMPLETA, base).href));
    ev.source && ev.source.postMessage({ tipo: 'estado', completa: ok, version: VERSION });
  })());
});

self.addEventListener('fetch', ev => {
  const req = ev.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !url.href.startsWith(base)) return;
  // Las novedades de la versión siempre se piden a internet.
  if (url.pathname.endsWith('/version.json')) return;
  ev.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const esPagina = req.mode === 'navigate';
    const buscado = esPagina ? new URL('index.html', base).href : url.origin + url.pathname;
    const r = await cache.match(buscado, { ignoreSearch: true });
    if (r) return r;
    try { return await fetch(req); }
    catch (e) {
      if (esPagina) { const i = await cache.match(new URL('index.html', base).href, { ignoreSearch: true }); if (i) return i; }
      throw e;
    }
  })());
});
