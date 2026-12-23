// Una sola dirección para la app: xolotli.com. En www.xolotli.com el navegador guarda aparte el idioma, las descargas y los pases,
// así que lo comprado o descargado en una no aparece en la otra. Sin dependencias, para probarlo con node --test.

/** Si la dirección es de www.xolotli.com, devuelve la misma en xolotli.com; si no, null. */
export function direccionSinWww(href) {
  try {
    const u = new URL(String(href));
    if (u.hostname.toLowerCase() !== 'www.xolotli.com') return null;
    u.hostname = 'xolotli.com';
    u.protocol = 'https:';
    return u.href;
  } catch {
    return null;
  }
}
