// Tipo de un fallo de la app, en pocas palabras y sin datos de nadie: nunca se manda el mensaje ni la pila,
// solo una de estas etiquetas (máximo 20 letras, como pide el contador del servidor).

/**
 * - carga_codigo: el teléfono pidió un pedazo de la app que ya no existe (pasa tras publicar una versión nueva)
 * - red: se cortó el internet a medio camino
 * - almacenamiento: el teléfono no dejó guardar (lleno o en modo privado)
 * - propiedad_vacia: se leyó algo que no existía (dato faltante en una hoja o en la respuesta del servidor)
 * - no_es_funcion: se llamó algo que no existe en ese navegador (navegador viejo)
 * - react_<n>: error interno de React con su número
 * - typeerror, referenceerror, rangeerror, syntaxerror u otro: lo demás
 */
export function tipoDeError(error) {
  const nombre = String((error && error.name) || '');
  const msg = String((error && error.message) || '');
  if (/ChunkLoadError|Loading (CSS )?chunk|dynamically imported module|Importing a module script failed|module script|MIME type/i.test(nombre + ' ' + msg)) return 'carga_codigo';
  if (/QuotaExceeded|quota/i.test(nombre + ' ' + msg)) return 'almacenamiento';
  if (/SecurityError|localStorage|sessionStorage|indexedDB/i.test(nombre + ' ' + msg)) return 'almacenamiento';
  if (/Failed to fetch|NetworkError|Load failed|network/i.test(msg)) return 'red';
  const react = msg.match(/Minified React error #(\d+)/);
  if (react) return `react_${react[1]}`.slice(0, 20);
  if (/Cannot read propert(y|ies) of (undefined|null)|(undefined|null) is not an object|Cannot destructure|reading '/i.test(msg)) return 'propiedad_vacia';
  if (/is not a function|is not iterable|is not a constructor/i.test(msg)) return 'no_es_funcion';
  const n = nombre.toLowerCase().replace(/[^a-z0-9_]/g, '');
  if (['typeerror', 'referenceerror', 'rangeerror', 'syntaxerror', 'urierror'].includes(n)) return n;
  return 'otro';
}
