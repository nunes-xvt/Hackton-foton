import test from 'node:test';
import assert from 'node:assert/strict';
import { ENDPOINTS, parseKp, parseWind, parseXray, parseTime, toRecords, kpToG, gLabel, classifyXray, downsample, latestKp, isStale } from '../js/lib/noaa.js';

// Amostras no formato real publicado pelo SWPC (conferido em 13/12/2026).
const KP_OBJ = [
  { time_tag: '2026-12-12T21:00:00', Kp: 1.0, a_running: 4, station_count: 8 },
  { time_tag: '2026-12-13T00:00:00', Kp: 0.67, a_running: 3, station_count: 8 },
];
const KP_FC = [
  { time_tag: '2026-12-06T00:00:00', kp: 3.0, observed: 'observed', noaa_scale: null },
  { time_tag: '2026-12-13T03:00:00', kp: 5.33, observed: 'estimated', noaa_scale: 'G1' },
  { time_tag: '2026-12-13T06:00:00', kp: 6.0, observed: 'predicted', noaa_scale: 'G2' },
];

test('parseKp: formato de objetos, UTC sem sufixo, ordem cronológica', () => {
  const out = parseKp([...KP_OBJ].reverse());
  assert.equal(out.length, 2);
  assert.ok(out[0].date < out[1].date);
  assert.equal(out[0].date.toISOString(), '2026-12-12T21:00:00.000Z');
  assert.equal(out[1].kp, 0.67);
  assert.equal(out[1].status, 'observed');
});

test('parseKp: arquivo de previsão preserva observado/estimado/previsto', () => {
  const out = parseKp(KP_FC);
  assert.deepEqual(out.map((p) => p.status), ['observed', 'estimated', 'predicted']);
  assert.equal(latestKp(out).kp, 5.33); // a previsão nunca vira "atual"
});

test('parseKp: formato antigo (matriz com cabeçalho) também funciona', () => {
  const out = parseKp([['time_tag', 'Kp', 'a_running', 'station_count'], ['2026-12-13 00:00:00', '4', '15', '8']]);
  assert.equal(out.length, 1);
  assert.equal(out[0].kp, 4);
});

test('parseKp: descarta valores inválidos em vez de inventar', () => {
  const out = parseKp([
    { time_tag: '2026-12-13T00:00:00', Kp: 10 }, { time_tag: '2026-12-13T00:00:00', Kp: -1 },
    { time_tag: '2026-12-13T00:00:00', Kp: null }, { time_tag: 'ruim', Kp: 3 }, { time_tag: '2026-12-13T00:00:00', Kp: 'abc' },
  ]);
  assert.equal(out.length, 0);
});

test('toRecords rejeita formatos inesperados', () => {
  assert.throws(() => toRecords({}), /Formato inesperado/);
  assert.throws(() => toRecords([[1, 2], [3, 4]]), /Cabeçalho/);
});

test('kpToG segue a escala da NOAA (Kp 5 = G1 … Kp 9 = G5)', () => {
  assert.deepEqual([0, 4.33, 4.67, 5, 6, 7, 8, 9].map(kpToG), [0, 0, 1, 1, 2, 3, 4, 5]);
  assert.equal(kpToG(NaN), null);
  assert.equal(gLabel(3), 'G3 · Forte');
});

test('parseWind: formato de objetos e de matriz, descartando nulos e absurdos', () => {
  const obj = parseWind([{ time_tag: '2026-12-13T10:00:00', density: '3.1', speed: '412.5', temperature: '90000' }, { time_tag: '2026-12-13T10:01:00', speed: null }, { time_tag: '2026-12-13T10:02:00', speed: '99999' }]);
  assert.equal(obj.length, 1);
  assert.equal(obj[0].speed, 412.5);
  assert.equal(obj[0].density, 3.1);
  const arr = parseWind([['time_tag', 'density', 'speed', 'temperature'], ['2026-12-13 10:00:00.000', '2.0', '380', '70000']]);
  assert.equal(arr[0].speed, 380);
});

