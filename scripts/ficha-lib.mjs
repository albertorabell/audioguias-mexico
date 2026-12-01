// «Prepara tu visita»: datos prácticos estructurados de cada sitio, desde 4 pestañas de CONTROL.
//   FICHA     una fila por sitio: lat, lng, direccion, tiempo_min, tiempo_max (minutos), mejor_hora, tarjeta, paqueteria, compra_url
//   HORARIOS  siete filas por sitio (una por día): dia, cerrado, abre, cierra, ultimo, nota
//   ENTRADAS  una fila por tipo de visitante: tipo, precio_mxn, domingo_gratis, nota
//   PLAN_B    alternativas cercanas: orden, tipo (audioguia | lugar), destino_site_id, nombre, lat, lng, nota
// Todas llevan site_id, verificado_el (AAAA-MM-DD) y fuente. Los textos libres admiten _en, _fr, _pl, _de, _pt, _it.
// La validación NO publica nada si hay errores (el sync se detiene) y escribe el reporte en español.

export const IDIOMAS = ['en', 'fr', 'pl', 'de', 'pt', 'it'];
export const DIAS_ORDEN = ['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom'];
export const TIPOS_ENTRADA = ['nacional', 'extranjero', 'residente', 'estudiante', 'nino', 'gratis'];
export const DOMINGO = ['no', 'nacional', 'residente', 'todos'];
export const TARJETA = ['si', 'no', 'parcial'];
export const MEJOR_HORA = ['manana', 'tarde', 'cualquiera'];
export const DIAS_CADUCA = 90;

const BBOX = { latMin: 14, latMax: 33.5, lngMin: -119, lngMax: -86 }; // México
const HHMM = /^([01]?\d|2[0-3]):[0-5]\d$/;
const FECHA = /^(\d{4})-(\d{2})-(\d{2})$/;
const num = (v) => {
  const s = String(v ?? '').trim().replace(',', '.');
  if (s === '') return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
};
const min = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
const norm = (v) => String(v ?? '').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Filas (arreglo de arreglos con encabezado) → objetos con claves en minúscula y el número de fila de la hoja. */
export function filasAObjetos(filas) {
  if (!Array.isArray(filas) || filas.length < 2) return [];
  const cab = filas[0].map((x) => String(x).trim().toLowerCase());
  return filas.slice(1).map((f, i) => ({ ...Object.fromEntries(cab.map((k, j) => [k, String(f[j] ?? '').trim()])), _fila: i + 2 }))
    .filter((o) => Object.entries(o).some(([k, v]) => k !== '_fila' && v !== ''));
}

const textoTraducido = (o, base) => {
  const out = {};
  if (o[base]) out[base] = o[base];
  for (const l of IDIOMAS) if (o[`${base}_${l}`]) out[`${base}_${l}`] = o[`${base}_${l}`];
  return out;
};

/**
 * @param {{site_id:string, publicar?:string}[]} sitios  lista de SITIOS de CONTROL
 * @param {{FICHA?:any[], HORARIOS?:any[], ENTRADAS?:any[], PLAN_B?:any[]}} tablas  filas ya convertidas con filasAObjetos
 * @param {Date} ahora
 * @returns {{visitas: Record<string, any>, errores: string[], avisos: string[]}}
 */
