// Publica los códigos de acceso de la hoja CODIGOS (CONTROL) en el servidor de pagos.
// Uso:  PAGOS_API_URL=... CODES_KEY=... GOOGLE_SERVICE_ACCOUNT_JSON=... node scripts/publicar-codigos.mjs
// También publica la hoja ALIADOS (hoteles, Airbnb, tours): slug, nombre, descuento (%), comision (%), activo (NO lo apaga), nota,
// y opcionales: bienvenida, bienvenida_en, sitios, logo y correo (avisos de venta y resumen mensual). Ver docs/ALIADOS.md.
// Columnas de CODIGOS: codigo, sitio (id del sitio, o «todos»), horas (vacío = las del pase), usos (vacío = sin límite),
// vence (AAAA-MM-DD, vacío = no vence), activo (NO apaga el código), nota (solo para ti).
import { leerPestana } from './google-sheets-lib.mjs';
import { CONTROL_ID } from './sitios-lib.mjs';

/** Filas de la hoja → códigos listos para enviar. Ignora filas vacías y las que no tienen código o sitio. */
export function leerCodigos(filas) {
  if (!Array.isArray(filas) || filas.length < 2) return { codes: [], avisos: [] };
  const cab = filas[0].map((x) => String(x).trim().toLowerCase());
  const codes = [];
  const avisos = [];
  const vistos = new Set();
  filas.slice(1).forEach((fila, i) => {
    const o = Object.fromEntries(cab.map((k, j) => [k, String(fila[j] ?? '').trim()]));
    if (!o.codigo && !o.sitio) return;
    const code = o.codigo.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!/^[A-Z0-9]{4,24}$/.test(code)) { avisos.push(`Fila ${i + 2}: el código «${o.codigo}» debe tener de 4 a 24 letras o números.`); return; }
    if (!o.sitio) { avisos.push(`Fila ${i + 2}: el código ${code} no dice a qué sitio da acceso (o «todos»).`); return; }
    if (vistos.has(code)) { avisos.push(`Fila ${i + 2}: el código ${code} está repetido; se usa la primera fila.`); return; }
    vistos.add(code);
    if (o.vence && !/^\d{4}-\d{2}-\d{2}$/.test(o.vence)) avisos.push(`Fila ${i + 2}: «vence» debe escribirse AAAA-MM-DD (ejemplo 2026-12-31); se ignoró.`);
    codes.push({
      code,
      site: o.sitio.toLowerCase(),
      ...(o.horas ? { hours: Number(o.horas.replace(',', '.')) } : {}),
      ...(o.usos ? { uses: Number(o.usos) } : {}),
      ...(/^\d{4}-\d{2}-\d{2}$/.test(o.vence) ? { expires: o.vence } : {}),
      ...(/^(no|n)$/i.test(o.activo) ? { active: false } : {}),
    });
  });
  return { codes, avisos };
}

/** Filas de la hoja ALIADOS → aliados listos para enviar. descuento y comision son porcentajes (15 o 15%). */
export function leerAliados(filas) {
  if (!Array.isArray(filas) || filas.length < 2) return { aliados: [], avisos: [] };
  const cab = filas[0].map((x) => String(x).trim().toLowerCase());
  const aliados = [];
  const avisos = [];
  const vistos = new Set();
  const pct = (v) => Number(String(v).replace('%', '').replace(',', '.').trim());
  filas.slice(1).forEach((fila, i) => {
    const o = Object.fromEntries(cab.map((k, j) => [k, String(fila[j] ?? '').trim()]));
    if (!o.slug && !o.nombre) return;
    const slug = o.slug.toLowerCase().replace(/\s+/g, '-');
    if (!/^[a-z0-9_-]{2,20}$/.test(slug)) { avisos.push(`Fila ${i + 2}: el slug «${o.slug}» debe tener de 2 a 20 letras minúsculas, números, «-» o «_» (sin acentos ni espacios).`); return; }
    if (vistos.has(slug)) { avisos.push(`Fila ${i + 2}: el slug ${slug} está repetido; se usa la primera fila.`); return; }
    const off = o.descuento === '' ? 0 : pct(o.descuento);
    const com = o.comision === '' ? 0 : pct(o.comision);
    if (!(off >= 0 && off <= 90)) { avisos.push(`Fila ${i + 2}: el descuento de ${slug} debe estar entre 0 y 90.`); return; }
    if (!(com >= 0 && com <= 50)) { avisos.push(`Fila ${i + 2}: la comisión de ${slug} debe estar entre 0 y 50.`); return; }
    vistos.add(slug);
    aliados.push({ slug, nombre: o.nombre || slug, off, com, active: !/^(no|n)$/i.test(o.activo), ...extrasAliado(o, slug, i + 2, avisos) });
  });
  return { aliados, avisos };
}

