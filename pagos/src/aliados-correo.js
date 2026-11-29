// Correos para los aliados (hoteles, hostales, Airbnb, tours):
// 1. Aviso de cada venta hecha con su enlace, con lo acumulado en el mes.
// 2. Resumen del mes anterior, el día 1: ventas, comisión a pagar y la línea de cada venta.
// Nunca llevan datos del comprador (ni nombre, ni correo, ni país): solo guía, fecha y montos.
// Van en español y en inglés en el mismo correo. Se mandan con Resend (RESEND_API_KEY) desde ALIADOS_FROM o RECOVERY_FROM.

/** México no cambia de horario desde 2022: la hora del centro es UTC-6 todo el año. */
const OFFSET_MS = -6 * 3600 * 1000;

/** «2026-12» del momento dado, en hora de la Ciudad de México. */
export function mesDe(ms) {
  return new Date(ms + OFFSET_MS).toISOString().slice(0, 7);
}

/** El mes anterior a «2026-12» → «2026-11». */
export function mesAnterior(mes) {
  const [y, m] = mes.split('-').map(Number);
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`;
}

/** Fecha corta en hora de la Ciudad de México: «2026-12-03». */
const fecha = (ms) => new Date(ms + OFFSET_MS).toISOString().slice(0, 10);

const MESES = {
  es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};
const nombreMes = (mes, lang) => `${MESES[lang][Number(mes.slice(5, 7)) - 1]}${lang === 'es' ? ' de' : ''} ${mes.slice(0, 4)}`;

/** 14900 «mxn» → «$149.00 MXN»; «usd» → «US$10.00». */
export function dinero(cents, cur) {
  const v = (Math.round(Number(cents) || 0) / 100).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const c = String(cur || '').toUpperCase();
  return c === 'USD' ? `US$${v}` : `$${v} ${c || 'MXN'}`;
}

/** Comisión de una venta en centavos (la que quedó fijada al venderse). */
export const comisionDe = (v) => Math.round(((Number(v.cents) || 0) * (Number(v.com) || 0)) / 100);

/** Suma por moneda: { mxn: 1490, usd: 100 } → «$14.90 MXN + US$1.00». Vacío → «$0.00 MXN». */
function sumas(porMoneda) {
  const partes = Object.entries(porMoneda).filter(([, c]) => c > 0).map(([cur, c]) => dinero(c, cur));
  return partes.length ? partes.join(' + ') : dinero(0, 'mxn');
}

/** Ventas y comisión por moneda de una lista de ventas. */
export function totales(ventas) {
  const venta = {};
  const comision = {};
  for (const v of ventas) {
    venta[v.cur] = (venta[v.cur] || 0) + (Number(v.cents) || 0);
    comision[v.cur] = (comision[v.cur] || 0) + comisionDe(v);
  }
  return { n: ventas.length, venta, comision };
}

const PIE_ES = 'Por privacidad no compartimos datos de los compradores. Las comisiones se pagan una vez al mes; una compra que se reembolsa no genera comisión. Si ya no quieres recibir estos avisos, responde a este correo.';
const PIE_EN = 'For privacy, we never share buyer details. Commissions are paid once a month; a refunded purchase earns no commission. To stop receiving these emails, just reply to this one.';

/**
 * Aviso de una venta. `aliado` = { nombre, com }, `venta` = { at, site, cur, cents, com }, `delMes` = ventas del mes (con esta),
 * `sitio` = nombre de la guía.
 */
export function correoVenta(aliado, venta, delMes, sitio) {
  const mes = mesDe(venta.at);
  const t = totales(delMes);
  const com = dinero(comisionDe(venta), venta.cur);
  const es = [
    `Hola, ${aliado.nombre}:`,
    '',
    'Se vendió un pase con tu enlace de Xolo.',
    `• Guía: ${sitio}`,
    `• Fecha: ${fecha(venta.at)}`,
    `• Venta: ${dinero(venta.cents, venta.cur)}`,
    `• Tu comisión (${venta.com} %): ${com}`,
    '',
    `En ${nombreMes(mes, 'es')} llevas ${t.n} ${t.n === 1 ? 'venta' : 'ventas'} y ${sumas(t.comision)} de comisión. El día 1 te llega el resumen del mes.`,
    '',
    PIE_ES,
  ];
  const en = [
    `Hello ${aliado.nombre},`,
    '',
    'A pass was sold through your Xolo link.',
    `• Guide: ${sitio}`,
    `• Date: ${fecha(venta.at)}`,
    `• Sale: ${dinero(venta.cents, venta.cur)}`,
    `• Your commission (${venta.com}%): ${com}`,
    '',
    `So far in ${nombreMes(mes, 'en')}: ${t.n} ${t.n === 1 ? 'sale' : 'sales'}, ${sumas(t.comision)} in commission. You will get the monthly summary on the 1st.`,
    '',
    PIE_EN,
  ];
  return {
    subject: `Venta con tu enlace de Xolo: ${com} · New sale through your Xolo link`,
    text: [...es, '', '———', '', ...en, '', 'Xolotli · xolotli.com'].join('\n'),
  };
}

/** Resumen de un mes cerrado. `ventas` = las del mes, en orden; `nombres` = id de sitio → nombre de la guía. */
export function correoResumen(aliado, mes, ventas, nombres) {
  const t = totales(ventas);
  const lineas = ventas.map((v) => `• ${fecha(v.at)} · ${nombres[v.site] || v.site} · ${dinero(v.cents, v.cur)} · ${dinero(comisionDe(v), v.cur)}`);
  const es = [
    `Hola, ${aliado.nombre}:`,
    '',
    `Este es tu resumen de ${nombreMes(mes, 'es')} con Xolo.`,
    `• Ventas con tu enlace: ${t.n}`,
    `• Total vendido: ${sumas(t.venta)}`,
    `• Comisión a pagarte: ${sumas(t.comision)}`,
    '',
    'Detalle (fecha · guía · venta · comisión):',
    ...lineas,
    '',
    'Te contactaremos para el pago. Si necesitas emitir factura, responde a este correo.',
    '',
    PIE_ES,
  ];
  const en = [
    `Hello ${aliado.nombre},`,
    '',
    `Here is your Xolo summary for ${nombreMes(mes, 'en')}.`,
    `• Sales through your link: ${t.n}`,
    `• Total sold: ${sumas(t.venta)}`,
    `• Commission owed to you: ${sumas(t.comision)}`,
    '',
    'We will contact you about the payment. If you need to issue an invoice, reply to this email.',
    '',
    PIE_EN,
  ];
  return {
    subject: `Resumen de ${nombreMes(mes, 'es')}: ${sumas(t.comision)} de comisión · Your ${nombreMes(mes, 'en')} summary`,
    text: [...es, '', '———', '', ...en, '', 'Xolotli · xolotli.com'].join('\n'),
  };
}

/** Resumen para Alberto: una línea por aliado con ventas. */
export function correoResumenInterno(mes, filas) {
  const lineas = filas.map((f) => `• ${f.nombre} (${f.slug}): ${f.n} ${f.n === 1 ? 'venta' : 'ventas'} · vendido ${sumas(f.venta)} · comisión ${sumas(f.comision)}${f.correo ? '' : ' · sin correo en ALIADOS'}`);
  return {
    subject: `Aliados, ${nombreMes(mes, 'es')}: comisiones a pagar`,
    text: [`Comisiones de ${nombreMes(mes, 'es')} (ventas reembolsadas ya descontadas):`, '', ...(lineas.length ? lineas : ['Ningún aliado tuvo ventas.']), '', 'Detalle en el panel → Aliados.'].join('\n'),
  };
}
