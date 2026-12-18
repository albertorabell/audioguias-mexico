import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clasificarDispositivo as c } from '../../src/utils/dispositivo.js';

const UA = {
  iphoneSafari: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
  iphoneChrome: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/130.0.6723.90 Mobile/15E148 Safari/604.1',
  iphoneInstagram: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 350.0.0.0.0',
  iphoneWebviewSinSafari: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148',
  ipadOS: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15',
  androidChrome: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36',
  androidSamsung: 'Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/25.0 Chrome/121.0.0.0 Mobile Safari/537.36',
  androidFacebook: 'Mozilla/5.0 (Linux; Android 13; SM-A546E Build/TP1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/130.0.0.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/480.0.0.0;]',
  androidFirefox: 'Mozilla/5.0 (Android 14; Mobile; rv:131.0) Gecko/131.0 Firefox/131.0',
  winChrome: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
  winEdge: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36 Edg/130.0.0.0',
  macSafari: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15',
};

test('clasificarDispositivo: iPhone, Android y computadora con su navegador', () => {
  assert.deepEqual(c(UA.iphoneSafari, 'iPhone', 5), { so: 'ios', nav: 'safari' });
  assert.deepEqual(c(UA.iphoneChrome, 'iPhone', 5), { so: 'ios', nav: 'chrome' });
  assert.deepEqual(c(UA.iphoneInstagram, 'iPhone', 5), { so: 'ios', nav: 'webview' });
  assert.deepEqual(c(UA.iphoneWebviewSinSafari, 'iPhone', 5), { so: 'ios', nav: 'webview' });
  assert.deepEqual(c(UA.androidChrome, 'Linux armv8l', 5), { so: 'android', nav: 'chrome' });
  assert.deepEqual(c(UA.androidSamsung, 'Linux armv8l', 5), { so: 'android', nav: 'samsung' });
  assert.deepEqual(c(UA.androidFacebook, 'Linux armv8l', 5), { so: 'android', nav: 'webview' });
  assert.deepEqual(c(UA.androidFirefox, 'Linux armv8l', 5), { so: 'android', nav: 'firefox' });
  assert.deepEqual(c(UA.winChrome, 'Win32', 0), { so: 'escritorio', nav: 'chrome' });
  assert.deepEqual(c(UA.winEdge, 'Win32', 0), { so: 'escritorio', nav: 'edge' });
  assert.deepEqual(c(UA.macSafari, 'MacIntel', 0), { so: 'escritorio', nav: 'safari' });
});

test('clasificarDispositivo: un iPad nuevo se presenta como Mac pero tiene pantalla táctil', () => {
  assert.deepEqual(c(UA.ipadOS, 'MacIntel', 5), { so: 'ios', nav: 'safari' });
});

test('clasificarDispositivo: texto vacío o raro no rompe nada', () => {
  assert.deepEqual(c('', '', 0), { so: 'otro', nav: 'otro' });
  assert.deepEqual(c('curl/8.0', '', 0), { so: 'otro', nav: 'otro' });
});
