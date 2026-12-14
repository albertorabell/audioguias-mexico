// Pruebas de los sitios genéricos de CONTROL: recorridos, manifiesto y entrada de sites.json.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { partirRutas, leerDefinicionesRutas, construirRutasSitio, manifiestoSitio, entradaSitio, mezclarSites, leerAntesDeIr } from '../sitios-extra-lib.mjs';

const defs = leerDefinicionesRutas([
  ['ruta', 'nombre', 'duracion', 'minutos', 'descripcion', 'nombre_en'],
  ['corto', 'Corto', '3 h', '180', 'Lo esencial', 'Short'],
  ['completa', 'Completo', '2 días', '720', 'Todo', ''],
  ['', 'sin clave', '', '', '', ''],
]);
const salas = [{ room_id: 'r2', numero_oficial: '2', nombre_oficial: 'Dos' }, { room_id: 'r1', numero_oficial: '1', nombre_oficial: 'Uno' }];
const piezas = [
  { piece_id: 'x_b', room_id: 'r2', orden_sugerido: 1, titulo: 'B', is_free: true, image_filename: 'x_b.webp', map_x: 50, map_y: 50 },
  { piece_id: 'x_a', room_id: 'r1', orden_sugerido: 2, titulo: 'A', is_free: false, image_filename: '', map_x: 50, map_y: 50 },
  { piece_id: 'x_c', room_id: 'r1', orden_sugerido: 1, titulo: 'C', is_free: true, image_filename: 'x_c.webp', map_x: 50, map_y: 50 },
];
const rutasPorId = new Map([['x_b', partirRutas('corto|completa')], ['x_a', partirRutas('completa')], ['x_c', partirRutas(' Completa ')]]);

test('sitios genéricos: las definiciones salen de la pestaña RUTAS y se ignoran las filas sin clave', () => {
  assert.deepEqual(defs.map((d) => d.key), ['corto', 'completa']);
  assert.equal(defs[0].estimated_minutes, 180);
  assert.equal(defs[0].name_en, 'Short');
  assert.equal(defs[1].name_en, undefined);
});

test('sitios genéricos: cada recorrido ordena por zona y orden sugerido, y avisa de claves desconocidas', () => {
  const avisos = [];
  const rutas = construirRutasSitio('x', piezas, salas, defs, new Map([...rutasPorId, ['x_a', ['raro']]]), (k, m) => avisos.push(`${k} ${m}`));
  assert.deepEqual(rutas[0].stops.map((s) => s.id), ['x_b']);
  assert.deepEqual(rutas[1].stops.map((s) => s.id), ['x_c', 'x_b']);
  assert.equal(avisos.length, 1);
  const todas = construirRutasSitio('x', piezas, salas, defs, rutasPorId);
  assert.deepEqual(todas[1].stops.map((s) => s.id), ['x_c', 'x_a', 'x_b']);
  assert.equal(todas[1].stops[1].is_premium, true);
  assert.equal(todas[1].stops[0].file, 'data/x/pieces.json');
});

test('sitios genéricos: manifiesto y entrada de sites.json', () => {
  const sitio = { site_id: 'centro_historico', nombre: 'Centro Histórico', precio_mxn: '99', ubicacion: 'CDMX', descripcion: 'Dos días a pie', insignia: 'Patrimonio' };
  const m = manifiestoSitio(sitio, []);
  assert.equal(m.site_id, 'CENTRO_HISTORICO');
  assert.equal(m.pass_price_mxn, 99);
  assert.equal(m.layout, 'zones');
  assert.equal(m.pieces_path, 'data/centro_historico/pieces.json');
  const e = entradaSitio(sitio, salas, piezas, { name_en: 'Historic Centre', short_name: 'Centro' }, { preview: true });
  assert.equal(e.status, 'preview');
  assert.equal(e.name_en, 'Historic Centre');
  assert.equal(e.short_name, 'Centro');
  assert.equal(e.path, 'data/centro_historico/centro_historico.json');
  assert.equal(e.total_stops, 2);
  assert.equal(e.highlights_count, 3);
  assert.equal(entradaSitio(sitio, salas, [...piezas, { piece_id: 'x_de_camino', image_filename: '' }], {}).highlights_count, 3, 'El audio «De camino» no cuenta como parada');
  assert.equal(e.cover_image, 'x_b.webp');
  const conPortada = entradaSitio({ ...sitio, portada: 'x_c' }, salas, piezas, {});
  assert.equal(conPortada.cover_piece_id, 'x_c');
  assert.equal(conPortada.cover_image, 'x_c.webp');
  const sin = entradaSitio({ site_id: 'y', nombre: 'Y' }, [], [], {});
  assert.equal(sin.status, 'active');
  assert.equal(sin.pass_price_mxn, undefined);
});

