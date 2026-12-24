// La pantalla de compra: lo que se muestra y la moneda que se cobra salen de la misma decisión, los paquetes se pueden elegir
// y el texto de «cuándo empieza el pase» dice lo mismo en la compra, en los términos y en el código.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const leer = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
const paywall = leer('src/components/PaywallModal.tsx');
const home = leer('src/components/Home.tsx');
const app = leer('src/App.tsx');
const pieza = leer('src/components/PieceDetail.tsx');
const idiomas = ['src/i18n/groups/paywall.ts', 'src/i18n/pl.ts', 'src/i18n/de.ts', 'src/i18n/pt.ts', 'src/i18n/it.ts'];

test('el cobro siempre manda la moneda que se está viendo (nunca la decide el servidor por su cuenta)', () => {
  assert.match(paywall, /isCombo \? undefined : manualPromo\?\.code, currency, ally\?\.slug/);
  assert.doesNotMatch(paywall, /bothCurrencies \|\| isCombo \?/);
});

test('el precio de la compra sale de una sola decisión: servidor, tabla pública y ficha, en ese orden', () => {
  assert.match(paywall, /const mxnAmount = pricing \? pricing\.prices\.mxn\?\.amount \|\| 0 : entry\?\.mxn \|\| passPriceMxn \|\| 0;/);
  assert.match(paywall, /const priceLine = primaryPrice;/);
});

test('sin respuesta del servidor los paquetes salen de la tabla pública de precios', () => {
  assert.match(paywall, /Object\.entries\(table\?\.combos \|\| \{\}\)/);
  assert.match(paywall, /fetchPriceTable\(\)/);
});

test('«Recuperar mi compra» no depende de que el servidor haya contestado', () => {
  assert.match(paywall, /\(!pricing \|\| pricing\.recovery\)/);
});

test('los paquetes de la portada se pueden tocar y abren la compra con ese paquete al frente', () => {
  assert.match(home, /onSelectCombo\(c\.id, c\.sitios\)/);
  assert.match(app, /handleSelectCombo/);
  assert.match(app, /featuredCombo=\{paywallCombo\}/);
  assert.match(paywall, /Number\(b\.id === featuredCombo\)/);
});

test('leer una parada de pago también empieza el pase (igual que escucharla)', () => {
  assert.match(pieza, /startPassOnRead\(siteId\)/);
  assert.match(pieza, /isFree \|\| !hasPass \|\| textMissing \|\| !siteId/);
});

test('el texto de «cuándo empieza» y el de «2 teléfonos» existen en las 7 lenguas y hablan de escuchar o leer', () => {
  let pendientes = 0;
  let dispositivos = 0;
  for (const f of idiomas) {
    const t = leer(f);
    pendientes += (t.match(/pendingStart: \(d: number\) => `[^`]*`/g) || []).filter((x) => !/primer audio de pago\.`$|first paid audio\.`$/.test(x)).length;
    dispositivos += (t.match(/devices: \(n: number\) => `[^`]*\$\{n\}[^`]*`/g) || []).length;
  }
  assert.equal(pendientes, 7);
  assert.equal(dispositivos, 7);
  assert.doesNotMatch(leer('src/i18n/groups/paywall.ts'), /desde tu primer audio de pago|from your first paid audio|à partir de votre premier audio payant/);
});

test('en la portada, con acceso gratis, el precio tachado lleva «Gratis hoy» en vez de $0', () => {
  assert.doesNotMatch(home, /const cero = /);
  assert.match(home, /t\.gratisHoy/);
  assert.equal((leer('src/i18n/portada.ts').match(/gratisHoy: '/g) || []).length, 7);
});

test('P03 (app): la descarga sin internet pide los audios de pago con d=1 y los guarda con la dirección de siempre', () => {
  const t = leer('src/utils/offlineTourManager.ts');
  assert.match(t, /\/audio\\\/pago\\\//);
  assert.match(t, /d=1/);
  assert.match(t, /cache\.put\(url, response\)/);
});
