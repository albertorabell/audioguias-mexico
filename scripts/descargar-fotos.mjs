// Descarga las fotos de un sitio desde Wikimedia Commons o desde Flickr, según las columnas foto_url / image_filename
// de la pestaña PIEZAS del Google Sheet. Revisa la licencia en la página de la foto ANTES de bajar nada.
// Uso: node scripts/descargar-fotos.mjs --sitio centro_historico [--plan] [--forzar]
// Solo se aceptan: dominio público, CC0, CC BY y CC BY-SA (nunca NC ni ND).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { cargarSitios } from './sitios-lib.mjs';
import { leerPestana } from './google-sheets-lib.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DESTINO = path.join(RAIZ, 'public', 'images', 'pieces');
// El repo es público: el contacto de la persona NO va en el código. Si Wikimedia lo pide, se pone en FOTOS_CONTACTO.
const UA = `AudioguiasMexico/1.0 (https://github.com/albertorabell/audioguias-mexico${process.env.FOTOS_CONTACTO ? `; ${process.env.FOTOS_CONTACTO}` : ''})`;
const ANCHO_MAX = 1280;

/** Título "File:..." a partir de la URL de la página del archivo en Commons. */
export function tituloDeUrl(url) {
  const m = String(url || '').trim().match(/commons\.wikimedia\.org\/wiki\/(File:[^?#]+)/i);
  if (!m) return null;
  try { return decodeURIComponent(m[1]).replace(/_/g, ' '); } catch { return null; }
}

/** true si la licencia (nombre corto de Commons) es una de las permitidas. */
export function licenciaPermitida(nombre) {
  const s = String(nombre || '').trim();
  if (!s) return false;
  if (/\b(NC|ND)\b/i.test(s)) return false;
  return /^(CC0|Public domain|PD\b|CC BY(-SA)?\b)/i.test(s) || /^(Dominio p)/i.test(s);
}

async function pedir(url, opciones = {}) {
  let ultimo;
  for (let i = 1; i <= 5; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(60000), ...opciones });
      if (r.status === 429 || r.status >= 500) throw new Error(`HTTP ${r.status}`);
      return r;
    } catch (e) {
      ultimo = e;
      await new Promise((ok) => setTimeout(ok, 2000 * i));
    }
  }
  throw ultimo;
}

