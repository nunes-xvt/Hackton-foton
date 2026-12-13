import { ENDPOINTS, SDO_CHANNELS, sdoUrl, fetchJson, parseKp, parseWind, parseXray, latestKp, kpToG, gLabel, classifyXray, downsample, isStale } from './lib/noaa.js';
import { fmtNumber, fmtDayHour, fmtDateTime, fmtHour, fmtAgo, fmtSci } from './lib/format.js';
import { timeChart, dataTable } from './lib/charts.js';
import { h, kv, unavailable } from './lib/dom.js';

const body = (id) => document.querySelector(`#${id} [data-body]`);
const STATUS = { observed: 'Observado', estimated: 'Estimado', predicted: 'Previsto' };
const sup = (n) => String(n).replace(/[-0-9]/g, (c) => '⁻⁰¹²³⁴⁵⁶⁷⁸⁹'['-0123456789'.indexOf(c)]);
const when = (d, maxMin) => `${fmtDateTime(d)} (Brasília)${isStale(d, maxMin) ? ` · desatualizado, ${fmtAgo(d)}` : ''}`;

function fail(ids, source) { for (const id of ids) body(id).replaceChildren(unavailable(source, run)); }

// ---------------- Kp ----------------
async function loadKp() {
  let series;
  try { series = parseKp(await fetchJson(ENDPOINTS.kpForecast)); }
  catch { series = parseKp(await fetchJson(ENDPOINTS.kp)); }
  const cur = latestKp(series);
  if (!cur) throw new Error('sem Kp');
  const g = kpToG(cur.kp);
  const day = series.filter((p) => p.status !== 'predicted' && Date.now() - p.date.getTime() <= 24 * 3600000);

  body('p-kp').replaceChildren(
    h('span', { class: `stat-big${g >= 1 ? ' is-hot' : ''}` }, fmtNumber(cur.kp, 2)),
    h('span', { class: 'stat-sub' }, gLabel(g)),
    h('div', { class: 'g-scale', role: 'img', 'aria-label': `Escala G: nível atual G${g}` },
      [0, 1, 2, 3, 4, 5].map((n) => h('span', { class: n === g ? 'is-active' : '' }, `G${n}`))),
    kv([
      ['Situação', STATUS[cur.status]],
      ['Medição', when(cur.date, 6 * 60)],
      ['Kp máx. em 24 h', day.length ? fmtNumber(Math.max(...day.map((p) => p.kp)), 2) : '—'],
    ]),
    h('p', { class: 'note', style: 'margin-top:14px' }, 'Escala G derivada do Kp pela regra da NOAA (G1 = Kp 5 … G5 = Kp 9).'));

  const chartBox = h('div');
  const legend = h('div', { class: 'chart-legend' },
    h('span', {}, h('i'), 'Observado ou estimado'), h('span', {}, h('i', { class: 'hot' }), 'Kp 5 ou mais (G1 ou acima)'), h('span', {}, h('i', { class: 'pred' }), 'Previsto pela NOAA'));
  body('p-kp-chart').replaceChildren(chartBox, legend);
  const data = series.map((p) => ({ date: p.date, value: p.kp, status: p.status }));
  timeChart(chartBox, {
    data, type: 'bars', height: 260, yMin: 0, yMax: 9, yTicks: [0, 3, 5, 7, 9], yFormat: (v) => String(v),
    bands: [{ value: 5, label: 'G1' }], nowLine: true,
    highlight: (d) => d.value >= 5, pointStyle: (d) => (d.status === 'predicted' ? 'outline' : 'solid'),
    label: `Gráfico de barras do índice Kp, de ${fmtDayHour(data[0].date)} a ${fmtDayHour(data.at(-1).date)}. Último valor ${STATUS[cur.status].toLowerCase()}: ${fmtNumber(cur.kp, 2)}. Use as setas para explorar.`,
    tooltip: (d) => [fmtDayHour(d.date), `Kp ${fmtNumber(d.value, 2)} · ${STATUS[d.status]}`, kpToG(d.value) >= 1 ? gLabel(kpToG(d.value)) : 'Sem tempestade'],
  });
  dataTable(body('p-kp-chart'), { caption: 'Kp a cada 3 horas (horário de Brasília)', columns: ['Horário', 'Kp', 'Situação', 'Escala G'], rows: [...data].reverse().map((d) => [fmtDayHour(d.date), fmtNumber(d.value, 2), STATUS[d.status], `G${kpToG(d.value)}`]) });
}

