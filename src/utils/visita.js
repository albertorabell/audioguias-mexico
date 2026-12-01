// «Prepara tu visita»: lógica pura (sin pantalla) para el indicador «Abierto hoy», los enlaces «Llévame» y WhatsApp.
// Los horarios vienen de la pestaña HORARIOS de CONTROL (ver scripts/ficha-lib.mjs). Siempre se confirma en el sitio oficial.

/** Orden de getDay(): domingo = 0. */
export const DIAS = ['dom', 'lun', 'mar', 'mie', 'jue', 'vie', 'sab'];
export const TZ_DEFECTO = 'America/Mexico_City';

const aMin = (hhmm) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || '').trim());
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};

/** Día de la semana ('lun'…) y minutos desde la medianoche en la zona horaria del sitio. */
export function relojLocal(ahora = new Date(), tz = TZ_DEFECTO) {
  const partes = new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(ahora);
  const g = (t) => partes.find((p) => p.type === t)?.value || '';
  const dia = { Sun: 'dom', Mon: 'lun', Tue: 'mar', Wed: 'mie', Thu: 'jue', Fri: 'vie', Sat: 'sab' }[g('weekday')] || 'dom';
  return { dia, minutos: Number(g('hour')) * 60 + Number(g('minute')) };
}

/**
 * @param {any} horarios
 * @param {Date} [ahora]
 * @param {string} [tz]
 * @returns {{ estado: string, abre?: string, cierra?: string, ultimo?: string, siguienteDia?: string, siguienteAbre?: string }}
 *
 * Estado de hoy. `horarios` = { lun: { open: '09:00', close: '17:00', last?: '16:00' } | null, … } (null = cerrado ese día).
 * Devuelve { estado, abre?, cierra?, ultimo?, siguienteDia?, siguienteAbre? } con estado:
 *  'sin_datos' · 'cerrado_hoy' · 'abre_mas_tarde' · 'abierto' · 'por_cerrar' (faltan 60 min o menos) · 'cerrado_ahora'.
 */
export function estadoHoy(horarios, ahora = new Date(), tz = TZ_DEFECTO) {
  if (!horarios || typeof horarios !== 'object' || !DIAS.some((d) => d in horarios)) return { estado: 'sin_datos' };
  const { dia, minutos } = relojLocal(ahora, tz);
  const h = horarios[dia];
  const siguiente = () => {
    const i0 = DIAS.indexOf(dia);
    for (let k = 1; k <= 7; k++) {
      const d = DIAS[(i0 + k) % 7];
      if (horarios[d]) return { siguienteDia: d, siguienteAbre: horarios[d].open ?? horarios[d].abre };
    }
    return {};
  };
  if (!h) return { estado: 'cerrado_hoy', ...siguiente() };
  // Acepta las claves del manifiesto (open, close, last) y las de español (abre, cierra, ultimo)
  const hAbre = h.open ?? h.abre;
  const hCierra = h.close ?? h.cierra;
  const hUltimo = h.last ?? h.ultimo;
  const abre = aMin(hAbre);
  const cierra = aMin(hCierra);
  if (abre == null || cierra == null) return { estado: 'sin_datos' };
  const base = { abre: hAbre, cierra: hCierra, ...(hUltimo ? { ultimo: hUltimo } : {}) };
  if (minutos < abre) return { estado: 'abre_mas_tarde', ...base };
  if (minutos >= cierra) return { estado: 'cerrado_ahora', ...base, ...siguiente() };
  return { estado: cierra - minutos <= 60 ? 'por_cerrar' : 'abierto', ...base };
}

const coordsOk = (lat, lng) => Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;

/**
 * Enlaces «Llévame». Parten de donde esté la persona. DiDi no tiene enlace público estable: se ofrece copiar la dirección.
 * @param {{ lat?: number, lng?: number, nombre?: string, direccion?: string }} [datos]
 * @returns {{ maps?: string, uber?: string, direccion?: string }}
 */
export function enlacesLlevame({ lat, lng, nombre = '', direccion = '' } = {}) {
  const out = {};
  if (coordsOk(lat, lng)) {
    out.maps = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
    out.uber = `https://m.uber.com/ul/?action=setPickup&pickup=my_location&dropoff[latitude]=${lat}&dropoff[longitude]=${lng}${nombre ? `&dropoff[nickname]=${encodeURIComponent(nombre)}` : ''}`;
  } else if (direccion) {
    out.maps = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(direccion)}`;
  }
  if (direccion) out.direccion = direccion;
  return out;
}

/** «Enviar por WhatsApp»: texto + enlace a la página. */
export function enlaceWhatsapp(texto, url) {
  const t = [String(texto || '').trim(), String(url || '').trim()].filter(Boolean).join('\n');
  return t ? `https://wa.me/?text=${encodeURIComponent(t)}` : '';
}

/** Días que pasaron desde una fecha AAAA-MM-DD hasta `ahora` (null si la fecha no es válida). */
export function diasDesde(fecha, ahora = new Date()) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(fecha || ''));
  if (!m) return null;
  const t = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Math.floor((ahora.getTime() - t) / 86400000);
}
