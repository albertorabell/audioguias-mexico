import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { coincide, idsPorAlias, clave, fold } from '../../src/utils/busqueda.js';

test('acentos y mayúsculas no estorban', () => {
  assert.equal(fold('Teotihuacán'), 'teotihuacan');
  assert.ok(coincide('Zona Arqueológica de Teotihuacán', 'TEOTIHUACAN'));
});

test('Pakal y Pacal encuentran lo mismo', () => {
  assert.ok(coincide('Máscara de Pakal', 'pacal'));
  assert.ok(coincide('Máscara de Pakal', 'pakal'));
  assert.equal(clave('Pakal'), clave('Pacal'));
  assert.ok(coincide('Kukulcán', 'cukulcan'));
});

test('«chacmool» y «chac mool» son lo mismo, pegado o separado', () => {
  assert.ok(coincide('Chac Mool de Chichén Itzá', 'chacmool'));
  assert.ok(coincide('Chacmool tolteca', 'chac mool'));
});

test('una letra equivocada se perdona en palabras de 5 letras o más, no en las cortas', () => {
  assert.ok(coincide('Coatlicue', 'coatlicu'));
  assert.ok(coincide('Coatlicue', 'coatlique'));
  assert.ok(coincide('Xochipilli', 'xochipili'));
  assert.ok(!coincide('Piedra del Sol', 'sal'));
  assert.ok(!coincide('Piedra del Sol', 'mascara'));
});

test('todas las palabras escritas deben aparecer', () => {
  assert.ok(coincide('Máscara de Pakal en jade', 'mascara jade'));
  assert.ok(!coincide('Máscara de Pakal', 'mascara olmeca'));
});

test('nombres populares llevan a su obra en los 7 idiomas', () => {
  for (const q of ['calendario azteca', 'Aztec calendar', 'calendrier aztèque', 'Kalendarz aztecki', 'Aztekenkalender', 'calendário asteca', 'calendario azteco', 'Sonnenstein', 'Pedra do Sol']) {
    assert.ok(idsPorAlias(q).includes('piedra_sol'), q);
  }
  assert.ok(idsPorAlias('dios de la lluvia').includes('monolito_tlaloc'));
  assert.ok(idsPorAlias('olmec head').includes('cabeza_colosal'));
  assert.ok(idsPorAlias('penacho de moctezuma').includes('penacho_moctezuma'));
});

test('palabras sueltas muy cortas no abren obras por nombre popular', () => {
  assert.deepEqual(idsPorAlias('sol'), []);
  assert.deepEqual(idsPorAlias('de'), []);
  assert.deepEqual(idsPorAlias(''), []);
});

test('con los datos reales: «calendario azteca» y «pacal» sí dan resultados', () => {
  const piezas = JSON.parse(readFileSync(new URL('../../public/data/pieces.json', import.meta.url), 'utf8'));
  const buscar = (q) => {
    const ids = idsPorAlias(q);
    return piezas.filter((p) => ids.some((id) => String(p.piece_id).includes(id)) || coincide(`${p.titulo} ${p.frase_gancho || ''}`, q)).map((p) => p.piece_id);
  };
  assert.ok(buscar('calendario azteca').includes('mna_s06_piedra_sol'));
  assert.ok(buscar('pacal').length >= 2);
  assert.ok(buscar('pakal').length >= buscar('pacal').length);
  assert.ok(buscar('chacmool').length >= 3);
  assert.ok(buscar('cabeza olmeca').includes('mna_s08_cabeza_colosal_6'));
});
