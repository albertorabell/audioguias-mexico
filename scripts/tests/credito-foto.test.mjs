import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { autorDeFoto, enlaceLicencia } from '../../src/utils/licenciaFoto.js';
import { creditoFoto } from '../seo-lib.mjs';
import { PRIVACY } from '../../src/i18n/privacidad.js';

test('licencias: enlaza las Creative Commons y no inventa las demás', () => {
  assert.equal(enlaceLicencia('CC BY-SA 4.0'), 'https://creativecommons.org/licenses/by-sa/4.0/');
  assert.equal(enlaceLicencia('CC BY 2.0'), 'https://creativecommons.org/licenses/by/2.0/');
  assert.equal(enlaceLicencia('CC0'), 'https://creativecommons.org/publicdomain/zero/1.0/');
  assert.equal(enlaceLicencia('Referencia visual'), '');
  assert.equal(enlaceLicencia(undefined), '');
});

test('autor repetido por Wikimedia: sale una vez', () => {
  assert.equal(autorDeFoto('Unknown authorUnknown author'), 'Unknown author');
  assert.equal(autorDeFoto('Daniel Case'), 'Daniel Case');
});

test('crédito de las páginas públicas: autor, original y licencia; vacío sin autor', () => {
  const html = creditoFoto('es', { foto_autor: 'A & B', foto_licencia: 'CC BY 4.0', foto_url: 'https://commons.wikimedia.org/x' });
  assert.equal(html, '<p class="credito">Foto: <a href="https://commons.wikimedia.org/x">A &amp; B</a>, <a href="https://creativecommons.org/licenses/by/4.0/" rel="license">CC BY 4.0</a></p>');
  assert.ok(!creditoFoto('es', { foto_autor: 'X', foto_url: 'javascript:alert(1)' }).includes('href'));
  assert.equal(creditoFoto('es', {}), '');
  assert.equal(creditoFoto('es', null), '');
});

test('aviso de privacidad: los 8 idiomas dicen lo que el servidor hace con la IP', () => {
  assert.equal(Object.keys(PRIVACY).length, 8);
  // El servidor guarda la IP al fallar un código (pagos/src/index.js, failKey): si eso cambia, hay que cambiar el aviso
  assert.match(readFileSync(new URL('../../pagos/src/index.js', import.meta.url), 'utf-8'), /failKey = .*CF-Connecting-IP/);
  for (const [lang, p] of Object.entries(PRIVACY)) assert.match(p.blocks[1][1], /IP.*(hora|hour|heure|godzin|Stunde|1 ora|1時間)/, lang);
});