export function construirFichas(sitios, tablas, ahora = new Date()) {
  const errores = [];
  const avisos = [];
  const ids = new Set(sitios.map((s) => s.site_id));
  const sitioPorId = new Map(sitios.map((s) => [s.site_id, s]));
  const err = (tab, o, msg) => errores.push(`${tab}, fila ${o._fila}: ${msg}`);
  const fechas = {};
  const visitas = {};
  const de = (id) => (visitas[id] ||= {});

  const revisaFecha = (tab, o) => {
    const id = o.site_id;
    if (!o.verificado_el) { avisos.push(`${tab}, fila ${o._fila} (${id}): falta verificado_el; la ficha no muestra de cuándo es el dato.`); return; }
    const m = FECHA.exec(o.verificado_el);
    const t = m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN;
    if (!m || Number.isNaN(t) || new Date(t).getUTCMonth() !== +m[2] - 1) { err(tab, o, `verificado_el "${o.verificado_el}" no es una fecha AAAA-MM-DD.`); return; }
    if (t > ahora.getTime() + 86400000) { err(tab, o, `verificado_el "${o.verificado_el}" está en el futuro.`); return; }
    (fechas[id] ||= []).push(o.verificado_el);
    if ((ahora.getTime() - t) / 86400000 > DIAS_CADUCA) avisos.push(`${tab}, fila ${o._fila} (${id}): verificado_el ${o.verificado_el} tiene más de ${DIAS_CADUCA} días; conviene revisarlo.`);
    if (!o.fuente) avisos.push(`${tab}, fila ${o._fila} (${id}): falta la fuente.`);
  };
  const revisaSitio = (tab, o) => {
    if (!o.site_id) { err(tab, o, 'falta site_id.'); return false; }
    if (!ids.has(o.site_id)) { err(tab, o, `el site_id "${o.site_id}" no existe en SITIOS.`); return false; }
    return true;
  };
  const revisaCoord = (tab, o, lat, lng, obligatorias) => {
    const vacias = lat === null && lng === null;
    if (vacias && !obligatorias) return null;
    if (lat === null || lng === null) { err(tab, o, 'lat y lng van juntas (una sola no sirve).'); return null; }
    if (Number.isNaN(lat) || Number.isNaN(lng)) { err(tab, o, 'lat y lng deben ser números (con punto decimal, por ejemplo 19.4260 y -99.1860).'); return null; }
    if (lat < BBOX.latMin || lat > BBOX.latMax || lng < BBOX.lngMin || lng > BBOX.lngMax) {
      err(tab, o, `las coordenadas ${lat}, ${lng} no están en México. ¿Están invertidas o falta el signo menos de lng?`);
      return null;
    }
    return { lat, lng };
  };

  // ---- FICHA
  const vistoFicha = new Set();
  for (const o of tablas.FICHA || []) {
    if (!revisaSitio('FICHA', o)) continue;
    if (vistoFicha.has(o.site_id)) { err('FICHA', o, `el sitio ${o.site_id} aparece más de una vez.`); continue; }
    vistoFicha.add(o.site_id);
    const v = de(o.site_id);
    // Con dirección, las coordenadas son opcionales (Maps busca por dirección); sin dirección hacen falta
    const c = revisaCoord('FICHA', o, num(o.lat), num(o.lng), !o.direccion);
    if (c) Object.assign(v, c);
    if (o.direccion) v.address = o.direccion;
    const tmin = num(o.tiempo_min);
    const tmax = num(o.tiempo_max);
    if (tmin !== null || tmax !== null) {
      if (tmin === null || tmax === null || Number.isNaN(tmin) || Number.isNaN(tmax) || tmin <= 0 || tmax < tmin || tmax > 720) err('FICHA', o, 'tiempo_min y tiempo_max son minutos (por ejemplo 60 y 180), el máximo no puede ser menor que el mínimo.');
      else v.duration = { min: tmin, max: tmax };
    }
    if (o.mejor_hora) {
      const x = norm(o.mejor_hora);
      if (!MEJOR_HORA.includes(x)) err('FICHA', o, `mejor_hora "${o.mejor_hora}" no es válida. Usa: ${MEJOR_HORA.join(', ')}.`); else v.best_time = x;
    }
    for (const [col, clave] of [['tarjeta', 'card'], ['paqueteria', 'cloakroom']]) {
      if (!o[col]) continue;
      const x = norm(o[col]);
      if (!TARJETA.includes(x)) err('FICHA', o, `${col} "${o[col]}" no es válida. Usa: ${TARJETA.join(', ')}.`); else v[clave] = x;
    }
    if (o.compra_url) {
      if (!/^https:\/\//i.test(o.compra_url)) err('FICHA', o, 'compra_url debe empezar con https://.'); else v.buy_url = o.compra_url;
    }
    if (o.zona_horaria) {
      try { new Intl.DateTimeFormat('en-US', { timeZone: o.zona_horaria }); v.tz = o.zona_horaria; } catch { err('FICHA', o, `zona_horaria "${o.zona_horaria}" no existe (ejemplo: America/Mexico_City).`); }
    }
    revisaFecha('FICHA', o);
  }

  // ---- HORARIOS
  const porSitioH = {};
  for (const o of tablas.HORARIOS || []) {
    if (!revisaSitio('HORARIOS', o)) continue;
    const dia = norm(o.dia).slice(0, 3).replace('mié', 'mie');
    if (!DIAS_ORDEN.includes(dia)) { err('HORARIOS', o, `dia "${o.dia}" no es válido. Usa: ${DIAS_ORDEN.join(', ')}.`); continue; }
    const mapa = (porSitioH[o.site_id] ||= {});
    if (dia in mapa) { err('HORARIOS', o, `el día ${dia} de ${o.site_id} aparece más de una vez.`); continue; }
    revisaFecha('HORARIOS', o);
    if (norm(o.cerrado) === 'si') {
      if (o.abre || o.cierra) err('HORARIOS', o, `${dia} está marcado cerrado pero también trae abre/cierra. Deja uno solo.`);
      mapa[dia] = null;
    } else {
      if (!HHMM.test(o.abre || '') || !HHMM.test(o.cierra || '')) { err('HORARIOS', o, `${dia}: abre y cierra deben ser horas 24 h como 09:00 y 17:00 (o pon cerrado = SI).`); continue; }
      if (min(o.cierra) <= min(o.abre)) { err('HORARIOS', o, `${dia}: cierra (${o.cierra}) debe ser después de abre (${o.abre}).`); continue; }
      const h = { open: o.abre, close: o.cierra };
      if (o.ultimo) {
        if (!HHMM.test(o.ultimo) || min(o.ultimo) < min(o.abre) || min(o.ultimo) > min(o.cierra)) { err('HORARIOS', o, `${dia}: ultimo "${o.ultimo}" debe ser una hora entre abre y cierra.`); continue; }
        h.last = o.ultimo;
      }
      Object.assign(h, textoTraducido(o, 'nota'));
      mapa[dia] = h;
    }
  }
  for (const [id, mapa] of Object.entries(porSitioH)) {
    const faltan = DIAS_ORDEN.filter((d) => !(d in mapa));
    if (faltan.length) errores.push(`HORARIOS (${id}): faltan los días ${faltan.join(', ')}. Cada sitio necesita los siete (los cerrados con cerrado = SI).`);
    else de(id).hours = mapa;
  }

  // ---- ENTRADAS
  const vistoE = new Set();
  for (const o of tablas.ENTRADAS || []) {
    if (!revisaSitio('ENTRADAS', o)) continue;
    const tipo = norm(o.tipo);
    if (!TIPOS_ENTRADA.includes(tipo)) { err('ENTRADAS', o, `tipo "${o.tipo}" no es válido. Usa: ${TIPOS_ENTRADA.join(', ')}.`); continue; }
    const clave = `${o.site_id}|${tipo}`;
    if (vistoE.has(clave)) { err('ENTRADAS', o, `${o.site_id} ya tiene una fila de tipo ${tipo}.`); continue; }
    vistoE.add(clave);
    const precio = tipo === 'gratis' && o.precio_mxn === '' ? 0 : num(o.precio_mxn);
    if (precio === null || Number.isNaN(precio) || precio < 0 || precio > 5000) { err('ENTRADAS', o, `precio_mxn "${o.precio_mxn}" no es un número entre 0 y 5000.`); continue; }
    const dom = o.domingo_gratis ? norm(o.domingo_gratis) : 'no';
    if (!DOMINGO.includes(dom)) { err('ENTRADAS', o, `domingo_gratis "${o.domingo_gratis}" no es válido. Usa: ${DOMINGO.join(', ')}.`); continue; }
    revisaFecha('ENTRADAS', o);
    (de(o.site_id).prices ||= []).push({ kind: tipo, mxn: precio, ...(dom !== 'no' ? { free_sunday: dom } : {}), ...textoTraducido(o, 'nota') });
  }

  // ---- PLAN_B
  const planB = {};
  for (const o of tablas.PLAN_B || []) {
    if (!revisaSitio('PLAN_B', o)) continue;
    const tipo = norm(o.tipo);
    if (!['audioguia', 'lugar'].includes(tipo)) { err('PLAN_B', o, `tipo "${o.tipo}" no es válido. Usa: audioguia o lugar.`); continue; }
    const item = { kind: tipo };
    if (tipo === 'audioguia') {
      if (!o.destino_site_id || !ids.has(o.destino_site_id)) { err('PLAN_B', o, `destino_site_id "${o.destino_site_id}" no existe en SITIOS (una alternativa con audioguía debe apuntar a otro sitio de Xolotli).`); continue; }
      if (o.destino_site_id === o.site_id) { err('PLAN_B', o, 'la alternativa no puede ser el mismo sitio.'); continue; }
      item.site_id = o.destino_site_id;
    } else if (!o.nombre) { err('PLAN_B', o, 'un lugar sin audioguía necesita nombre.'); continue; }
    if (tipo === 'audioguia') {
      // Si no se escribe nombre, se usa el del sitio en SITIOS (con sus traducciones nombre_en…)
      const dest = sitioPorId.get(o.destino_site_id) || {};
      const base = { nombre: dest.nombre || o.destino_site_id };
      for (const l of IDIOMAS) if (dest[`nombre_${l}`]) base[`nombre_${l}`] = dest[`nombre_${l}`];
      Object.assign(item, base);
    }
    if (o.nombre) Object.assign(item, textoTraducido(o, 'nombre'));
    const c = revisaCoord('PLAN_B', o, num(o.lat), num(o.lng), tipo === 'lugar');
    if (c) Object.assign(item, c);
    else if (tipo === 'lugar') continue;
    Object.assign(item, textoTraducido(o, 'nota'));
    const orden = num(o.orden);
    revisaFecha('PLAN_B', o);
    (planB[o.site_id] ||= []).push({ item, orden: Number.isFinite(orden) ? orden : 1000 + o._fila });
  }
  for (const [id, lista] of Object.entries(planB)) {
    de(id).plan_b = lista.sort((a, b) => a.orden - b.orden).map((x) => x.item);
    const kinds = new Set(lista.map((x) => x.item.kind));
    if (!(kinds.has('audioguia') && kinds.has('lugar'))) avisos.push(`PLAN_B (${id}): lo recomendado es una alternativa con audioguía y otra de un lugar sin audioguía.`);
  }

  // Fecha de verificación visible = la MÁS VIEJA de las filas del sitio (la ficha no es más fresca que su dato más viejo)
  for (const [id, v] of Object.entries(visitas)) {
    const f = (fechas[id] || []).sort();
    if (f.length) v.verified_on = f[0];
  }
  // Una ficha sin coordenadas no tiene botón «Llévame»: se pide, porque es lo primero que se toca
  for (const [id, v] of Object.entries(visitas)) {
    if (v.lat === undefined && !v.address) avisos.push(`FICHA (${id}): sin lat/lng ni dirección la ficha no puede ofrecer «Llévame».`);
    else if (v.lat === undefined) avisos.push(`FICHA (${id}): sin lat/lng solo sale «Llévame» en Google Maps por dirección (sin el botón de Uber).`);
    if (!v.hours) avisos.push(`HORARIOS (${id}): sin horarios completos no sale «Abierto hoy».`);
  }
  for (const s of sitios) {
    if (String(s.publicar || '').trim().toUpperCase() === 'SI' && !visitas[s.site_id]) avisos.push(`${s.site_id}: está publicado pero todavía no tiene datos en FICHA, HORARIOS, ENTRADAS ni PLAN_B.`);
  }
  return { visitas, errores, avisos };
}

/** Texto del reporte en español para el registro de GitHub Actions. */
export function reporteFicha({ visitas, errores, avisos }) {
  const l = [];
  const n = Object.keys(visitas).length;
  l.push(`Prepara tu visita: ${n} sitio(s) con datos, ${errores.length} error(es), ${avisos.length} aviso(s).`);
  for (const e of errores) l.push(`  ERROR  ${e}`);
  for (const a of avisos) l.push(`  aviso  ${a}`);
  return l.join('\n');
}

/** Minutos de una duración escrita («45 min», «2 h», «1 h 30 min», «2.5–3 h»). Devuelve la lista de números en minutos. */
export function minutosDeTexto(texto) {
  const t = String(texto || '').toLowerCase().replace(',', '.');
  const horas = /h/.test(t) && !/min/.test(t.replace(/h\s*\d+\s*min/, ''));
  const nums = (t.match(/\d+(?:\.\d+)?/g) || []).map(Number);
  if (!nums.length) return [];
  if (/h\s*\d+\s*min|\d+\s*h\s*\d+/.test(t)) return [Math.round(nums[0] * 60 + (nums[1] || 0))];
  return nums.map((n) => Math.round(n * (horas || (/h/.test(t) && !/min/.test(t)) ? 60 : 1)));
}

/** Tiempo recomendado a partir de los recorridos del sitio: el más corto y el más largo. Sin recorridos, null. */
export function duracionDeRutas(rutas) {
  const mins = [];
  for (const r of rutas || []) {
    const m = Number(r.estimated_minutes);
    if (Number.isFinite(m) && m > 0) mins.push(m);
    else mins.push(...minutosDeTexto(r.duration));
  }
  const buenos = mins.filter((m) => m > 0 && m <= 720);
  if (!buenos.length) return null;
  return { min: Math.min(...buenos), max: Math.max(...buenos) };
}

/** La ficha del sitio con el tiempo recomendado de sus recorridos, salvo que la ficha ya traiga uno escrito a mano. */
export function conDuracion(visita, rutas) {
  if (!visita || visita.duration) return visita;
  const d = duracionDeRutas(rutas);
  return d ? { ...visita, duration: d } : visita;
}
