// Con qué idioma abre la app para quien llega por primera vez. Sin dependencias, para probarlo con node --test.

/** Buscadores, asistentes y revisores automáticos: no son una persona con un teléfono en inglés. */
const ROBOT = /bot\b|crawl|spider|slurp|lighthouse|inspectiontool|headlesschrome.*prerender|facebookexternalhit/i;

/**
 * @param {readonly string[]} preferidos  navigator.languages, por ejemplo ['en-US', 'es']
 * @param {string} agente                 navigator.userAgent
 * @param {readonly string[]} publicados  idiomas que ofrece la app
 * @returns {string} código de dos letras
 */
export function idiomaDelTelefono(preferidos, agente, publicados) {
  if (ROBOT.test(String(agente || ''))) return 'es';
  const codigos = (preferidos || []).map((x) => String(x || '').slice(0, 2).toLowerCase()).filter(Boolean);
  for (const c of codigos) if (publicados.includes(c)) return c;
  // Un teléfono en japonés o en neerlandés: el inglés le sirve más que el español
  return codigos.length && publicados.includes('en') ? 'en' : 'es';
}