/**
 * Columnas opcionales de ALIADOS: su página de bienvenida (xolotli.com/h/<slug>) y su correo de avisos:
 * bienvenida (español), bienvenida_en (inglés; los demás idiomas la usan), sitios (ids de CONTROL separados por coma,
 * máximo 4, se muestran primero), correo (aviso de cada venta y resumen del mes) y logo (archivo dentro de public/aliados/, por ejemplo casa-pepe.png, o una dirección https).
 * Lo vacío no se manda; lo mal escrito se avisa y se ignora sin tirar la fila.
 */
export function extrasAliado(o, slug, fila, avisos) {
  const extra = {};
  for (const [col, clave] of [['bienvenida', 'saludo'], ['bienvenida_en', 'saludo_en']]) {
    const v = String(o[col] || '').replace(/\s+/g, ' ').trim();
    if (!v) continue;
    if (v.length > 200) avisos.push(`Fila ${fila}: la ${col} de ${slug} pasa de 200 letras; se recortó.`);
    extra[clave] = v.slice(0, 200);
  }
  if (o.sitios) {
    const ids = String(o.sitios).toLowerCase().split(/[\s,;]+/).filter(Boolean);
    const buenos = [...new Set(ids.filter((s) => /^[a-z0-9_]{2,40}$/.test(s)))];
    if (buenos.length !== ids.length) avisos.push(`Fila ${fila}: en «sitios» de ${slug} hay ids que no se entienden (usa los de CONTROL, como mna o teotihuacan).`);
    if (buenos.length > 4) avisos.push(`Fila ${fila}: ${slug} tiene más de 4 sitios; se usan los primeros 4.`);
    if (buenos.length) extra.sitios = buenos.slice(0, 4);
  }
  if (o.correo) {
    const c = String(o.correo).trim().toLowerCase();
    if (/^[^\s@<>"]{1,64}@[^\s@<>"]{1,200}\.[^\s@<>"]{2,20}$/.test(c)) extra.correo = c;
    else avisos.push(`Fila ${fila}: el correo de ${slug} no parece un correo; no se le mandarán avisos de venta.`);
  }
  if (o.logo) {
    const v = String(o.logo).trim();
    if (/^https:\/\/[^\s"'<>]{4,300}$/i.test(v)) extra.logo = v;
    else if (/^[a-z0-9_-]{2,60}\.(png|jpe?g|webp|svg)$/i.test(v)) extra.logo = `/aliados/${v.toLowerCase()}`;
    else avisos.push(`Fila ${fila}: el logo de ${slug} debe ser un archivo de public/aliados (ejemplo casa-pepe.png) o una dirección https; se ignoró.`);
  }
  return extra;
}

async function main() {
  const base = String(process.env.PAGOS_API_URL || '').replace(/\/+$/, '');
  const key = process.env.CODES_KEY;
  if (!base || !key) {
    console.error('Faltan PAGOS_API_URL (variable) o CODES_KEY (secreto) en GitHub.');
    process.exit(1);
  }
  const { codes, avisos } = leerCodigos(await leerPestana(CONTROL_ID, 'CODIGOS'));
  for (const a of avisos) console.warn(`::warning title=CODIGOS::${a}`);
  await publicarAliados(base, key);
  if (!codes.length) {
    console.log('La hoja CODIGOS no tiene códigos que publicar.');
    return;
  }
  const res = await fetch(`${base}/admin/codigos`, { method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ codes }) });
  const out = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error(`El servidor respondió ${res.status} (${out.error || 'sin detalle'}). ¿Está bien CODES_KEY y ya publicaste el servidor?`);
    process.exit(1);
  }
  console.log(`Códigos publicados: ${out.saved} · apagados: ${out.removed}${out.rejected?.length ? ` · rechazados (sitio que no existe o código mal escrito): ${out.rejected.join(', ')}` : ''}.`);
  if (out.rejected?.length) process.exitCode = 1;
}

async function publicarAliados(base, key) {
  let filas;
  try {
    filas = await leerPestana(CONTROL_ID, 'ALIADOS');
  } catch {
    console.log('No hay pestaña ALIADOS en CONTROL; no se publican aliados.');
    return;
  }
  const { aliados, avisos } = leerAliados(filas);
  for (const a of avisos) console.warn(`::warning title=ALIADOS::${a}`);
  const res = await fetch(`${base}/admin/aliados`, { method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ aliados }) });
  const out = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error(`Aliados: el servidor respondió ${res.status} (${out.error || 'sin detalle'}). ¿Ya publicaste el servidor de pagos con la versión nueva?`);
    process.exitCode = 1;
    return;
  }
  console.log(`Aliados publicados: ${out.saved} · quitados: ${out.removed}${out.rejected?.length ? ` · rechazados: ${out.rejected.join(', ')}` : ''}.`);
}

import { pathToFileURL } from 'node:url';
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => {
    console.error(e && e.message ? e.message : e);
    process.exit(1);
  });
}