// ---------------- vento solar ----------------
async function loadWind() {
  const wind = parseWind(await fetchJson(ENDPOINTS.windDay));
  const last = wind.at(-1);
  if (!last) throw new Error('sem vento');
  const peak = wind.reduce((m, p) => (p.speed > m.speed ? p : m));
  body('p-wind').replaceChildren(
    h('span', { class: 'stat-big' }, fmtNumber(last.speed, 0)),
    h('span', { class: 'stat-sub' }, 'quilômetros por segundo'),
    kv([
      ['Densidade', last.density === null ? 'indisponível' : `${fmtNumber(last.density, 1)} p/cm³`],
      ['Medição', when(last.date, 30)],
      ['Máx. em 24 h', `${fmtNumber(peak.speed, 0)} km/s`],
    ]));
  const points = downsample(wind, 10, 'speed').map((p) => ({ date: p.date, value: p.speed }));
  const lo = Math.max(0, Math.floor((Math.min(...points.map((p) => p.value)) * 0.95) / 100) * 100);
  const hi = Math.ceil((Math.max(...points.map((p) => p.value)) * 1.05) / 100) * 100;
  const box = h('div');
  body('p-wind-chart').replaceChildren(box);
  timeChart(box, {
    data: points, type: 'line', height: 240, yMin: lo, yMax: hi, yTicks: [lo, lo + (hi - lo) / 3, lo + (2 * (hi - lo)) / 3, hi].map(Math.round), yFormat: (v) => `${v}`,
    label: `Gráfico da velocidade do vento solar nas últimas 24 horas, médias de 10 minutos. Último valor ${fmtNumber(last.speed, 0)} quilômetros por segundo.`,
    tooltip: (d) => [fmtDayHour(d.date), `${fmtNumber(d.value, 0)} km/s`, 'média de 10 min'],
  });
  body('p-wind-chart').append(h('p', { class: 'note', style: 'margin-top:10px' }, 'Eixo em km/s. Médias de 10 minutos calculadas a partir dos dados de 1 minuto.'));
  dataTable(body('p-wind-chart'), { caption: 'Velocidade média a cada 10 minutos', columns: ['Horário', 'km/s'], rows: [...points].reverse().map((d) => [fmtDayHour(d.date), fmtNumber(d.value, 0)]) });
}

