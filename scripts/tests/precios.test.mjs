import { test } from 'node:test';
import assert from 'node:assert/strict';
import { leerAcceso, leerCombos, construirPrecios, aplicarPreciosASites, manifiestoSitio } from '../sitios-extra-lib.mjs';
import { leerCodigos, leerAliados } from '../publicar-codigos.mjs';

test('leerAcceso entiende pago, gratis y código con o sin acentos', () => {
  for (const v of ['', 'pago', 'Pago', 'de pago']) assert.equal(leerAcceso(v), 'pago');
  for (const v of ['gratis', 'Gratuito', 'libre']) assert.equal(leerAcceso(v), 'gratis');
  for (const v of ['código', 'codigo', 'Solo código', 'SOLO CODIGO']) assert.equal(leerAcceso(v), 'codigo');
  assert.equal(leerAcceso('quizá'), null);
});

test('leerCombos: lee un renglón por paquete, con nombres por idioma, y avisa de lo dudoso', () => {
  const cab = ['id', 'nombre', 'nombre_en', 'sitios', 'precio_mxn', 'precio_usd', 'activo', 'notas'];
  const avisos = [];
  const c = leerCombos(
    [
      cab,
      ['Centro', 'Centro Histórico completo', 'Historic Centre', 'centro_historico, templo_mayor_catedral', '$139', '8', '', 'nota'],
      ['todos', 'Todos los sitios', '', 'TODOS', '399', '24', 'SI', ''],
      ['apagado', 'X', '', 'mna', '10', '', 'NO', ''],
      ['sinprecio', 'Y', '', 'mna', '', '', '', ''],
      ['m', 'id corto', '', 'mna', '10', '', '', ''],
      ['centro', 'Repetido', '', 'mna', '10', '', '', ''],
      ['', '', '', '', '', '', '', ''],
    ],
    (m) => avisos.push(m)
  );
  assert.deepEqual(c, [
    { id: 'centro', nombre: { es: 'Centro Histórico completo', en: 'Historic Centre' }, sitios: ['centro_historico', 'templo_mayor_catedral'], mxn: 139, usd: 8 },
    { id: 'todos', nombre: { es: 'Todos los sitios' }, sitios: 'todos', mxn: 399, usd: 24 },
  ]);
  assert.equal(avisos.length, 3);
  assert.deepEqual(leerCombos([cab]), []);
  assert.deepEqual(leerCombos(null), []);
});

test('construirPrecios arma la tabla y avisa de lo que falta', () => {
  const avisos = [];
  const t = construirPrecios(
    [
      { site_id: 'mna', prefijo: 'mna_', nombre: 'MNA', precio_mxn: '99', precio_usd: '6', acceso: 'pago' },
      { site_id: 'muestra', prefijo: 'mue_', nombre: 'Muestra', acceso: 'Gratis' },
      { site_id: 'raro', prefijo: 'raro', nombre: 'Sin guion bajo' },
      { site_id: 'torpe', prefijo: 'tor_', nombre: 'Torpe', precio_mxn: '80', acceso: 'quizá' },
      { site_id: 'sinprecio', prefijo: 'sin_', nombre: 'Sin precio' },
    ],
    [
      { id: 'duo', nombre: { es: 'Dúo' }, sitios: ['mna', 'torpe', 'fantasma'], mxn: 150, usd: null },
      { id: 'vacio', nombre: { es: 'Vacío' }, sitios: ['fantasma'], mxn: 10, usd: null },
      { id: 'mna', nombre: { es: 'Choca' }, sitios: 'todos', mxn: 10, usd: null },
      { id: 'todos', nombre: { es: 'Mal' }, sitios: ['mna'], mxn: 10, usd: null },
    ],
    (m) => avisos.push(m)
  );
  assert.deepEqual(Object.keys(t.sites), ['mna', 'muestra', 'torpe', 'sinprecio']);
  assert.deepEqual(t.sites.mna, { prefijo: 'mna_', nombre: 'MNA', acceso: 'pago', mxn: 99, usd: 6 });
  assert.equal(t.sites.muestra.acceso, 'gratis');
  assert.equal(t.sites.torpe.acceso, 'pago');
  assert.deepEqual(t.combos, { duo: { nombre: { es: 'Dúo' }, sitios: ['mna', 'torpe'], mxn: 150, usd: null } });
  // prefijo inválido, acceso que no se entiende, pago sin precio, sitio inexistente (2 veces), id de sitio, «todos» mal usado
  assert.equal(avisos.length, 8);
  assert.deepEqual(construirPrecios([], undefined).combos, {});
});

test('aplicarPreciosASites pone acceso y precios sin borrar los que ya había', () => {
  const tabla = construirPrecios([
    { site_id: 'mna', prefijo: 'mna_', precio_usd: '6' },
    { site_id: 'chichen_itza', prefijo: 'chi_', precio_mxn: '120', acceso: 'codigo' },
  ]);
  const lista = aplicarPreciosASites([{ id: 'MNA', pass_price_mxn: 99 }, { id: 'CHICHEN_ITZA' }, { id: 'OTRO' }], tabla);
  assert.deepEqual(lista[0], { id: 'MNA', pass_price_mxn: 99, pass_price_usd: 6, access: 'paid' });
  assert.deepEqual(lista[1], { id: 'CHICHEN_ITZA', pass_price_mxn: 120, access: 'code' });
  assert.deepEqual(lista[2], { id: 'OTRO' });
});