test('sitios genéricos: sites.json reemplaza la entrada del mismo id y agrega las nuevas', () => {
  const r = mezclarSites([{ id: 'MNA' }, { id: 'CHAPULTEPEC', status: 'coming_soon' }], [{ id: 'CHAPULTEPEC', status: 'active' }, { id: 'NUEVO', status: 'preview' }]);
  assert.deepEqual(r.map((s) => `${s.id}:${s.status || ''}`), ['MNA:', 'CHAPULTEPEC:active', 'NUEVO:preview']);
});

test('recorridos del MNA y Teotihuacán: la pestaña RUTAS pisa solo lo que trae lleno', async () => {
  const { aplicarDefiniciones, leerDefinicionesRutas } = await import('../sitios-extra-lib.mjs');
  const defs = leerDefinicionesRutas([
    ['ruta', 'nombre', 'duracion', 'minutos', 'descripcion', 'descripcion_en'],
    ['ruta-uno', 'Uno nuevo', '', '', 'Texto nuevo', 'New text'],
    ['express', 'Exprés', '1 h', '60', '', ''],
    ['no-existe', 'X', '', '', 'x', ''],
  ]);
  const rutas = [
    { id: 'ruta-uno', name: 'Uno', duration: '45 min', description: 'viejo', description_fr: 'ancien', stops: [1] },
    { id: 'ruta-express', name: 'Exprés', duration: '3 h', description: 'viejo2', stops: [2] },
  ];
  const r = aplicarDefiniciones(rutas, defs, (x) => (x.id === 'ruta-express' ? 'express' : ''));
  assert.equal(r.rutas[0].name, 'Uno nuevo');
  assert.equal(r.rutas[0].duration, '45 min');
  assert.equal(r.rutas[0].description, 'Texto nuevo');
  assert.equal(r.rutas[0].description_en, 'New text');
  assert.equal(r.rutas[0].description_fr, 'ancien');
  assert.deepEqual(r.rutas[0].stops, [1]);
  assert.equal(r.rutas[1].name, 'Exprés');
  assert.equal(r.rutas[1].duration, '1 h');
  assert.equal(r.rutas[1].estimated_minutes, 60);
  assert.deepEqual(r.sinUsar, ['no-existe']);
});

test('sitios genéricos: el grupo del recorrido (tiempo, tema, completo) pasa a la ruta y la pieza lleva su piso', () => {
  const ds = leerDefinicionesRutas([
    ['ruta', 'nombre', 'grupo'],
    ['a', 'A', 'Tiempo'],
    ['b', 'B', 'raro'],
    ['c', 'C', ''],
  ]);
  assert.deepEqual(ds.map((d) => d.group), ['tiempo', undefined, undefined]);
  const rutas = construirRutasSitio('x', [{ ...piezas[0], piso: 'PA' }], salas, ds, new Map([['x_b', ['a']]]));
  assert.equal(rutas[0].group, 'tiempo');
  assert.equal(rutas[0].stops[0].piso, 'PA');
});

test('antes de ir: filas con título y texto, en el orden de la columna orden, con traducciones y enlace válido', () => {
  const items = leerAntesDeIr([
    ['orden', 'Tema', 'titulo', 'texto', 'enlace', 'enlace_texto', 'publicar', 'titulo_en', 'texto_en'],
    ['2', 'horario', 'Horarios', 'De martes a domingo.', '', '', 'SI', 'Opening hours', 'Tuesday to Sunday.'],
    ['1', 'Llegar', 'Cómo llegar', 'En metro.', 'https://maps.google.com/?q=x', 'Abrir en el mapa', '', '', ''],
    ['3', 'consejo', 'Sin texto todavía', '', '', '', 'SI', '', ''],
    ['4', 'reglas', 'Oculto', 'No se publica.', '', '', 'NO', '', ''],
    ['', '', 'Sin orden', 'Va al final.', 'no-es-un-enlace', 'x', '', '', ''],
  ]);
  assert.deepEqual(items.map((x) => x.title), ['Cómo llegar', 'Horarios', 'Sin orden']);
  assert.equal(items[0].topic, 'llegar');
  assert.equal(items[0].link, 'https://maps.google.com/?q=x');
  assert.equal(items[0].link_label, 'Abrir en el mapa');
  assert.equal(items[1].title_en, 'Opening hours');
  assert.equal(items[1].text_en, 'Tuesday to Sunday.');
  assert.equal(items[2].topic, 'consejo');
  assert.equal(items[2].link, undefined);
  assert.deepEqual(leerAntesDeIr([]), []);
});

test('antes de ir: el manifiesto lo incluye solo si hay temas', () => {
  const sitio = { site_id: 'x', nombre: 'X' };
  assert.equal(manifiestoSitio(sitio, [], undefined).before_visit, undefined);
  assert.equal(manifiestoSitio(sitio, [], undefined, [{ topic: 'llegar', title: 'a', text: 'b' }]).before_visit.length, 1);
});