/** Datos de una foto de Flickr a partir de su dirección (…/photos/<usuario>/<número>/…), o null. */
export function flickrDeUrl(url) {
  const m = String(url || '').trim().match(/^https?:\/\/(?:www\.)?flickr\.com\/photos\/([^/?#]+)\/(\d{5,})/i);
  return m ? { usuario: m[1], id: m[2], pagina: `https://www.flickr.com/photos/${m[1]}/${m[2]}/` } : null;
}

const LICENCIAS_FLICKR = {
  1: 'CC BY-NC-SA 2.0', 2: 'CC BY-NC 2.0', 3: 'CC BY-NC-ND 2.0', 4: 'CC BY 2.0', 5: 'CC BY-SA 2.0', 6: 'CC BY-ND 2.0',
  7: 'No known copyright restrictions', 8: 'US Government Work', 9: 'CC0', 10: 'Public domain',
  11: 'CC BY 4.0', 12: 'CC BY-SA 4.0', 13: 'CC BY-NC 4.0', 14: 'CC0', 15: 'Public domain', 16: 'CC BY-NC-SA 4.0',
};

/** Nombre corto de la licencia (mismo estilo que Commons) leído del HTML de la página de Flickr, o ''. */
export function licenciaDeFlickr(html) {
  const h = String(html || '');
  const m = h.match(/creativecommons\.org\/(licenses|publicdomain)\/([a-z-]+)\/?([0-9.]*)/i);
  if (m) {
    const tipo = m[2].toLowerCase();
    if (tipo === 'zero') return 'CC0';
    if (tipo === 'mark') return 'Public domain';
    return `CC ${tipo.toUpperCase()}${m[3] ? ` ${m[3].replace(/\.$/, '')}` : ''}`;
  }
  const n = h.match(/"license"\s*:\s*"?(\d{1,2})"?/);
  return n ? LICENCIAS_FLICKR[Number(n[1])] || '' : '';
}

/** Autor y dirección de la imagen más grande que aparece en la página de Flickr. */
export function datosPaginaFlickr(html, id, usuario) {
  const h = String(html || '').replace(/\\\//g, '/');
  const orden = ['o', 'k', 'h', 'b', 'c'];
  const re = new RegExp(`https://live\\.staticflickr\\.com/\\d+/${id}_[0-9a-f]+(?:_([a-z0-9]))?\\.jpg`, 'gi');
  const halladas = [...new Set(h.match(re) || [])];
  const peso = (u) => { const t = (u.match(/_([a-z0-9])\.jpg$/i) || [])[1]; const i = t ? orden.indexOf(t.toLowerCase()) : -1; return i < 0 ? 99 : i; };
  halladas.sort((a, b) => peso(a) - peso(b));
  const og = (h.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)/i) || [])[1];
  const real = (h.match(/"realname"\s*:\s*"([^"]+)"/) || [])[1];
  const nombre = (h.match(/"username"\s*:\s*"([^"]+)"/) || [])[1];
  const autor = (real || nombre || usuario || '').replace(/\\u([0-9a-f]{4})/gi, (_, x) => String.fromCharCode(parseInt(x, 16))).trim();
  return { imagen: halladas[0] || og || '', autor };
}

async function infoFlickr(f) {
  const r = await pedir(f.pagina);
  if (!r.ok) return null;
  const html = await r.text();
  const { imagen, autor } = datosPaginaFlickr(html, f.id, f.usuario);
  if (!imagen) return null;
  return { url: imagen, miniatura: imagen, ancho: 0, alto: 0, mime: 'image/jpeg', licencia: licenciaDeFlickr(html), autor };
}

async function infoCommons(titulo) {
  const u = new URL('https://commons.wikimedia.org/w/api.php');
  u.search = new URLSearchParams({
    action: 'query', format: 'json', titles: titulo, prop: 'imageinfo',
    iiprop: 'url|size|mime|extmetadata', iiurlwidth: String(ANCHO_MAX), redirects: '1',
  }).toString();
  const r = await pedir(u);
  const j = await r.json();
  const pagina = Object.values(j?.query?.pages || {})[0];
  const ii = pagina?.imageinfo?.[0];
  if (!ii) return null;
  const meta = ii.extmetadata || {};
  const limpio = (x) => String(x?.value || '').replace(/<[^>]+>/g, '').trim();
  return {
    url: ii.url, miniatura: ii.thumburl || ii.url, ancho: ii.width, alto: ii.height, mime: ii.mime,
    licencia: limpio(meta.LicenseShortName), autor: limpio(meta.Artist),
  };
}

async function main() {
  const args = process.argv.slice(2);
  const i = args.indexOf('--sitio');
  const sitioId = i >= 0 ? args[i + 1] : '';
  const plan = args.includes('--plan');
  const forzar = args.includes('--forzar');
  if (!sitioId) throw new Error('Falta --sitio <id> (el de la hoja CONTROL).');
  const sitio = (await cargarSitios({ estricto: true })).find((s) => s.site_id === sitioId);
  if (!sitio?.sheet_id) throw new Error(`El sitio "${sitioId}" no existe en CONTROL o no tiene hoja.`);
  const filas = await leerPestana(sitio.sheet_id, 'PIEZAS');
  const [cab, ...datos] = filas;
  const col = (n) => cab.indexOf(n);
  const c = { id: col('piece_id'), img: col('image_filename'), url: col('foto_url'), lic: col('foto_licencia'), aut: col('foto_autor') };
  if (Object.values(c).some((x) => x < 0)) throw new Error('Faltan columnas en PIEZAS (piece_id, image_filename, foto_url, foto_licencia, foto_autor).');

  fs.mkdirSync(DESTINO, { recursive: true });
  const sharp = plan ? null : (await import('sharp')).default;
  let ok = 0, saltadas = 0, mal = 0, sinFoto = 0;
  const datosFotos = [];
  for (const f of datos) {
    const id = (f[c.id] || '').trim();
    if (!id) continue;
    const img = (f[c.img] || '').trim();
    const titulo = tituloDeUrl(f[c.url]);
    const flickr = flickrDeUrl(f[c.url]);
    if (!img && !f[c.url]) { sinFoto++; console.log(`::notice::${id}: sin foto asignada`); continue; }
    if (!img || (!titulo && !flickr)) { mal++; console.log(`::warning::${id}: foto_url no es una página de archivo de Commons ni de Flickr (${f[c.url] || 'vacía'})`); continue; }
    const destino = path.join(DESTINO, path.basename(img));
    if (fs.existsSync(destino) && !forzar) { saltadas++; continue; }
    try {
      const origen = titulo || flickr.pagina;
      const info = titulo ? await infoCommons(titulo) : await infoFlickr(flickr);
      if (!info) { mal++; console.log(`::warning::${id}: no se encontró ${origen}`); continue; }
      if (!licenciaPermitida(info.licencia)) { mal++; console.log(`::error::${id}: licencia NO permitida: "${info.licencia}" (${origen}). No se descarga.`); continue; }
      if (!/^image\/(jpeg|png|webp|tiff)/.test(info.mime || '')) { mal++; console.log(`::warning::${id}: tipo de archivo raro (${info.mime})`); continue; }
      if (info.ancho && info.ancho < 800) console.log(`::warning::${id}: la foto es chica (${info.ancho}x${info.alto})`);
      const hoja = String(f[c.lic] || '').trim();
      if (hoja && hoja.replace(/\s+/g, '').toLowerCase() !== info.licencia.replace(/\s+/g, '').toLowerCase()) {
        console.log(`::warning::${id}: la hoja dice licencia "${hoja}" pero Commons dice "${info.licencia}". Corrige la hoja.`);
      }
      datosFotos.push({ piece_id: id, image_filename: path.basename(img), foto_url: f[c.url], foto_autor: info.autor, foto_licencia: info.licencia, ancho: info.ancho, alto: info.alto });
      if (plan) { ok++; console.log(`${id}: OK ${info.licencia} ${info.ancho ? `${info.ancho}x${info.alto}` : '(el tamaño se ve al bajar)'} ← ${origen}`); continue; }
      const r = await pedir(info.miniatura);
      if (!r.ok) { mal++; console.log(`::warning::${id}: no se pudo bajar (HTTP ${r.status})`); continue; }
      const buf = Buffer.from(await r.arrayBuffer());
      if (!info.ancho) {
        const meta = await sharp(buf).metadata();
        info.ancho = meta.width || 0; info.alto = meta.height || 0;
        if (Math.max(info.ancho, info.alto) < 1000) { datosFotos.pop(); mal++; console.log(`::error::${id}: la foto de Flickr mide ${info.ancho}x${info.alto}, menos de 1,000 píxeles. No se guarda.`); continue; }
        const ult = datosFotos[datosFotos.length - 1]; ult.ancho = info.ancho; ult.alto = info.alto;
      }
      await sharp(buf).rotate().resize({ width: ANCHO_MAX, height: 2300, fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toFile(destino);
      ok++;
      console.log(`${id}: guardada ${path.basename(destino)} (${info.licencia})`);
      await new Promise((r2) => setTimeout(r2, 400));
    } catch (e) {
      mal++; console.log(`::warning::${id}: error ${e.message}`);
    }
  }
  if (datosFotos.length) {
    const dirDatos = path.join(RAIZ, 'datos-fotos');
    fs.mkdirSync(dirDatos, { recursive: true });
    const archivo = path.join(dirDatos, `${sitioId}.json`);
    let previos = [];
    try { previos = JSON.parse(fs.readFileSync(archivo, 'utf8')); } catch { /* primera vez */ }
    const nuevos = new Set(datosFotos.map((d) => d.piece_id));
    fs.writeFileSync(archivo, JSON.stringify([...previos.filter((d) => !nuevos.has(d.piece_id)), ...datosFotos], null, 1));
  }
  console.log(`::notice::Fotos de ${sitioId}: ${ok} ${plan ? 'revisadas' : 'descargadas'}, ${saltadas} ya existían, ${sinFoto} sin foto, ${mal} con problema.`);
  if (mal) process.exitCode = 0; // los problemas se leen en las anotaciones; no frenan el resto
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  main().catch((e) => { console.error(`::error::${e.message}`); process.exit(1); });
}
