// «Paga lo que valió»: cuándo sale el botón y cómo se lee el regreso de Stripe.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { APORTE_TRAS, leerRegresoAporte, tocaAporte } from '../../src/utils/aporteReglas.js';

const base = { encendido: true, sitio: 'mna', vistos: [], aliado: false, finDeRuta: false, oidas: 0 };

test('sale al terminar una ruta o después de 8 paradas, una vez por sitio', () => {
  assert.equal(tocaAporte({ ...base, finDeRuta: true }), true);
  assert.equal(tocaAporte({ ...base, oidas: APORTE_TRAS - 1 }), false);
  assert.equal(tocaAporte({ ...base, oidas: APORTE_TRAS }), true);
  assert.equal(tocaAporte({ ...base, finDeRuta: true, vistos: ['mna'] }), false);
  assert.equal(tocaAporte({ ...base, finDeRuta: true, vistos: ['teotihuacan'] }), true);
});

test('no sale si está apagado ni a quien llegó invitado por un hotel u operador', () => {
  assert.equal(tocaAporte({ ...base, finDeRuta: true, encendido: false }), false);
  assert.equal(tocaAporte({ ...base, finDeRuta: true, aliado: true }), false);
});

test('no le pide dinero a quien ya pagó: ni en un sitio que se cobra ni con pase activo', () => {
  assert.equal(tocaAporte({ ...base, finDeRuta: true, dePago: true }), false);
  assert.equal(tocaAporte({ ...base, finDeRuta: true, conPase: true }), false);
  assert.equal(tocaAporte({ ...base, finDeRuta: true, dePago: false, conPase: false }), true);
});

test('regreso de Stripe: limpia la dirección y solo acepta sesiones con forma válida', () => {
  assert.deepEqual(leerRegresoAporte('?aporte=ok&session_id=cs_test_ABCDEFGHIJ12&x=1'), { estado: 'ok', sesion: 'cs_test_ABCDEFGHIJ12', resto: '?x=1' });
  assert.deepEqual(leerRegresoAporte('?aporte=cancelado'), { estado: 'cancelado', sesion: '', resto: '' });
  assert.equal(leerRegresoAporte('?aporte=ok&session_id=<script>').sesion, '');
  assert.equal(leerRegresoAporte('?pago=ok'), null);
});

test('en el servidor real se cobran solo Teotihuacán y Antropología, y el pago voluntario sigue siendo un interruptor aparte', () => {
  const toml = readFileSync(new URL('../../pagos/wrangler.toml', import.meta.url), 'utf8');
  const real = toml.slice(0, toml.indexOf('[env.pruebas]'));
  assert.match(real, /^ACCESO_LIBRE = "0"$/m);
  assert.match(real, /^SITIOS_DE_PAGO = "teotihuacan,mna"$/m);
  assert.match(real, /^APORTES = "[01]"$/m);
});
