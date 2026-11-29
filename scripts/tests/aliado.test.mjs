import { test } from 'node:test';
import assert from 'node:assert/strict';
import { slugDeRuta } from '../../src/utils/aliado.js';

test('slugDeRuta: solo /h/<slug> válido', () => {
  assert.equal(slugDeRuta('/h/presidente'), 'presidente');
  assert.equal(slugDeRuta('/h/Presidente/'), 'presidente');
  assert.equal(slugDeRuta('/h/casa-azul_2'), 'casa-azul_2');
  assert.equal(slugDeRuta('/h/'), '');
  assert.equal(slugDeRuta('/h/a'), '');
  assert.equal(slugDeRuta('/h/x/y'), '');
  assert.equal(slugDeRuta('/sitio/mna'), '');
  assert.equal(slugDeRuta('/h/ñandú'), '');
  assert.equal(slugDeRuta(''), '');
});

test('sitiosDelAliado: en el orden del aliado, en mayúsculas y solo los que existen', async () => {
  const { sitiosDelAliado } = await import('../../src/utils/aliado.js');
  assert.deepEqual(sitiosDelAliado({ sitios: ['teotihuacan', 'mna', 'no_existe', 'mna'] }, ['MNA', 'TEOTIHUACAN', 'COYOACAN']), ['TEOTIHUACAN', 'MNA']);
  assert.deepEqual(sitiosDelAliado({}, ['MNA']), []);
  assert.deepEqual(sitiosDelAliado(null, ['MNA']), []);
});
