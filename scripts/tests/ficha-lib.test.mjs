import test from 'node:test';
import assert from 'node:assert/strict';
import { filasAObjetos, construirFichas, reporteFicha, minutosDeTexto, duracionDeRutas, conDuracion } from '../ficha-lib.mjs';
import { estadoHoy } from '../../src/utils/visita.js';

const AHORA = new Date('2026-12-08T18:00:00Z');
const sitios = [{ site_id: 'mna', publicar: 'SI' }, { site_id: 'chapultepec', publicar: 'SI', nombre: 'Castillo de Chapultepec', nombre_en: 'Chapultepec Castle' }, { site_id: 'coyoacan', publicar: 'SI' }];
const tab = (cab, ...filas) => filasAObjetos([cab, ...filas]);
const SEMANA = [['lun', 'SI', '', ''], ['mar', '', '09:00', '18:00'], ['mie', '', '09:00', '18:00'], ['jue', '', '09:00', '18:00'], ['vie', '', '09:00', '18:00'], ['sab', '', '09:00', '18:00'], ['dom', '', '09:00', '18:00']];
const horarios = (id, f = '2026-11-30') => tab(['site_id', 'dia', 'cerrado', 'abre', 'cierra', 'verificado_el', 'fuente'], ...SEMANA.map(([d, c, a, z]) => [id, d, c, a, z, f, 'inah.gob.mx']));

test('una ficha completa y correcta sale sin errores y alimenta «Abierto hoy»', () => {
  const r = construirFichas(sitios, {
    FICHA: tab(['site_id', 'lat', 'lng', 'direccion', 'tiempo_min', 'tiempo_max', 'mejor_hora', 'tarjeta', 'verificado_el', 'fuente'], ['mna', '19.4260', '-99.1860', 'Av. Paseo de la Reforma', '120', '240', 'manana', 'si', '2026-11-30', 'mna.inah.gob.mx']),
    HORARIOS: horarios('mna'),
    ENTRADAS: tab(['site_id', 'tipo', 'precio_mxn', 'domingo_gratis', 'verificado_el', 'fuente'], ['mna', 'extranjero', '210', '', '2026-11-30', 'x'], ['mna', 'nacional', '105', 'nacional', '2026-11-30', 'x']),
    PLAN_B: tab(['site_id', 'orden', 'tipo', 'destino_site_id', 'nombre', 'lat', 'lng'], ['mna', '1', 'audioguia', 'chapultepec', '', '', ''], ['mna', '2', 'lugar', '', 'Museo Tamayo', '19.4251', '-99.1795']),
  }, AHORA);
  assert.deepEqual(r.errores, []);
  const v = r.visitas.mna;
  assert.equal(v.lat, 19.426);
  assert.deepEqual(v.duration, { min: 120, max: 240 });
  assert.equal(v.verified_on, '2026-11-30');
  assert.equal(v.prices.length, 2);
  assert.equal(v.plan_b[0].site_id, 'chapultepec');
  assert.equal(v.plan_b[0].nombre, 'Castillo de Chapultepec');
  assert.equal(v.plan_b[0].nombre_en, 'Chapultepec Castle');
  assert.equal(estadoHoy(v.hours, new Date('2026-12-07T17:00:00Z')).estado, 'cerrado_hoy'); // lunes
  assert.equal(estadoHoy(v.hours, new Date('2026-12-08T17:00:00Z')).estado, 'abierto'); // martes 11:00 CDMX
});

test('errores comunes se explican en español con pestaña y fila', () => {
  const r = construirFichas(sitios, {
    FICHA: tab(['site_id', 'lat', 'lng', 'verificado_el'], ['mna', '-99.18', '19.42', '2026-11-30'], ['fantasma', '19', '-99', '2026-11-30']),
    HORARIOS: tab(['site_id', 'dia', 'abre', 'cierra', 'verificado_el'], ['mna', 'lun', '9:00', '8:00', '2026-11-30'], ['mna', 'xyz', '09:00', '17:00', '2026-11-30']),
    ENTRADAS: tab(['site_id', 'tipo', 'precio_mxn', 'verificado_el'], ['mna', 'extranjero', 'barato', '2099-01-01']),
    PLAN_B: tab(['site_id', 'tipo', 'destino_site_id'], ['mna', 'audioguia', 'noexiste']),
  }, AHORA);
  const txt = r.errores.join('\n');
  assert.match(txt, /FICHA, fila 2: las coordenadas/);
  assert.match(txt, /FICHA, fila 3: el site_id "fantasma" no existe/);
  assert.match(txt, /HORARIOS, fila 2: lun: cierra \(8:00\) debe ser después de abre/);
  assert.match(txt, /HORARIOS, fila 3: dia "xyz"/);
  assert.match(txt, /ENTRADAS, fila 2: precio_mxn "barato"/);
  assert.match(txt, /PLAN_B, fila 2: destino_site_id "noexiste"/);
  assert.match(reporteFicha(r), /ERROR/);
});

test('un sitio con horarios incompletos es error; sin datos es solo aviso', () => {
  const r = construirFichas(sitios, { HORARIOS: horarios('mna').slice(0, 3) }, AHORA);
  assert.match(r.errores.join('\n'), /HORARIOS \(mna\): faltan los días jue, vie, sab, dom/);
  const r2 = construirFichas(sitios, {}, AHORA);
  assert.deepEqual(r2.errores, []);
  assert.equal(r2.avisos.filter((a) => /todavía no tiene datos/.test(a)).length, 3);
});

test('fechas viejas avisan y la fecha visible es la más vieja', () => {
  const r = construirFichas(sitios, { FICHA: tab(['site_id', 'lat', 'lng', 'verificado_el', 'fuente'], ['mna', '19.4', '-99.1', '2026-06-01', 'x']), HORARIOS: horarios('mna', '2026-11-30') }, AHORA);
  assert.deepEqual(r.errores, []);
  assert.equal(r.visitas.mna.verified_on, '2026-06-01');
  assert.ok(r.avisos.some((a) => /más de 90 días/.test(a)));
});

test('tiempo recomendado a partir de los recorridos', () => {
  assert.deepEqual(minutosDeTexto('45 min'), [45]);
  assert.deepEqual(minutosDeTexto('2 h'), [120]);
  assert.deepEqual(minutosDeTexto('1 h 30 min'), [90]);
  assert.deepEqual(minutosDeTexto('2.5–3 h'), [150, 180]);
  assert.deepEqual(minutosDeTexto('2,5 h'), [150]);
  assert.deepEqual(duracionDeRutas([{ duration: '25 min' }, { duration: '45 min', estimated_minutes: 50 }, { duration: '5–6 h' }]), { min: 25, max: 360 });
  assert.equal(duracionDeRutas([]), null);
  // lo escrito a mano en FICHA manda sobre lo calculado
  assert.deepEqual(conDuracion({ duration: { min: 60, max: 90 } }, [{ duration: '5 h' }]).duration, { min: 60, max: 90 });
  assert.deepEqual(conDuracion({ lat: 1 }, [{ duration: '40 min' }]).duration, { min: 40, max: 40 });
  assert.equal(conDuracion(undefined, [{ duration: '40 min' }]), undefined);
});

test('FICHA con dirección y sin coordenadas es válida (solo aviso)', () => {
  const r = construirFichas(sitios, { FICHA: tab(['site_id', 'direccion', 'verificado_el', 'fuente'], ['mna', 'Autopista Ecatepec-Pirámides km 22+600', '2026-11-30', 'x']) }, AHORA);
  assert.deepEqual(r.errores, []);
  assert.ok(r.avisos.some((a) => /por dirección/.test(a)));
});
