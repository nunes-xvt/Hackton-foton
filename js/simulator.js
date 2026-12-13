import { SECTORS, PREPARATION, simulate, average, weakest, encodeState, decodeState } from './lib/model.js';
import { CITIES, cityById } from './lib/cities.js';
import { geomagneticLatitude } from './lib/geo.js';
import { G_LABELS } from './lib/noaa.js';
import { fmtNumber } from './lib/format.js';
import { h } from './lib/dom.js';

const $ = (id) => document.getElementById(id);
const state = decodeState(location.search, (id) => CITIES.some((c) => c.id === id));
let saved = null; // { label, after: number[] }

// ---- montagem dos controles ----
$('city').replaceChildren(...CITIES.map((c) => h('option', { value: c.id }, c.name)));
$('measures').replaceChildren(...SECTORS.map((s, i) => {
  const [title, detail] = s.measure.split(' (');
  return h('label', { class: 'check' }, h('input', { type: 'checkbox', 'data-i': i }), h('span', {}, title, h('small', {}, detail ? detail.replace(')', '') : '')));
}));

// ---- linhas dos setores (criadas uma vez; atualizadas para animar as barras) ----
const rows = SECTORS.map((s) => {
  const before = h('div', { class: 'fill' });
  const after = h('div', { class: 'fill after' });
  const mark = h('span', { class: 'mark', hidden: true });
  const vBefore = h('span'); const vAfter = h('span', { class: 'after' }); const vSaved = h('span', { class: 'saved', hidden: true });
  const loss = h('small');
  const bars = h('div', { class: 'bars', role: 'img' }, h('div', { class: 'track' }, before), h('div', { class: 'track' }, after, mark));
  $('sectors').append(h('div', { class: 'sector' }, h('div', { class: 'sector-name' }, s.name, loss), bars, h('div', { class: 'sector-values' }, vBefore, vAfter, vSaved)));
  return { before, after, mark, vBefore, vAfter, vSaved, loss, bars, name: s.name };
});

function sync() {
  $('city').value = state.city;
  $('severity').value = String(state.g);
  document.querySelectorAll('input[name=prep]').forEach((r) => { r.checked = Number(r.value) === state.prep; });
  document.querySelectorAll('#measures input').forEach((c) => { c.checked = state.measures[Number(c.dataset.i)]; });
}

function render() {
  const { g, prep, measures } = state;
  const city = cityById(state.city);
  const res = simulate(g, prep, measures);
  const gl = geomagneticLatitude(city.lat, city.lon);
  const prepName = PREPARATION[prep].name.toLowerCase();
  const gName = G_LABELS[g];

  $('severity-out').textContent = gName;
  $('context').textContent = `${city.name} · ${gName} · preparação ${prepName}`;
  $('city-note').textContent = `Latitude geomagnética aproximada: ${fmtNumber(gl, 0)}° (cálculo informativo; não entra no índice).${city.note ? ' ' + city.note + '.' : ''}`;

  const b = average(res, 'before'), a = average(res, 'after');
  $('avg-before').textContent = b;
  $('avg-after').textContent = a;
  $('avg-gain').replaceChildren(document.createTextNode(`+${a - b}`), h('small', {}, 'pontos'));

  res.forEach((r, i) => {
    const row = rows[i];
    row.before.style.width = `${r.before}%`;
    row.after.style.width = `${r.after}%`;
    row.vBefore.textContent = r.before;
    row.vAfter.textContent = r.after;
    row.loss.textContent = `perda inicial ${fmtNumber(r.loss, 0)} pts`;
    const sv = saved?.after[i];
    row.mark.hidden = sv === undefined; row.vSaved.hidden = sv === undefined;
    if (sv !== undefined) { row.mark.style.left = `calc(${sv}% - 1px)`; row.vSaved.textContent = `salvo ${sv}`; }
    row.bars.setAttribute('aria-label', `${r.name}: ${r.before} sem medidas, ${r.after} com medidas${sv !== undefined ? `, ${sv} no cenário salvo` : ''}`);
  });
  $('legend-saved').hidden = !saved;
  $('clear-saved').hidden = !saved;
  if (saved) $('legend-saved').lastChild.textContent = `Cenário salvo (com medidas): ${saved.label}`;

  // leitura do cenário: frase gerada a partir dos números, sem texto genérico
  const weak = weakest(res);
  const parts = [`Neste cenário, o setor mais frágil é ${weak.name.toLowerCase()}, com índice ${weak.after} mesmo com as medidas marcadas.`];
  if (!measures.some(Boolean)) parts.push('Sem nenhuma medida marcada, os índices com e sem medidas são iguais.');
  else parts.push(`O índice médio vai de ${b} para ${a} com as medidas marcadas.`);
  const missing = measures.map((m, i) => (m ? null : i)).filter((i) => i !== null).map((i) => {
    const next = measures.map((m, j) => m || j === i);
    return { i, gain: average(simulate(g, prep, next), 'after') - a };
  }).sort((x, y) => y.gain - x.gain)[0];
  if (missing && missing.gain > 0) parts.push(`Entre as medidas desmarcadas, a de maior efeito sobre a média é “${SECTORS[missing.i].measure.split(' (')[0].toLowerCase()}” (+${missing.gain} ponto${missing.gain > 1 ? 's' : ''}).`);
  $('reading').textContent = parts.join(' ');

  history.replaceState(null, '', `${location.pathname}?${encodeState(state)}`);
}

// ---- eventos ----
$('city').addEventListener('change', (e) => { state.city = e.target.value; render(); });
$('severity').addEventListener('input', (e) => { state.g = Number(e.target.value); render(); });
document.querySelectorAll('input[name=prep]').forEach((r) => r.addEventListener('change', () => { state.prep = Number(r.value); render(); }));
$('measures').addEventListener('change', (e) => { state.measures[Number(e.target.dataset.i)] = e.target.checked; render(); });
$('all-on').addEventListener('click', () => { state.measures = SECTORS.map(() => true); sync(); render(); });
$('all-off').addEventListener('click', () => { state.measures = SECTORS.map(() => false); sync(); render(); });

const say = (t) => { $('sim-status').textContent = t; };
$('save').addEventListener('click', () => {
  const res = simulate(state.g, state.prep, state.measures);
  saved = { label: `${cityById(state.city).name}, G${state.g}, preparação ${PREPARATION[state.prep].name.toLowerCase()}`, after: res.map((r) => r.after) };
  say('Cenário salvo. Altere os parâmetros para comparar.'); render();
});
$('clear-saved').addEventListener('click', () => { saved = null; say('Comparação removida.'); render(); });
$('copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(location.href); say('Link copiado.'); }
  catch { say('Não foi possível copiar; copie o endereço da barra do navegador.'); }
});

sync();
render();