// Amostra no formato real de json/rtsw/rtsw_wind_1m.json (mais recente primeiro, várias espaçonaves).
const RTSW = [
  { time_tag: '2026-12-13T14:52:00', active: false, source: 'ACE', proton_speed: 332.12, proton_density: 1.89 },
  { time_tag: '2026-12-13T14:51:00', active: true, source: 'SOLAR1', proton_speed: 332.6, proton_density: 1.0 },
  { time_tag: '2026-12-13T14:50:00', active: true, source: 'SOLAR1', proton_speed: 331.0, proton_density: 0.9 },
  { time_tag: '2026-12-13T14:49:00', active: true, source: 'SOLAR1', proton_speed: null, proton_density: null },
  { time_tag: '2026-12-13T14:48:00', active: false, source: 'IMAP', proton_speed: 410, proton_density: 2 },
  { time_tag: '2026-12-13T14:50:00', active: true, source: 'SOLAR1', proton_speed: 331.0, proton_density: 0.9 },
];

test('parseWind (rtsw_wind_1m): usa só a espaçonave ativa, em UTC, sem duplicar horários', () => {
  const out = parseWind(RTSW);
  assert.deepEqual(out.map((p) => p.speed), [331.0, 332.6]);
  assert.deepEqual(out.map((p) => p.density), [0.9, 1.0]);
  assert.equal(out[1].date.toISOString(), '2026-12-13T14:51:00.000Z');
  assert.ok(out[0].date < out[1].date);
});

test('parseWind: densidade ausente ou negativa vira null, sem inventar valor', () => {
  const out = parseWind([{ time_tag: '2026-12-13T10:00:00', active: true, proton_speed: 400, proton_density: -9999 }, { time_tag: '2026-12-13T10:01:00', active: true, proton_speed: 400, proton_density: null }]);
  assert.deepEqual(out.map((p) => p.density), [null, null]);
});

test('endereços de vento solar usam a fonte rtsw vigente, não os arquivos plasma-*.json removidos', () => {
  for (const url of [ENDPOINTS.windDay, ENDPOINTS.windRecent]) {
    assert.match(url, /^https:\/\/services\.swpc\.noaa\.gov\/json\/rtsw\/rtsw_wind_1m\.json$/);
  }
});

test('parseXray: usa só a banda 0,1–0,8 nm', () => {
  const out = parseXray([
    { time_tag: '2026-12-12T11:11:00Z', satellite: 18, flux: 7.4e-9, energy: '0.05-0.4nm' },
    { time_tag: '2026-12-12T11:11:00Z', satellite: 18, flux: 5.1e-7, observed_flux: 5.2e-7, energy: '0.1-0.8nm' },
    { time_tag: '2026-12-12T11:12:00Z', satellite: 18, flux: 0, energy: '0.1-0.8nm' },
  ]);
  assert.equal(out.length, 1);
  assert.equal(out[0].flux, 5.1e-7);
});

test('classifyXray: classes A a X', () => {
  assert.equal(classifyXray(5.1e-7), 'B5.1');
  assert.equal(classifyXray(2.3e-6), 'C2.3');
  assert.equal(classifyXray(1.2e-5), 'M1.2');
  assert.equal(classifyXray(1e-4), 'X1.0');
  assert.equal(classifyXray(3e-9), 'A0.3');
  assert.equal(classifyXray(0), null);
  assert.equal(classifyXray(NaN), null);
});

test('downsample agrupa por janela com média ou máximo', () => {
  const pts = [0, 1, 2, 3, 4, 5].map((m) => ({ date: new Date(Date.UTC(2026, 11, 13, 10, m)), v: m }));
  assert.deepEqual(downsample(pts, 3, 'v').map((p) => p.v), [1, 4]);
  assert.deepEqual(downsample(pts, 3, 'v', 'max').map((p) => p.v), [2, 5]);
});

test('parseTime e isStale', () => {
  assert.equal(parseTime('2026-12-13 10:00:00').toISOString(), '2026-12-13T10:00:00.000Z');
  assert.equal(parseTime('2026-12-13T10:00:00-03:00').toISOString(), '2026-12-13T13:00:00.000Z');
  assert.equal(parseTime('lixo'), null);
  const d = new Date('2026-12-13T10:00:00Z');
  assert.equal(isStale(d, 30, d.getTime() + 29 * 60000), false);
  assert.equal(isStale(d, 30, d.getTime() + 31 * 60000), true);
});
