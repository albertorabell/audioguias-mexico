// Reporte semanal de la meta: la prueba «Paga lo que valió» (pago voluntario al terminar un recorrido).
// Meta (decisión 23-dic-2026): que pague al menos 1 de cada 100 personas que ven el botón, con 300 personas como mínimo.
// Reemplaza a la del 29-nov-2026 (200 visitas con audio por semana, 2 semanas seguidas), que medía uso y no si la gente pagaría.
// Uso:  PAGOS_API_URL=... STATS_KEY=... [RESEND_API_KEY=... CORREO_A=... CORREO_DE=...] node scripts/meta-semanal.mjs
// Sin RESEND_API_KEY solo escribe el reporte en pantalla. Semanas de lunes a domingo, en UTC (igual que los contadores).

/** Personas que tienen que ver el botón antes de sacar conclusiones. */
export const VISTOS_MINIMOS = 300;
/** De cada 100 que lo ven, cuántas tienen que pagar. */
export const META_POR_100 = 1;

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

/**
 * Prueba «Paga lo que valió»: de quienes vieron el botón, cuántos pagaron, contando desde que se encendió.
 * Estado: apagado (nadie lo ha visto) · juntando (aún son pocos) · si (pagó la proporción de la meta) · no.
 */
export function pruebaAportes(conteos) {
  let vistos = 0;
  let tocaron = 0;
  let pagaron = 0;
  const montos = {};
  for (const dia of Object.values(conteos || {})) {
    for (const [clave, n] of Object.entries(dia || {})) {
      const c = clave.split('|');
      if (c[0] === 'aporte_ver') vistos += n;
      else if (c[0] === 'aporte_ir') tocaron += n;
      else if (c[0] === 'aporte_ok') {
        pagaron += n;
        montos[c[5]] = (montos[c[5]] || 0) + n;
      }
    }
  }
  const por100 = vistos ? (pagaron / vistos) * 100 : 0;
  const estado = !vistos ? 'apagado' : vistos < VISTOS_MINIMOS ? 'juntando' : por100 >= META_POR_100 ? 'si' : 'no';
  return { vistos, tocaron, pagaron, montos, por100, estado };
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

/** «mxn100» → «$100 MXN»; «usd5» → «US$5». */
const monto = (k) => (/^usd/.test(k) ? `US$${k.slice(3)}` : `$${String(k).slice(3)} MXN`);

export function armarReporte(conteos, hoy = new Date()) {
  const lunes = lunesSemanaPasada(hoy);
  const previo = new Date(lunes.getTime() - 7 * 86400_000);
  const domingo = new Date(lunes.getTime() + 6 * 86400_000);
  const con = sumaSemana(conteos, lunes, 'first_audio');
  const conPrev = sumaSemana(conteos, previo, 'first_audio');
  const aperturas = sumaSemana(conteos, lunes, 'app_open');
  const p = pruebaAportes(conteos);
  const rango = `${iso(lunes)} al ${iso(domingo)}`;
  const resumen = { apagado: 'el botón está apagado', juntando: `${p.pagaron} de ${p.vistos} pagaron, faltan datos`, si: `la gente sí paga (${p.por100.toFixed(1)} de cada 100)`, no: `casi nadie paga (${p.por100.toFixed(1)} de cada 100)` }[p.estado];
  const asunto = `Xolotli · semana ${iso(lunes)}: ${resumen}`;
  const lineas = [
    `Semana del ${rango} (lunes a domingo, hora UTC)`,
    '',
    'META: «Paga lo que valió». ¿Pagaría la gente por esto?',
    ...(p.estado === 'apagado'
      ? ['El botón todavía está apagado: nadie lo ha visto.']
      : [
          `- Vieron el botón: ${p.vistos}`,
          `- Tocaron un monto: ${p.tocaron}`,
          `- Pagaron: ${p.pagaron} (${p.por100.toFixed(1)} de cada 100)`,
          ...(p.pagaron ? [`- Cuánto: ${Object.entries(p.montos).map(([k, n]) => `${n} × ${monto(k)}`).join(', ')}`] : []),
        ]),
    p.estado === 'juntando' ? `Faltan ${VISTOS_MINIMOS - p.vistos} personas que lo vean para poder decidir (mínimo ${VISTOS_MINIMOS}).` : '',
    p.estado === 'si' ? `Se cumplió: pagó al menos ${META_POR_100} de cada 100. Hay motivo para poner precio. Pídele a Claude: «ya pagan, prepara el cobro». Antes: abogado y contador.` : '',
    p.estado === 'no' ? `Pagó menos de ${META_POR_100} de cada 100. Conviene dejar gratis al turista y apostar por operadores y recintos.` : '',
    '',
    'Cuánta gente la usa:',
    `- Visitas que escucharon al menos un audio: ${con} (semana anterior: ${conPrev})`,
    `- Aperturas de la app: ${aperturas}`,
    '',
    'Por cada 100 visitas que escucharon audio (entre paréntesis, el total de la semana):',
    ...intencion(conteos, lunes, con),
  ].filter((l, i, a) => !(l === '' && a[i - 1] === ''));
  return { asunto, texto: lineas.join('\n'), listo: p.estado === 'si', con };
}

async function main() {
  const base = String(process.env.PAGOS_API_URL || '').replace(/\/+$/, '');
  const key = process.env.STATS_KEY;
  if (!base || !key) {
    console.error('Faltan PAGOS_API_URL (variable) o STATS_KEY (secreto) en GitHub.');
    process.exit(1);
  }
  const res = await fetch(`${base}/estadisticas?dias=120`, { headers: { Authorization: `Bearer ${key}` } });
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
