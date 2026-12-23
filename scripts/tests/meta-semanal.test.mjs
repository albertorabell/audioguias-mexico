import test from 'node:test';
import assert from 'node:assert/strict';
import { lunesSemanaPasada, sumaSemana, pruebaAportes, armarReporte } from '../meta-semanal.mjs';

const dia = (f, n, ev = 'first_audio') => ({ [f]: { [`${ev}|||||10`]: n } });

test('el lunes 2026-12-07 la semana pasada empieza el 2026-11-30', () => {
  assert.equal(lunesSemanaPasada(new Date('2026-12-07T14:17:00Z')).toISOString().slice(0, 10), '2026-11-30');
  assert.equal(lunesSemanaPasada(new Date('2026-12-09T10:00:00Z')).toISOString().slice(0, 10), '2026-11-30');
});

test('suma solo el evento y solo la semana pedida', () => {
  const c = { ...dia('2026-11-30', 100), ...dia('2026-12-06', 100), ...dia('2026-12-07', 999), ...dia('2026-12-01', 50, 'app_open') };
  assert.equal(sumaSemana(c, new Date('2026-11-30T00:00:00Z'), 'first_audio'), 200);
});

const lunes14 = new Date('2026-12-14T14:00:00Z');

test('«Paga lo que valió»: apagado, juntando datos, sí pagan y no pagan', () => {
  assert.equal(pruebaAportes({}).estado, 'apagado');
  assert.equal(pruebaAportes({ '2026-12-01': { 'aporte_ver|mna||||fin': 299, 'aporte_ok|mna||||mxn100': 20 } }).estado, 'juntando');
  assert.equal(pruebaAportes({ '2026-12-01': { 'aporte_ver|mna||||fin': 200 }, '2026-12-05': { 'aporte_ver|mna||||media': 100, 'aporte_ok|mna||||usd5': 3 } }).estado, 'si');
  assert.equal(pruebaAportes({ '2026-12-01': { 'aporte_ver|mna||||fin': 400, 'aporte_ok|mna||||usd5': 3 } }).estado, 'no');
});

test('el correo dice cuántos vieron el botón, cuántos pagaron y cuánto', () => {
  const c = { '2026-12-08': { 'aporte_ver|mna||||fin': 300, 'aporte_ir|mna||||mxn100': 9, 'aporte_ok|mna||||mxn100': 4, 'aporte_ok|mna||||usd5': 1, 'first_audio|||||10': 80 } };
  const r = armarReporte(c, lunes14);
  assert.equal(r.listo, true);
  assert.match(r.texto, /Vieron el botón: 300/);
  assert.match(r.texto, /Pagaron: 5 \(1\.7 de cada 100\)/);
  assert.match(r.texto, /4 × \$100 MXN, 1 × US\$5/);
  assert.match(r.texto, /al menos un audio: 80/);
  assert.match(armarReporte({}, lunes14).texto, /todavía está apagado/);
  assert.equal(armarReporte({}, lunes14).listo, false);
});

test('200 visitas por semana ya no activan nada: la meta cambió el 23-dic-2026', () => {
  const dos = { ...dia('2026-12-01', 200), ...dia('2026-12-08', 250) };
  assert.equal(armarReporte(dos, lunes14).listo, false);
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
