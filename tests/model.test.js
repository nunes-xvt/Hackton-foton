import test from 'node:test';
import assert from 'node:assert/strict';
import { SECTORS, PREPARATION, BENEFITS, simulate, average, weakest, encodeState, decodeState, defaultState } from '../js/lib/model.js';
import { geomagneticLatitude, geomagneticIsoline } from '../js/lib/geo.js';
import { CITIES } from '../js/lib/cities.js';

const none = SECTORS.map(() => false), all = SECTORS.map(() => true);

test('simulador cobre os seis setores pedidos', () => {
  assert.deepEqual(SECTORS.map((s) => s.name), ['Energia elétrica', 'Telecomunicações', 'Hospitais', 'Transporte', 'Sistemas financeiros', 'Abastecimento']);
  assert.equal(BENEFITS.length, SECTORS.length);
  assert.ok(BENEFITS.every((r) => r.length === SECTORS.length));
});

test('índices ficam entre 0 e 100 em todas as combinações', () => {
  for (let g = 1; g <= 5; g++) for (let p = 0; p < 3; p++) for (let m = 0; m < 64; m++) {
    const measures = SECTORS.map((_, i) => Boolean(m & (1 << i)));
    for (const r of simulate(g, p, measures)) {
      assert.ok(r.before >= 0 && r.before <= 100 && r.after >= 0 && r.after <= 100, JSON.stringify(r));
      assert.ok(r.after >= r.before, 'medidas nunca pioram o índice');
    }
  }
});

test('nenhuma linha da matriz recupera mais do que 100% da perda', () => {
  for (const row of BENEFITS) assert.ok(row.reduce((a, b) => a + b, 0) <= 1);
});

test('sem medidas, depois == antes; com todas, melhora em todos os setores', () => {
  assert.ok(simulate(4, 1, none).every((r) => r.after === r.before));
  assert.ok(simulate(4, 1, all).every((r) => r.after > r.before));
});

test('mais intensidade piora; mais preparação melhora', () => {
  const lo = average(simulate(1, 1, none), 'before'), hi = average(simulate(5, 1, none), 'before');
  assert.ok(hi < lo);
  const [baixo, medio, alto] = [0, 1, 2].map((p) => average(simulate(4, p, none), 'before'));
  assert.ok(baixo < medio && medio < alto);
  assert.equal(PREPARATION.length, 3);
});

test('weakest devolve o menor índice com medidas', () => {
  const rows = simulate(5, 0, none);
  assert.equal(weakest(rows).after, Math.min(...rows.map((r) => r.after)));
});

test('estado compartilhável: ida e volta e entradas inválidas', () => {
  const s = { city: 'brasilia', g: 2, prep: 2, measures: [true, false, true, false, true, false] };
  assert.deepEqual(decodeState('?' + encodeState(s), () => true), s);
  assert.deepEqual(decodeState('?g=99&prep=x&medidas=zz&cidade=nada', () => false), defaultState());
});

test('latitude geomagnética: ordem de grandeza coerente', () => {
  const by = (id) => CITIES.find((c) => c.id === id);
  const sp = geomagneticLatitude(by('sao-paulo').lat, by('sao-paulo').lon);
  const mtl = geomagneticLatitude(by('montreal').lat, by('montreal').lon);
  assert.ok(sp > -18 && sp < -12, `São Paulo ${sp}`);
  assert.ok(mtl > 52 && mtl < 58, `Montreal ${mtl}`);
  assert.ok(Math.abs(geomagneticLatitude(80.7, -72.7) - 90) < 0.01); // o próprio polo
});

test('isolinhas: cada ponto tem a latitude geomagnética pedida', () => {
  for (const target of [-30, -10, 0, 30, 50]) {
    const pts = geomagneticIsoline(target, -125, -30, -40, 60, 5).filter(Boolean);
    assert.ok(pts.length > 5, `isolinha ${target}`);
    for (const [lon, lat] of pts) assert.ok(Math.abs(geomagneticLatitude(lat, lon) - target) < 0.01);
  }
});
