import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tipoDeError } from '../../src/utils/tipoDeError.js';

const err = (name, message) => Object.assign(new Error(message), { name });

test('tipoDeError: etiquetas cortas y sin el mensaje', () => {
  assert.equal(tipoDeError(err('TypeError', 'Failed to fetch dynamically imported module: https://xolotli.com/assets/Map-abc.js')), 'carga_codigo');
  assert.equal(tipoDeError(err('TypeError', 'Importing a module script failed.')), 'carga_codigo');
  assert.equal(tipoDeError(err('ChunkLoadError', 'Loading chunk 3 failed')), 'carga_codigo');
  assert.equal(tipoDeError(err('TypeError', 'Failed to fetch')), 'red');
  assert.equal(tipoDeError(err('TypeError', 'Load failed')), 'red');
  assert.equal(tipoDeError(err('QuotaExceededError', 'The quota has been exceeded.')), 'almacenamiento');
  assert.equal(tipoDeError(err('SecurityError', "Failed to read the 'localStorage' property")), 'almacenamiento');
  assert.equal(tipoDeError(err('TypeError', "Cannot read properties of undefined (reading 'map')")), 'propiedad_vacia');
  assert.equal(tipoDeError(err('TypeError', "undefined is not an object (evaluating 'a.b')")), 'propiedad_vacia');
  assert.equal(tipoDeError(err('TypeError', 'x.at is not a function')), 'no_es_funcion');
  assert.equal(tipoDeError(err('Error', 'Minified React error #310; visit https://react.dev')), 'react_310');
  assert.equal(tipoDeError(err('RangeError', 'Invalid time value')), 'rangeerror');
  assert.equal(tipoDeError(err('Error', 'algo raro con datos de alguien@correo.com')), 'otro');
  assert.equal(tipoDeError(null), 'otro');
  for (const k of ['carga_codigo', 'propiedad_vacia', 'almacenamiento', 'react_310', 'referenceerror']) assert.match(k, /^[a-z0-9_-]{1,20}$/);
});
