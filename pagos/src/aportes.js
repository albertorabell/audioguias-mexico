// «Paga lo que valió»: un pago VOLUNTARIO al terminar un recorrido. No abre ni cierra nada: todo sigue igual pague o no.
// Sirve para saber si la gente pagaría antes de poner precio. Se enciende con APORTES = "1" en wrangler.toml (hoy "0").
//
//   POST /aporte            { monto, moneda, lang, siteId, returnUrl }  → { url } de la página de pago de Stripe
//   POST /aporte/confirmar  { sessionId }                               → { ok } si Stripe dice que está pagado (se cuenta una sola vez)
//
// El sitio va en metadata.aporte_sitio y NUNCA en metadata.site_id: así un aporte de 50 pesos no se puede canjear como pase.

/** Montos que se ofrecen, en la unidad de cada moneda. Solo se aceptan estos. */
export const MONTOS = { mxn: [50, 100, 200], usd: [3, 5, 10] };

const NOMBRE = {
  es: 'Pago voluntario · Xolotli',
  en: 'Voluntary payment · Xolotli',
  fr: 'Paiement volontaire · Xolotli',
  pl: 'Dobrowolna płatność · Xolotli',
  de: 'Freiwillige Zahlung · Xolotli',
  pt: 'Pagamento voluntário · Xolotli',
  it: 'Pagamento volontario · Xolotli',
  ja: '任意のお支払い · Xolotli',
};

export const aportesActivos = (env) => String(env.APORTES ?? '0').trim() === '1' && Boolean(env.STRIPE_SECRET_KEY);

/** Datos para Stripe, o null si el monto o la moneda no son de la lista. */
export function datosDeAporte({ monto, moneda, lang, locale, siteId, sitio = siteId, base }) {
  const cur = moneda === 'usd' ? 'usd' : moneda === 'mxn' ? 'mxn' : '';
  if (!cur || !MONTOS[cur].includes(monto)) return null;
  const p = new URLSearchParams();
  p.set('mode', 'payment');
  p.set('submit_type', 'pay');
  p.set('line_items[0][price_data][currency]', cur);
  p.set('line_items[0][price_data][unit_amount]', String(monto * 100));
  p.set('line_items[0][price_data][product_data][name]', NOMBRE[lang] || NOMBRE.es);
  p.set('line_items[0][quantity]', '1');
  p.set('success_url', `${base}?aporte=ok&session_id={CHECKOUT_SESSION_ID}`);
  p.set('cancel_url', `${base}?aporte=cancelado`);
  p.set('locale', locale);
  p.set('metadata[tipo]', 'aporte');
  p.set('metadata[aporte_sitio]', siteId);
  // Para el correo que Stripe le manda a Alberto por cada pago
  p.set('payment_intent_data[description]', `Xolotli · Aporte voluntario · ${sitio}`);
  p.set('payment_intent_data[metadata][sitio]', sitio);
  return p;
}

/** Etiqueta del contador: «mxn100». null si la sesión no es un aporte pagado. */
export function aportePagado(session) {
  if (session?.metadata?.tipo !== 'aporte' || session.payment_status !== 'paid') return null;
  const total = Math.round(Number(session.amount_total) / 100);
  const cur = String(session.currency || '').toLowerCase();
  return /^(mxn|usd)$/.test(cur) && total > 0 ? { k: `${cur}${total}`, s: String(session.metadata.aporte_sitio || '') } : null;
}
