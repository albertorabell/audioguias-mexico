import test from 'node:test';
import assert from 'node:assert/strict';
import { lunesSemanaPasada, sumaSemana, semanasSeguidas, armarReporte } from '../meta-semanal.mjs';

const dia = (f, n, ev = 'first_audio') => ({ [f]: { [`${ev}|||||10`]: n } });

test('el lunes 2026-12-07 la semana pasada empieza el 2026-11-30', () => {
  assert.equal(lunesSemanaPasada(new Date('2026-12-07T14:17:00Z')).toISOString().slice(0, 10), '2026-11-30');
  assert.equal(lunesSemanaPasada(new Date('2026-12-09T10:00:00Z')).toISOString().slice(0, 10), '2026-11-30');
});

test('suma solo el evento y solo la semana pedida', () => {
  const c = { ...dia('2026-11-30', 100), ...dia('2026-12-06', 100), ...dia('2026-12-07', 999), ...dia('2026-12-01', 50, 'app_open') };
  assert.equal(sumaSemana(c, new Date('2026-11-30T00:00:00Z'), 'first_audio'), 200);
});

test('dos semanas seguidas en la meta activan el aviso; una sola no', () => {
  const una = { ...dia('2026-12-01', 200) };
  const dos = { ...dia('2026-12-01', 200), ...dia('2026-12-08', 250) };
  assert.equal(armarReporte(una, new Date('2026-12-07T14:00:00Z')).listo, false);
  assert.equal(armarReporte(dos, new Date('2026-12-14T14:00:00Z')).listo, true);
  assert.equal(semanasSeguidas(dos, new Date('2026-12-07T00:00:00Z')), 2);
});

test('el reporte incluye la intención de compra por cada 100 visitas con audio', () => {
  const lunes = new Date('2026-11-30T00:00:00Z');
  const c = { '2026-11-30': { 'first_audio|||||10': 200, 'second_audio|||||': 60, 'paywall_open|||||': 20, 'checkout_start|||||': 4 } };
  const { texto } = armarReporte(c, new Date('2026-12-07T12:00:00Z'));
  assert.match(texto, /Escucharon 2 o más paradas: 30\.0 \(60\)/);
  assert.match(texto, /Vieron la pantalla de precios: 10\.0 \(20\)/);
  assert.match(texto, /Abrieron el pago: 2\.0 \(4\)/);
  assert.ok(lunes);
});

test('sin visitas con audio el reporte no divide entre cero', () => {
  const { texto } = armarReporte({}, new Date('2026-12-07T12:00:00Z'));
  assert.match(texto, /Escucharon 2 o más paradas: — \(0\)/);
});
