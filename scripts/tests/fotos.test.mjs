// Pruebas de la descarga de fotos: título del archivo y licencias permitidas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tituloDeUrl, licenciaPermitida, flickrDeUrl, licenciaDeFlickr, datosPaginaFlickr } from '../descargar-fotos.mjs';

test('fotos: el título sale de la URL de Commons (con acentos y guiones bajos)', () => {
  assert.equal(tituloDeUrl('https://commons.wikimedia.org/wiki/File:Palacio_de_Bellas_Artes_%281%29.jpg'), 'File:Palacio de Bellas Artes (1).jpg');
  assert.equal(tituloDeUrl('https://example.com/foto.jpg'), null);
  assert.equal(tituloDeUrl(''), null);
});

test('fotos: solo licencias abiertas permitidas', () => {
  for (const ok of ['CC BY-SA 4.0', 'CC BY 3.0', 'CC0', 'Public domain', 'CC BY-SA 2.5 Generic']) assert.equal(licenciaPermitida(ok), true, ok);
  for (const no of ['CC BY-NC 4.0', 'CC BY-ND 2.0', 'CC BY-NC-SA 3.0', 'Copyrighted', '']) assert.equal(licenciaPermitida(no), false, no);
});

test('fotos: la dirección de Flickr da usuario y número', () => {
  assert.deepEqual(flickrDeUrl('https://www.flickr.com/photos/24736216@N07/4235883910/in/photolist-abc'), { usuario: '24736216@N07', id: '4235883910', pagina: 'https://www.flickr.com/photos/24736216@N07/4235883910/' });
  assert.equal(flickrDeUrl('https://commons.wikimedia.org/wiki/File:A.jpg'), null);
  assert.equal(flickrDeUrl(''), null);
});

test('fotos: la licencia de Flickr se lee del enlace de Creative Commons o del número', () => {
  assert.equal(licenciaDeFlickr('<a href="https://creativecommons.org/licenses/by-sa/2.0/">'), 'CC BY-SA 2.0');
  assert.equal(licenciaDeFlickr('<a href="https://creativecommons.org/licenses/by/4.0/">'), 'CC BY 4.0');
  assert.equal(licenciaDeFlickr('<a href="https://creativecommons.org/publicdomain/zero/1.0/">'), 'CC0');
  assert.equal(licenciaDeFlickr('<a href="https://creativecommons.org/publicdomain/mark/1.0/">'), 'Public domain');
  assert.equal(licenciaDeFlickr('{"license":"5"}'), 'CC BY-SA 2.0');
  assert.equal(licenciaDeFlickr('{"license":"0"}'), '');
  assert.equal(licenciaDeFlickr('nada'), '');
  assert.equal(licenciaPermitida(licenciaDeFlickr('<a href="https://creativecommons.org/licenses/by-nc/2.0/">')), false);
  assert.equal(licenciaPermitida(licenciaDeFlickr('<a href="https://creativecommons.org/licenses/by-nd/2.0/">')), false);
  assert.equal(licenciaPermitida(licenciaDeFlickr('{"license":"0"}')), false);
  assert.equal(licenciaPermitida(licenciaDeFlickr('{"license":"4"}')), true);
});

test('fotos: de la página de Flickr sale la imagen más grande y el autor', () => {
  const html = '<meta property="og:image" content="https://live.staticflickr.com/2737/4235883910_c253037572_b.jpg">{"realname":"Roger W","username":"roger4336"}"https:\\/\\/live.staticflickr.com\\/2737\\/4235883910_aaaaaaaaaa_k.jpg"';
  const d = datosPaginaFlickr(html, '4235883910', '24736216@N07');
  assert.equal(d.imagen, 'https://live.staticflickr.com/2737/4235883910_aaaaaaaaaa_k.jpg');
  assert.equal(d.autor, 'Roger W');
  assert.equal(datosPaginaFlickr('<meta property="og:image" content="https://live.staticflickr.com/1/9_b.jpg">', '9', 'u').imagen, 'https://live.staticflickr.com/1/9_b.jpg');
});
