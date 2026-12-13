import { ENDPOINTS, fetchJson, parseKp, parseWind, latestKp, kpToG, gLabel, isStale } from './lib/noaa.js';
import { fmtNumber, fmtDayHour, fmtHour } from './lib/format.js';

const $ = (id) => document.getElementById(id);

// Imagem do Sol: se a NASA não responder, mostra aviso em vez de espaço vazio.
const img = $('sun-img');
const showFallback = () => { img.hidden = true; $('sun-fallback').hidden = false; };
img.addEventListener('error', showFallback);
if (img.complete && img.naturalWidth === 0) showFallback();

const unavailable = (valueId, metaId, text = 'Indisponível') => { $(valueId).textContent = '—'; $(metaId).textContent = text; };

async function loadKp() {
  let series;
  try { series = parseKp(await fetchJson(ENDPOINTS.kpForecast)); }
  catch { series = parseKp(await fetchJson(ENDPOINTS.kp)); }
  const cur = latestKp(series);
  if (!cur) throw new Error('sem Kp');
  const g = kpToG(cur.kp);
  $('r-kp').textContent = fmtNumber(cur.kp, 2);
  $('r-kp').classList.toggle('is-hot', g >= 1);
  $('r-kp-meta').textContent = `${cur.status === 'observed' ? 'Observado' : 'Estimado'} · ${fmtDayHour(cur.date)}${isStale(cur.date, 6 * 60) ? ' · desatualizado' : ''}`;
  $('r-g').textContent = `G${g}`;
  $('r-g').classList.toggle('is-hot', g >= 1);
  $('r-g-meta').textContent = `${gLabel(g)} · derivada do Kp`;

  const now = Date.now();
  const ahead = series.filter((p) => p.status === 'predicted' && p.date.getTime() > now && p.date.getTime() <= now + 72 * 3600000);
  if (!ahead.length) { unavailable('r-fc', 'r-fc-meta', 'Sem previsão publicada'); return; }
  const peak = ahead.reduce((m, p) => (p.kp > m.kp ? p : m));
  const pg = kpToG(peak.kp);
  $('r-fc').textContent = fmtNumber(peak.kp, 2);
  $('r-fc').classList.toggle('is-hot', pg >= 1);
  $('r-fc-meta').textContent = `${pg >= 1 ? `G${pg} previsto` : 'Sem tempestade prevista'} · ${fmtDayHour(peak.date)}`;
}

async function loadWind() {
  const wind = parseWind(await fetchJson(ENDPOINTS.windRecent));
  const last = wind.at(-1);
  if (!last) throw new Error('sem vento');
  $('r-wind').replaceChildren(document.createTextNode(fmtNumber(last.speed, 0)), Object.assign(document.createElement('small'), { textContent: ' km/s' }));
  $('r-wind-meta').textContent = `${fmtDayHour(last.date)}${isStale(last.date, 30) ? ' · desatualizado' : ''}`;
}

const results = await Promise.allSettled([loadKp(), loadWind()]);
if (results[0].status === 'rejected') { unavailable('r-kp', 'r-kp-meta'); unavailable('r-g', 'r-g-meta', 'Indisponível'); unavailable('r-fc', 'r-fc-meta'); }
if (results[1].status === 'rejected') unavailable('r-wind', 'r-wind-meta');
$('r-updated').textContent = results.every((r) => r.status === 'rejected')
  ? 'fonte indisponível no momento; nenhum valor foi estimado'
  : `consultado às ${fmtHour(new Date())} (Brasília)`;