// ---------------- raios X ----------------
async function loadXray() {
  const xr = parseXray(await fetchJson(ENDPOINTS.xray));
  const last = xr.at(-1);
  if (!last) throw new Error('sem raios X');
  const peak = xr.reduce((m, p) => (p.flux > m.flux ? p : m));
  const cls = classifyXray(last.flux);
  const hot = last.flux >= 1e-5;
  body('p-xray').replaceChildren(
    h('span', { class: `stat-big${hot ? ' is-hot' : ''}` }, cls),
    h('span', { class: 'stat-sub' }, `Fluxo de ${fmtSci(last.flux)} W/m²`),
    kv([
      ['Pico em 24 h', `${classifyXray(peak.flux)} às ${fmtHour(peak.date)}`],
      ['Medição', when(last.date, 30)],
      ['Banda', '0,1–0,8 nm (GOES)'],
    ]),
    h('p', { class: 'note', style: 'margin-top:14px' }, 'Classe A a X, em escala logarítmica: cada letra é dez vezes mais intensa que a anterior.'));
  const points = downsample(xr, 5, 'flux', 'max').map((p) => ({ date: p.date, value: p.flux }));
  const box = h('div');
  body('p-xray-chart').replaceChildren(box);
  timeChart(box, {
    data: points, type: 'line', height: 240, yLog: true, yMin: 1e-8, yMax: 1e-3, yTicks: [1e-8, 1e-7, 1e-6, 1e-5, 1e-4, 1e-3],
    yFormat: (v) => `10${sup(Math.round(Math.log10(v)))}`, highlight: (d) => d.value >= 1e-5,
    bands: [{ value: 1e-7, label: 'B' }, { value: 1e-6, label: 'C' }, { value: 1e-5, label: 'M' }, { value: 1e-4, label: 'X' }],
    label: `Gráfico do fluxo de raios X solares nas últimas 24 horas, em escala logarítmica. Classe atual ${cls}; pico ${classifyXray(peak.flux)}.`,
    tooltip: (d) => [fmtDayHour(d.date), `Classe ${classifyXray(d.value)}`, `${fmtSci(d.value)} W/m²`, 'máximo em 5 min'],
  });
  body('p-xray-chart').append(h('p', { class: 'note', style: 'margin-top:10px' }, 'Eixo em W/m². Cada ponto é o máximo em 5 minutos; pontos laranja indicam classe M ou X.'));
  dataTable(body('p-xray-chart'), { caption: 'Fluxo máximo a cada 5 minutos', columns: ['Horário', 'Classe', 'W/m²'], rows: [...points].reverse().map((d) => [fmtDayHour(d.date), classifyXray(d.value), fmtSci(d.value)]) });
}

// ---------------- imagem SDO ----------------
const sdoImg = document.getElementById('sdo-img');
const sdoFallback = document.getElementById('sdo-fallback');
function setChannel(id) {
  const ch = SDO_CHANNELS.find((c) => c.id === id) ?? SDO_CHANNELS[0];
  document.querySelectorAll('[data-ch]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.ch === ch.id)));
  sdoFallback.hidden = true; sdoImg.hidden = false;
  sdoImg.alt = `Imagem recente do Sol em ultravioleta extremo, canal de ${ch.label}, captada pelo Solar Dynamics Observatory da NASA.`;
  sdoImg.src = `${sdoUrl(ch.id)}?t=${Math.floor(Date.now() / 900000)}`;
  document.getElementById('sdo-note').textContent = `${ch.label}: ${ch.note}.`;
}
sdoImg.addEventListener('error', () => { sdoImg.hidden = true; sdoFallback.hidden = false; });
document.querySelectorAll('[data-ch]').forEach((b) => b.addEventListener('click', () => setChannel(b.dataset.ch)));
setChannel('0304');

// ---------------- ciclo de atualização ----------------
let running = false;
let lastRun = 0;
async function run() {
  if (running) return;
  running = true;
  const btn = document.getElementById('refresh');
  btn.disabled = true;
  const jobs = [
    [loadKp, ['p-kp', 'p-kp-chart'], 'NOAA SWPC (índice Kp)'],
    [loadWind, ['p-wind', 'p-wind-chart'], 'NOAA SWPC (vento solar)'],
    [loadXray, ['p-xray', 'p-xray-chart'], 'NOAA SWPC (raios X do GOES)'],
  ];
  await Promise.all(jobs.map(async ([fn, ids, source]) => { try { await fn(); } catch (err) { console.warn(source, err); fail(ids, source); } }));
  lastRun = Date.now();
  document.getElementById('cycle').textContent = `Última consulta às ${fmtHour(new Date())} (Brasília). Atualização automática a cada 5 minutos.`;
  btn.disabled = false;
  running = false;
}
document.getElementById('refresh').addEventListener('click', () => { run(); setChannel(document.querySelector('[data-ch][aria-pressed="true"]').dataset.ch); });
setInterval(() => { if (document.visibilityState === 'visible') run(); }, 300000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Date.now() - lastRun > 300000) run(); });
run();
