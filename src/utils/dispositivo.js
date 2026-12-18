// Tipo de dispositivo y navegador en categorías generales, para el conteo anónimo (ver analytics.ts).
// sistema = ios | android | escritorio | otro; navegador = safari | chrome | firefox | edge | samsung | webview | otro.

export function clasificarDispositivo(ua, platform = '', touchPoints = 0) {
  const u = String(ua || '');
  // iPadOS 13+ se presenta como Mac, pero tiene pantalla táctil
  const ios = /iPhone|iPad|iPod/i.test(u) || (/Mac/i.test(platform || u) && touchPoints > 1);
  const android = !ios && /Android/i.test(u);
  const so = ios ? 'ios' : android ? 'android' : /Windows|Macintosh|Mac OS X|Linux|CrOS|X11/i.test(u) ? 'escritorio' : 'otro';
  let nav;
  if (/FBAN|FBAV|FB_IAB|Instagram|Line\/|MicroMessenger|; wv\)|Snapchat|TikTok|musical_ly|GSA\//i.test(u)) nav = 'webview';
  else if (/EdgiOS|EdgA|Edg\//i.test(u)) nav = 'edge';
  else if (/SamsungBrowser/i.test(u)) nav = 'samsung';
  else if (/FxiOS|Firefox/i.test(u)) nav = 'firefox';
  else if (/CriOS|Chrome|Chromium/i.test(u)) nav = 'chrome';
  else if (/Safari/i.test(u)) nav = 'safari';
  else nav = ios ? 'webview' : 'otro'; // en iPhone, sin «Safari» en el texto suele ser el navegador interno de otra app
  return { so, nav };
}
