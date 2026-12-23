// Entra a lo publicado como alguien que NUNCA ha usado la app (sin nada guardado) y revisa la puerta de entrada:
// enlaces de las guías en los 7 idiomas, enlaces de hoteles, precio en las guías y en llms.txt, y www.
// Corre solo al final de «Publicar la app en Cloudflare Pages». A mano: node scripts/revisar-visitante-nuevo.mjs [direccion]
// No abre un navegador: solo mira qué contesta el servidor, que es donde estaba la falla de noviembre y diciembre de 2026.

const base = (process.argv[2] || 'https://xolotli.com').replace(/\/$/, '');
const esProduccion = base === 'https://xolotli.com';
const IDIOMAS = ['es', 'en', 'fr', 'pl', 'de', 'pt', 'it'];
const fallas = [];
const avisos = [];

/** Pide la dirección sin seguir redirecciones. Reintenta: Cloudflare tarda unos segundos en publicar en todas partes. */
async function pedir(url, intentos = 4) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, { redirect: 'manual', headers: { 'User-Agent': 'XolotliRevision/1.0' } });
      if (r.status < 500 && r.status !== 404) return r;
      if (i >= intentos) return r;
    } catch (e) {
      if (i >= intentos) return { status: 0, headers: new Headers(), text: async () => '', error: String(e) };
    }
    await new Promise((s) => setTimeout(s, 5000 * i));
  }
}

const pantallas = [...IDIOMAS.map((l) => `/sitio/teotihuacan?idioma=${l}`), '/sitio/mna', '/sitio/mna/mna_01', '/h/demo', '/?idioma=de'];
for (const ruta of pantallas) {
  const r = await pedir(base + ruta);
  if (r.status !== 200) fallas.push(`${ruta} contesta ${r.status}${r.headers.get('location') ? ` y manda a ${r.headers.get('location')}` : ''}; debe contestar 200 y quedarse ahí.`);
  else if (!(await r.text()).includes('id="root"')) fallas.push(`${ruta} no trae la app.`);
}

const llms = await pedir(`${base}/llms.txt`);
const texto = llms.status === 200 ? await llms.text() : '';
if (!texto) fallas.push('/llms.txt no abre.');
else if (texto.includes('Precio hoy: gratis.') && /Acceso completo de 30 días: (MX|US)\$/.test(texto)) fallas.push('/llms.txt dice a la vez que es gratis y que cuesta.');

if (esProduccion) {
  const r = await pedir('https://www.xolotli.com/', 2);
  if (![301, 302, 307, 308].includes(r.status)) avisos.push('www.xolotli.com no redirige a xolotli.com: falta la regla en Cloudflare (Rules → Redirect Rules).');
}

for (const a of avisos) console.log(`::warning title=Visitante nuevo::${a}`);
for (const f of fallas) console.log(`::error title=Visitante nuevo::${f}`);
console.log(`Visitante nuevo en ${base}: ${pantallas.length + 1} direcciones revisadas, ${fallas.length} falla(s), ${avisos.length} aviso(s).`);
process.exitCode = fallas.length ? 1 : 0;