test('columna principal de RUTAS: marca el recorrido del botón «Empezar recorrido» y pasa a los recorridos', async () => {
  const { aplicarDefiniciones } = await import('../sitios-extra-lib.mjs');
  const d = leerDefinicionesRutas([
    ['ruta', 'nombre', 'duracion', 'minutos', 'descripcion', 'principal'],
    ['corto', 'Corto', '1 h', '60', '', 'SI'],
    ['largo', 'Largo', '3 h', '180', '', ''],
    ['otro', 'Otro', '2 h', '120', '', 'no'],
  ]);
  assert.deepEqual(d.map((x) => !!x.principal), [true, false, false]);
  const rutas = construirRutasSitio('x', piezas, salas, d.slice(0, 2), new Map([['x_b', ['corto', 'largo']]]));
  assert.equal(rutas[0].principal, true);
  assert.equal(rutas[1].principal, undefined);
  const r = aplicarDefiniciones([{ id: 'ruta-uno', name: 'U', stops: [1] }], leerDefinicionesRutas([['ruta', 'nombre', 'principal'], ['ruta-uno', 'U', 'TRUE']]));
  assert.equal(r.rutas[0].principal, true);
});

test('entradaSitio: descripción, insignia y ubicación por idioma salen de las columnas _xx de CONTROL', () => {
  const sitio = { site_id: 'x', nombre: 'X', descripcion: 'Hola', descripcion_en: 'Hello', insignia: 'Santuario', insignia_pl: 'Sanktuarium', ubicacion: 'CDMX', ubicacion_fr: 'CDMX (fr)' };
  const e = entradaSitio(sitio, [], [], {});
  assert.equal(e.description_en, 'Hello');
  assert.equal(e.badge_pl, 'Sanktuarium');
  assert.equal(e.location_fr, 'CDMX (fr)');
  assert.equal(e.description_fr, undefined);
});

test('aplicarControlASites: nombres por idioma, tipo, región y orden desde CONTROL', async () => {
  const { aplicarControlASites } = await import('../sitios-extra-lib.mjs');
  const lista = [
    { id: 'MNA', name: 'Museo', name_en: 'Viejo' },
    { id: 'SOUMAYA', status: 'coming_soon' },
    { id: 'BASILICA_GUADALUPE', name: 'Basílica' },
    { id: 'XOCHICALCO', name: 'Xochicalco', name_fr: 'Ya estaba' },
  ];
  const ctl = [
    { site_id: 'mna', nombre_en: 'National Museum', tipo: 'museo', region: 'cdmx', orden: '2' },
    { site_id: 'basilica_guadalupe', nombre_en: 'Basilica of Guadalupe', nombre_pl: 'Bazylika', tipo: 'santuario', region: 'cdmx', orden: '1' },
    { site_id: 'xochicalco', nombre_fr: '', tipo: 'castillo', orden: 'tres' },
  ];
  const avisos = [];
  const out = aplicarControlASites(lista, ctl, (m) => avisos.push(m));
  assert.deepEqual(out.map((s) => s.id), ['BASILICA_GUADALUPE', 'MNA', 'SOUMAYA', 'XOCHICALCO']);
  assert.equal(out[1].name_en, 'National Museum');
  assert.equal(out[0].name_pl, 'Bazylika');
  assert.equal(out[0].site_type, 'santuario');
  assert.equal(out[0].region, 'cdmx');
  assert.equal(out[3].name_fr, 'Ya estaba', 'una celda vacía no borra');
  assert.equal(out[3].site_type, undefined, 'tipo inválido no se escribe');
  assert.equal(avisos.length, 2);
});

test('conteos de MNA y Teotihuacán salen de lo publicado; otros sitios no se tocan', async () => {
  const { aplicarConteosASites } = await import('../sitios-extra-lib.mjs');
  const lista = [{ id: 'MNA', total_stops: 22, highlights_count: 178 }, { id: 'TEOTIHUACAN', total_stops: 9, highlights_count: 33 }, { id: 'COYOACAN', total_stops: 5, highlights_count: 22 }];
  const r = aplicarConteosASites(lista, { MNA: { salas: 12, piezas: 127 } });
  assert.deepEqual([r[0].total_stops, r[0].highlights_count], [12, 127]);
  assert.deepEqual(r[1], lista[1]);
  assert.deepEqual(r[2], lista[2]);
});

test('sitios genéricos: la columna resumen de RUTAS llega al recorrido (con su traducción)', () => {
  const d = leerDefinicionesRutas([
    ['ruta', 'nombre', 'resumen', 'resumen_en'],
    ['noche', 'De noche', 'Trompo hasta la madrugada', 'Late-night trompo'],
    ['dia', 'De día', '', ''],
  ]);
  assert.equal(d[0].summary, 'Trompo hasta la madrugada');
  assert.equal(d[0].summary_en, 'Late-night trompo');
  assert.equal(d[1].summary, undefined);
  const r = construirRutasSitio('x', piezas, salas, d, new Map([['x_b', ['noche']]]));
  assert.equal(r[0].summary, 'Trompo hasta la madrugada');
});
