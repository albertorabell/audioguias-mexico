// Crédito de las fotos: lo usan la ficha de la app (PieceDetail) y las páginas públicas (scripts/seo-lib.mjs).

/**
 * Dirección oficial de una licencia Creative Commons a partir de su nombre («CC BY-SA 4.0», «CC0»). '' si no se reconoce.
 * @param {string} [licencia]
 * @returns {string}
 */
export function enlaceLicencia(licencia) {
  const l = String(licencia || '').trim().toUpperCase();
  if (/^CC0\b/.test(l)) return 'https://creativecommons.org/publicdomain/zero/1.0/';
  const m = l.match(/^CC[ -](BY(?:-SA)?)[ -](\d\.\d)$/);
  return m ? `https://creativecommons.org/licenses/${m[1].toLowerCase()}/${m[2]}/` : '';
}

/**
 * Nombre del autor limpio. Wikimedia a veces lo entrega repetido («Unknown authorUnknown author»).
 * @param {string} [autor]
 * @returns {string}
 */
export function autorDeFoto(autor) {
  return String(autor || '').trim().replace(/^(.{4,})\1$/, '$1');
}
