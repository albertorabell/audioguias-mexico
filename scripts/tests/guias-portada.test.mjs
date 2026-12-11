import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { leerGuiaDestino, direccionDestino } from '../seo-lib.mjs';

const IDIOMAS = ['es', 'en', 'fr', 'pl', 'de', 'pt', 'it'];
const config = JSON.parse(readFileSync(new URL('../../src/config/guias-portada.json', import.meta.url), 'utf8'));

test('portada: cada guía enlaza la página que de verdad existe en cada idioma, con título y detalle', () => {
  for (const [region, guias] of Object.entries(config)) {
    if (region.startsWith('_')) continue;
    for (const g of guias) {
      for (const l of IDIOMAS) {
        const md = readFileSync(new URL(`../../contenido/destinos/${g.carpeta}/${l}.md`, import.meta.url), 'utf8');
        const { meta } = leerGuiaDestino(md);
        assert.equal(g.url[l], direccionDestino(meta, l), `${region}/${g.carpeta}/${l}: la dirección no coincide con la guía`);
        assert.ok(g.titulo[l] && g.titulo[l].length <= 40, `${region}/${g.carpeta}/${l}: falta el título o es muy largo`);
        assert.ok(g.detalle[l], `${region}/${g.carpeta}/${l}: falta el detalle`);
      }
    }
  }
});
