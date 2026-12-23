# Cómo ve la app quien llega por primera vez

Quien ya abrió Xolotli tiene la app guardada en el teléfono, y con la app guardada casi todo funciona aunque la dirección esté mal
puesta en el servidor. Por eso las fallas de la puerta de entrada no se notan desde un teléfono que ya la usó.

## Qué debe pasar

| Llega con | Debe ver |
|---|---|
| `/sitio/teotihuacan?idioma=en` (botón de una guía) | Teotihuacán, en inglés |
| `/?idioma=de` (portada en alemán) | La portada, en alemán |
| `/` con el teléfono en francés | La portada, en francés |
| `/` con el teléfono en un idioma que no tenemos | La portada, en inglés |
| `/h/<hotel>` | La portada, con el descuento del hotel guardado |
| `/?pase=ABCD-1234` (QR del segundo teléfono) | El pase activado |

## La revisión automática

`scripts/revisar-visitante-nuevo.mjs` entra a lo recién publicado sin nada guardado y revisa esas direcciones, el precio en
`llms.txt` y que `www` redirija. Corre sola al final de «Publicar la app en Cloudflare Pages». Si algo falla, la corrida sale en rojo.
A mano: `node scripts/revisar-visitante-nuevo.mjs https://xolotli.com`.

`scripts/tests/visitante-nuevo.test.mjs` cuida lo mismo en el código, antes de publicar.

## Probarlo en un teléfono

Abre el enlace en una pestaña de incógnito (Chrome) o privada (Safari). Es lo más parecido a un teléfono que nunca ha entrado.

## La regla de www (se pone una sola vez, en Cloudflare)

Cloudflare Pages ignora las reglas con dominio en `public/_redirects`. La redirección de `www.xolotli.com` a `xolotli.com` va en el
panel de Cloudflare, dentro del dominio `xolotli.com`, en **Rules → Redirect Rules**:

- Cuando la dirección coincida con (wildcard): `https://www.xolotli.com/*`
- Mandar a: `https://xolotli.com/${1}`
- Código: 301, conservando los parámetros de la dirección (*Preserve query string*)

Referencia: https://developers.cloudflare.com/rules/url-forwarding/examples/redirect-www-to-root/

Mientras no exista, la app pasa sola a `xolotli.com` al abrir (`src/utils/dominio.js`); las páginas de guías no.
