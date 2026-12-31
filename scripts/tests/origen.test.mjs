import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { calcularOrigen, nombreDelOrigen, anotarOrigen, origenGuardado } from '../../src/utils/origen.js';
import { guionDeOrigen } from '../seo-lib.mjs';

const de = (x) => calcularOrigen({ host: 'xolotli.com', pathname: '/', ...x });
const memoria = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
};

test('nombreDelOrigen: junta las direcciones de cada medio en un nombre corto', () => {
  for (const [t, n] of [
    ['www.reddit.com', 'reddit'], ['out.reddit.com', 'reddit'], ['com.reddit.frontpage', 'reddit'], ['chatgpt.com', 'chatgpt'], ['chat.openai.com', 'chatgpt'],
    ['gemini.google.com', 'gemini'], ['mail.google.com', 'correo'], ['www.google.com.mx', 'google'], ['l.facebook.com', 'facebook'], ['l.instagram.com', 'instagram'],
    ['t.co', 'x'], ['wa.me', 'whatsapp'], ['blogdeviajes.com', 'blogdeviajes.com'], ['notgoogle.com', 'notgoogle.com'], ['<script>', ''], ['', ''],
  ]) assert.equal(nombreDelOrigen(t), n, t);
});

test('calcularOrigen: etiquetas, enlaces de aliados, páginas externas y aperturas sin pista', () => {
  assert.equal(de({ search: '?utm_source=chatgpt.com' }), 'chatgpt');
  assert.equal(de({ search: '?utm_source=chatgpt.com', referrer: 'https://otra.com/' }), 'chatgpt');
  assert.equal(de({ pathname: '/h/presidente' }), 'aliado-presidente');
  assert.equal(de({ pathname: '/con/we-fly/' }), 'globos-we-fly');
  assert.equal(de({ search: '?c=HOTEL10' }), 'qr'); // el código nunca se guarda
  assert.equal(de({ referrer: 'https://www.reddit.com/' }), 'reddit');
  assert.equal(de({ referrer: 'android-app://com.reddit.frontpage/' }), 'reddit');
  assert.equal(de({ referrer: 'android-app://com.empresa.interna/' }), 'otra-app');
  assert.equal(de({ referrer: 'https://blogdeviajes.com/mexico' }), 'blogdeviajes.com');
  assert.equal(de({ referrer: 'http://192.168.1.20/' }), 'otro-sitio');
  assert.equal(de({ referrer: 'http://intranet.local/' }), 'otro-sitio');
  assert.equal(de({ search: '?fbclid=abc' }), 'facebook-instagram');
  assert.equal(de({}), 'desconocido');
  assert.equal(de({ instalada: true }), 'app-instalada');
});

test('calcularOrigen: pasar de una guía a la app, o regresar de pagar, no dice nada nuevo', () => {
  assert.equal(de({ referrer: 'https://xolotli.com/guias/x/' }), '');
  assert.equal(de({ referrer: 'https://www.xolotli.com/' }), '');
  assert.equal(de({ referrer: 'https://checkout.stripe.com/' }), '');
  assert.equal(de({ search: '?pago=ok&session_id=cs_x' }), '');
});

test('anotarOrigen: queda la primera pista; una apertura sin pista no la borra y caduca a los 30 días', () => {
  globalThis.localStorage = memoria();
  const abrir = (x) => anotarOrigen({ search: '', referrer: '', host: 'xolotli.com', pathname: '/', instalada: false, ...x });
  const ahora = Date.now;
  try {
    abrir({}); // sin pista
    assert.deepEqual(origenGuardado(), { origen: 'desconocido', entrada: '/' });
    abrir({ referrer: 'https://chatgpt.com/', pathname: '/fr/guides/zone-archeologique-de-teotihuacan/' }); // ahora sí se sabe
    const nota = { origen: 'chatgpt', entrada: '/fr/guides/zone-archeologique-de-teotihuacan/' };
    assert.deepEqual(origenGuardado(), nota);
    abrir({ referrer: 'https://xolotli.com/fr/guides/x/', pathname: '/sitio/teotihuacan' });
    abrir({ referrer: 'https://www.google.com/' });
    abrir({});
    assert.deepEqual(origenGuardado(), nota);
    Date.now = () => ahora() + 31 * 86400e3;
    assert.equal(origenGuardado(), null);
  } finally {
    Date.now = ahora;
    delete globalThis.localStorage;
  }
});

test('anotarOrigen: si la guía no alcanzó a anotarlo, la primera página es la guía; sin almacenamiento no truena', () => {
  globalThis.localStorage = memoria();
  anotarOrigen({ search: '', referrer: 'https://xolotli.com/en/guides/x/', host: 'xolotli.com', pathname: '/sitio/mna', instalada: false });
  assert.deepEqual(origenGuardado(), { origen: 'desconocido', entrada: '/en/guides/x/' });
  delete globalThis.localStorage;
  assert.doesNotThrow(() => anotarOrigen({ search: '', referrer: '', host: 'xolotli.com', pathname: '/', instalada: false }));
  assert.equal(origenGuardado(), null);
});

test('las páginas de guía usan el mismo código: el guion suelto anota lo mismo que la app', () => {
  const guion = guionDeOrigen(fs.readFileSync(new URL('../../src/utils/origen.js', import.meta.url), 'utf-8'));
  assert.doesNotMatch(guion, /^\s*(export|import) /m);
  const localStorage = memoria();
  const location = { search: '', hostname: 'xolotli.com', pathname: '/en/guides/teotihuacan-archaeological-zone/' };
  vm.runInNewContext(guion, { window: { location }, document: { referrer: 'https://www.reddit.com/' }, navigator: {}, localStorage, URL, URLSearchParams });
  const nota = JSON.parse(localStorage.getItem('xolo_origen'));
  assert.equal(nota.o, 'reddit');
  assert.equal(nota.e, location.pathname);
});

test('si el navegador pide no ser medido (Global Privacy Control), no se guarda nada', () => {
  const guion = guionDeOrigen(fs.readFileSync(new URL('../../src/utils/origen.js', import.meta.url), 'utf-8'));
  const localStorage = memoria();
  vm.runInNewContext(guion, { window: { location: { search: '', hostname: 'xolotli.com', pathname: '/' } }, document: { referrer: '' }, navigator: { globalPrivacyControl: true }, localStorage, URL, URLSearchParams });
  assert.equal(localStorage.getItem('xolo_origen'), null);
});
