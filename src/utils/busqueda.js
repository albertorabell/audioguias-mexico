// Búsqueda de la pestaña «Buscar»: tolera acentos, variantes de escritura (Pakal/Pacal, Chacmool/Chac Mool),
// una letra equivocada y nombres populares en los 7 idiomas («calendario azteca» → Piedra del Sol).
// Es JavaScript simple para poder probarlo sin compilar.

/** Quita acentos y mayúsculas: «Teotihuacán» → «teotihuacan». */
export const fold = (s) =>
  String(s || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

/** Clave «de oído»: iguala escrituras que suenan parecido (k=c, z=s, v=b, h muda, letras dobles). */
export const clave = (s) =>
  fold(s)
    .replace(/ph/g, 'f')
    .replace(/[kq]/g, 'c')
    .replace(/z/g, 's')
    .replace(/v/g, 'b')
    .replace(/w/g, 'u')
    .replace(/y/g, 'i')
    .replace(/h/g, '')
    .replace(/(.)\1+/g, '$1');

const palabras = (s) => fold(s).split(/[^a-z0-9ñ]+/).filter(Boolean);

/** ¿Difieren en una letra (cambiada, de más o de menos)? */
function distanciaUno(a, b) {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1);
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}

/**
 * ¿El texto de una obra o sala contiene lo que se escribió? Cada palabra buscada debe aparecer: tal cual, «de oído»,
 * pegada o separada («chacmool» / «chac mool») o con una letra equivocada (solo en palabras de 5 letras o más).
 */
export function coincide(texto, busqueda) {
  const q = clave(busqueda).trim();
  if (!q) return true;
  const t = clave(texto);
  const compacto = t.replace(/[^a-z0-9]/g, '');
  const palabrasT = t.split(/[^a-z0-9]+/).filter(Boolean);
  return q
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => t.includes(w) || compacto.includes(w) || (w.length >= 5 && palabrasT.some((p) => distanciaUno(p, w))));
}

/**
 * Nombres populares que llevan a una obra (por parte de su piece_id), en español, inglés, francés, polaco, alemán, portugués e italiano.
 * Se escribe como la gente lo dice; la comparación es «de oído» y sin acentos.
 */
export const ALIAS = [
  { ids: ['piedra_sol'], nombres: ['calendario azteca', 'calendario solar', 'calendario mexica', 'calendario de piedra', 'monolito del sol', 'aztec calendar', 'mexica calendar', 'sun stone', 'stone of the sun', 'calendrier aztèque', 'calendrier solaire', 'pierre du soleil', 'kalendarz aztecki', 'kamień słońca', 'aztekenkalender', 'sonnenstein', 'calendário asteca', 'pedra do sol', 'calendario azteco', 'pietra del sole'] },
  { ids: ['penacho_moctezuma'], nombres: ['penacho', 'tocado de plumas', 'corona de plumas', 'moctezuma', 'montezuma', 'headdress', 'feather crown', 'coiffe de plumes', 'pióropusz', 'federkrone', 'federkopfschmuck', 'cocar de penas', 'copricapo di piume'] },
  { ids: ['pakal'], nombres: ['pakal', 'pacal', 'pakal el grande', 'king pakal', 'rey pakal', 'roi pakal', 'król pakal', 'könig pakal', 'rei pakal', 're pakal'] },
  { ids: ['monolito_tlaloc'], nombres: ['dios de la lluvia', 'rain god', 'dieu de la pluie', 'bóg deszczu', 'regengott', 'deus da chuva', 'dio della pioggia'] },
  { ids: ['cabeza_colosal', 'luchador_olmeca'], nombres: ['cabeza olmeca', 'cabeza gigante', 'olmec head', 'colossal head', 'tête olmèque', 'głowa olmecka', 'olmekenkopf', 'cabeça olmeca', 'testa olmeca'] },
  { ids: ['chacmool'], nombres: ['chac mool', 'chacmool', 'chac-mool'] },
  { ids: ['guerrero_aguila'], nombres: ['caballero aguila', 'guerrero aguila', 'hombre aguila', 'eagle warrior', 'eagle knight', 'eagle man', 'guerrier aigle', 'wojownik orzeł', 'adlerkrieger', 'guerreiro águia', 'guerriero aquila'] },
  { ids: ['coatlicue'], nombres: ['diosa de la tierra', 'earth goddess', 'déesse de la terre', 'bogini ziemi', 'erdgöttin', 'deusa da terra', 'dea della terra'] },
  { ids: ['xochipilli'], nombres: ['principe de las flores', 'flower prince', 'prince des fleurs', 'książę kwiatów', 'blumenprinz', 'príncipe das flores', 'principe dei fiori'] },
];

/**
 * Partes de piece_id a las que lleva lo escrito por un nombre popular. Una palabra suelta de 4 letras o menos no cuenta
 * (para que «sol» no abra todo); de 5 en adelante basta con que el nombre empiece igual («calendar»).
 */
export function idsPorAlias(busqueda) {
  const q = clave(busqueda).trim();
  if (q.length < 4) return [];
  const out = new Set();
  for (const a of ALIAS) {
    for (const nombre of a.nombres) {
      const k = clave(nombre);
      if (q.includes(k) || (q.length >= 5 && k.startsWith(q))) a.ids.forEach((id) => out.add(id));
    }
  }
  return [...out];
}