test('manifiestoSitio incluye el precio en dólares', () => {
  const m = manifiestoSitio({ site_id: 'x_y', nombre: 'X', precio_mxn: '99', precio_usd: '6' }, [], null);
  assert.equal(m.pass_price_mxn, 99);
  assert.equal(m.pass_price_usd, 6);
});

test('leerCodigos: normaliza, valida y avisa', () => {
  const cab = ['codigo', 'sitio', 'horas', 'usos', 'vence', 'activo', 'nota'];
  const { codes, avisos } = leerCodigos([
    cab,
    ['hotel-mx1', 'Hotel', '24', '50', '2026-12-31', '', 'convenio'],
    ['AB', 'mna', '', '', '', '', ''],
    ['SINSITIO1', '', '', '', '', '', ''],
    ['HOTELMX1', 'mna', '', '', '', '', ''], // repetido
    ['VIEJO123', 'todos', '', '', '31/12/2026', 'NO', ''],
    ['', '', '', '', '', '', ''],
  ]);
  assert.deepEqual(codes, [
    { code: 'HOTELMX1', site: 'hotel', hours: 24, uses: 50, expires: '2026-12-31' },
    { code: 'VIEJO123', site: 'todos', active: false },
  ]);
  assert.equal(avisos.length, 4);
  assert.deepEqual(leerCodigos([cab]), { codes: [], avisos: [] });
});

test('leerAliados: porcentajes con % o coma, slug limpio y avisos', () => {
  const { aliados, avisos } = leerAliados([
    ['slug', 'nombre', 'descuento', 'comision', 'activo', 'nota'],
    ['Presidente', 'Hotel Presidente', '15%', '10', '', ''],
    ['casa azul', 'Casa Azul', '10', '7,5', 'NO', ''],
    ['presidente', 'Repetido', '5', '5', '', ''],
    ['ñandú', 'Mal slug', '5', '5', '', ''],
    ['caro', 'Descuento alto', '95', '5', '', ''],
    ['', '', '', '', '', ''],
  ]);
  assert.deepEqual(aliados, [
    { slug: 'presidente', nombre: 'Hotel Presidente', off: 15, com: 10, active: true },
    { slug: 'casa-azul', nombre: 'Casa Azul', off: 10, com: 7.5, active: false },
  ]);
  assert.equal(avisos.length, 3);
});

test('leerAliados: bienvenida, sitios y logo opcionales para la página del aliado', () => {
  const { aliados, avisos } = leerAliados([
    ['slug', 'nombre', 'descuento', 'comision', 'activo', 'bienvenida', 'bienvenida_en', 'sitios', 'logo'],
    ['casa-pepe', 'Casa Pepe', '15', '10', '', '  Bienvenido a   Casa Pepe ', 'Welcome to Casa Pepe', 'MNA, templo_mayor_catedral;teotihuacan', 'Casa-Pepe.PNG'],
    ['villas', 'Villas', '15', '10', '', '', '', 'teotihuacan, mal id!, mna, coyoacan, xochicalco, chalcatzingo', 'https://villas.mx/logo.png'],
    ['sinlogo', 'Sin logo', '15', '10', '', '', '', '', 'logo raro.gif'],
    ['simple', 'Simple', '15', '10', '', '', '', '', ''],
  ]);
  assert.deepEqual(aliados[0], { slug: 'casa-pepe', nombre: 'Casa Pepe', off: 15, com: 10, active: true, saludo: 'Bienvenido a Casa Pepe', saludo_en: 'Welcome to Casa Pepe', sitios: ['mna', 'templo_mayor_catedral', 'teotihuacan'], logo: '/aliados/casa-pepe.png' });
  // «mal id!» se parte en «mal» (pasa: la app ignora los ids que no existen) e «id!» (se avisa)
  assert.deepEqual(aliados[1].sitios, ['teotihuacan', 'mal', 'mna', 'coyoacan']);
  assert.equal(aliados[1].logo, 'https://villas.mx/logo.png');
  assert.equal(aliados[2].logo, undefined);
  assert.deepEqual(aliados[3], { slug: 'simple', nombre: 'Simple', off: 15, com: 10, active: true });
  // villas: un id que no se entiende y más de 4 sitios; sinlogo: logo que no sirve
  assert.equal(avisos.length, 3);
});

test('leerAliados: correo de avisos (se limpia; uno mal escrito se avisa)', () => {
  const { aliados, avisos } = leerAliados([
    ['slug', 'nombre', 'descuento', 'comision', 'correo'],
    ['uno', 'Uno', '15', '10', ' Ventas@Hotel.MX '],
    ['dos', 'Dos', '15', '10', 'hotel.mx'],
  ]);
  assert.equal(aliados[0].correo, 'ventas@hotel.mx');
  assert.equal(aliados[1].correo, undefined);
  assert.equal(avisos.length, 1);
});
