import test from 'node:test';
import assert from 'node:assert/strict';
import { estadoHoy, enlacesLlevame, enlaceWhatsapp, diasDesde } from '../../src/utils/visita.js';

// Museo: martes a domingo 9-18, lunes cerrado
const H = { lun: null, mar: { abre: '09:00', cierra: '18:00' }, mie: { abre: '09:00', cierra: '18:00', ultimo: '17:30' }, jue: { abre: '09:00', cierra: '18:00' }, vie: { abre: '09:00', cierra: '18:00' }, sab: { abre: '09:00', cierra: '18:00' }, dom: { abre: '09:00', cierra: '18:00' } };
// Hora de CDMX = UTC-6 todo el año
const cdmx = (iso) => new Date(`${iso}-06:00`);

test('lunes: cerrado hoy y dice cuándo abre', () => {
  const r = estadoHoy(H, cdmx('2026-12-07T11:00:00'));
  assert.equal(r.estado, 'cerrado_hoy');
  assert.deepEqual([r.siguienteDia, r.siguienteAbre], ['mar', '09:00']);
});
test('martes 11:00: abierto hasta las 18:00', () => {
  const r = estadoHoy(H, cdmx('2026-12-08T11:00:00'));
  assert.deepEqual([r.estado, r.cierra], ['abierto', '18:00']);
});
test('martes 8:00 abre más tarde; 17:30 por cerrar; 18:00 ya cerró', () => {
  assert.equal(estadoHoy(H, cdmx('2026-12-08T08:00:00')).estado, 'abre_mas_tarde');
  assert.equal(estadoHoy(H, cdmx('2026-12-08T17:30:00')).estado, 'por_cerrar');
  const r = estadoHoy(H, cdmx('2026-12-08T18:00:00'));
  assert.deepEqual([r.estado, r.siguienteDia], ['cerrado_ahora', 'mie']);
});
test('el día se calcula en la zona del sitio, no en la del teléfono', () => {
  // Lunes 23:30 en CDMX ya es martes en UTC: sigue siendo lunes (cerrado)
  assert.equal(estadoHoy(H, new Date('2026-12-08T05:30:00Z')).estado, 'cerrado_hoy');
});
test('sin datos', () => {
  assert.equal(estadoHoy(null).estado, 'sin_datos');
  assert.equal(estadoHoy({}).estado, 'sin_datos');
});
test('Llévame y WhatsApp', () => {
  const l = enlacesLlevame({ lat: 19.426, lng: -99.186, nombre: 'Museo Nacional de Antropología', direccion: 'Av. Paseo de la Reforma s/n' });
  assert.match(l.maps, /destination=19.426,-99.186/);
  assert.match(l.uber, /dropoff\[latitude\]=19.426/);
  assert.equal(enlacesLlevame({}).maps, undefined);
  assert.match(enlaceWhatsapp('Mira esto', 'https://xolotli.com/'), /^https:\/\/wa\.me\/\?text=Mira%20esto%0Ahttps%3A%2F%2Fxolotli\.com%2F$/);
});
test('diasDesde', () => {
  assert.equal(diasDesde('2026-11-01', new Date('2026-12-01T12:00:00Z')), 30);
  assert.equal(diasDesde('mañana'), null);
});
