// Reporte semanal de la meta de cobro: visitas que escuchan al menos un audio ("first_audio", una por visita).
// Meta (decisión 29-nov-2026): empezar a cobrar cuando haya 200 o más por semana, 2 semanas seguidas.
// Uso:  PAGOS_API_URL=... STATS_KEY=... [RESEND_API_KEY=... CORREO_A=... CORREO_DE=...] node scripts/meta-semanal.mjs
// Sin RESEND_API_KEY solo escribe el reporte en pantalla. Semanas de lunes a domingo, en UTC (igual que los contadores).

export const META = 200;
export const SEMANAS_SEGUIDAS = 2;

const iso = (d) => d.toISOString().slice(0, 10);

/** Lunes (UTC) de la semana completa más reciente que ya terminó. */
export function lunesSemanaPasada(hoy = new Date()) {
  const d = new Date(Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth(), hoy.getUTCDate()));
  const dow = (d.getUTCDay() + 6) % 7; // lunes = 0
  d.setUTCDate(d.getUTCDate() - dow - 7);
  return d;
}

/** Suma un evento en los 7 días que empiezan en `lunes`. */
export function sumaSemana(conteos, lunes, evento) {
  let total = 0;
  for (let i = 0; i < 7; i++) {
    const d = new Date(lunes.getTime() + i * 86400_000);
    for (const [clave, n] of Object.entries((conteos || {})[iso(d)] || {})) {
      if (clave !== '_descartados' && clave.split('|')[0] === evento) total += n;
    }
  }
  return total;
}

/** Cuántas de las últimas semanas completas (de la más reciente hacia atrás) llegaron a la meta, seguidas. */
export function semanasSeguidas(conteos, lunesReciente, maxSemanas = 8) {
  let seguidas = 0;
  for (let i = 0; i < maxSemanas; i++) {
    const l = new Date(lunesReciente.getTime() - i * 7 * 86400_000);
    if (sumaSemana(conteos, l, 'first_audio') >= META) seguidas++;
    else break;
  }
  return seguidas;
}

/** Líneas del reporte: qué tanto interés comercial hay entre quienes sí escuchan. Solo contadores anónimos. */
export function intencion(conteos, lunes, con) {
  const por100 = (n) => (con > 0 ? `${((n / con) * 100).toFixed(1)}` : '—');
  const fila = (texto, evento) => {
    const n = sumaSemana(conteos, lunes, evento);
    return `- ${texto}: ${por100(n)} (${n})`;
  };
  return [
    fila('Escucharon 2 o más paradas', 'second_audio'),
    fila('Tocaron una parada de pago', 'paywall_block'),
    fila('Vieron la pantalla de precios', 'paywall_open'),
    fila('Abrieron el pago', 'checkout_start'),
    fila('Descargaron para usar sin conexión', 'offline_download'),
    fila('Instalaron la app', 'install'),
    fila('Compras confirmadas', 'purchase'),
    fila('Canjearon un código', 'code_redeem'),
    con > 0 ? '(Con pocas visitas estos porcentajes saltan mucho: léelos como tendencia, no como dato firme.)' : '(Sin visitas con audio esta semana, no hay porcentajes.)',
  ];
}

export function armarReporte(conteos, hoy = new Date()) {
  const lunes = lunesSemanaPasada(hoy);
  const previo = new Date(lunes.getTime() - 7 * 86400_000);
  const domingo = new Date(lunes.getTime() + 6 * 86400_000);
  const con = sumaSemana(conteos, lunes, 'first_audio');
  const conPrev = sumaSemana(conteos, previo, 'first_audio');
  const aperturas = sumaSemana(conteos, lunes, 'app_open');
  const precio = sumaSemana(conteos, lunes, 'paywall_open');
  const seguidas = semanasSeguidas(conteos, lunes);
  const listo = seguidas >= SEMANAS_SEGUIDAS;
  const falta = Math.max(META - con, 0);
  const rango = `${iso(lunes)} al ${iso(domingo)}`;
  const asunto = listo
    ? `Xolotli: ya puedes empezar a cobrar (${con} esta semana)`
    : `Xolotli · semana ${iso(lunes)}: ${con} de ${META} visitas con audio`;
  const lineas = [
    `Semana del ${rango} (lunes a domingo, hora UTC)`,
    '',
    `Visitas que escucharon al menos un audio: ${con}  (meta: ${META} por semana)`,
    `Semana anterior: ${conPrev}`,
    con >= META ? 'Esta semana SÍ llegó a la meta.' : `Faltaron ${falta} para llegar a la meta.`,
    `Semanas seguidas en la meta: ${seguidas} de ${SEMANAS_SEGUIDAS} necesarias`,
    '',
    `Para contexto: la app se abrió ${aperturas} veces y ${precio} personas vieron la pantalla de precios.`,
    '',
    'Intención de compra (por cada 100 visitas que escucharon audio; entre paréntesis, el total de la semana):',
    ...intencion(conteos, lunes, con),
  ];
  if (listo) {
    lineas.push(
      '',
      'YA SE CUMPLIÓ LA META. Para empezar a cobrar:',
      '1. En pagos/wrangler.toml cambia ACCESO_LIBRE a "0".',
      '2. En scripts/seo-lib.mjs cambia PROMO_GRATIS a false.',
      '3. Quita el código PRUEBAS de la hoja CODIGOS.',
      '4. Haz visibles los pases (PASE_COMBINADO) y publica el servidor de cobro y el sitio.',
      '   (Pídeselo a Claude: "ya llegamos a la meta, activa el cobro".)',
    );
  }
  return { asunto, texto: lineas.join('\n'), listo, con };
}

async function main() {
  const base = String(process.env.PAGOS_API_URL || '').replace(/\/+$/, '');
  const key = process.env.STATS_KEY;
  if (!base || !key) {
    console.error('Faltan PAGOS_API_URL (variable) o STATS_KEY (secreto) en GitHub.');
    process.exit(1);
  }
  const res = await fetch(`${base}/estadisticas?dias=35`, { headers: { Authorization: `Bearer ${key}` } });
  if (!res.ok) {
    console.error(`El servidor respondió ${res.status}. ¿Está bien STATS_KEY?`);
    process.exit(1);
  }
  const { conteos } = await res.json();
  const { asunto, texto } = armarReporte(conteos);
  console.log(`${asunto}\n\n${texto}`);
  if (process.env.GITHUB_STEP_SUMMARY) (await import('node:fs')).appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## ${asunto}\n\n${texto}\n`);
  const { RESEND_API_KEY: rk, CORREO_A: a, CORREO_DE: de } = process.env;
  if (!rk || !a) {
    console.log('\n(Sin RESEND_API_KEY o CORREO_A: no se mandó correo.)');
    return;
  }
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${rk}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: de || 'Xolotli <pases@xolotli.com>', to: [a], subject: asunto, text: texto }),
  });
  if (!r.ok) {
    console.error(`Resend respondió ${r.status}: ${(await r.text()).slice(0, 200)}`);
    process.exit(1);
  }
  console.log('\nCorreo enviado.');
}

if (import.meta.url === `file://${process.argv[1]}`) main();
