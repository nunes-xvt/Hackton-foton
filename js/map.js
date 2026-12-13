import { CITIES } from './lib/cities.js';
import { geomagneticLatitude, geomagneticIsoline } from './lib/geo.js';
import { GSCALE } from './lib/gscale.js';
import { fmtNumber } from './lib/format.js';
import { h } from './lib/dom.js';

const NS = 'http://www.w3.org/2000/svg';
const s = (name, attrs = {}, text) => { const e = document.createElementNS(NS, name); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); if (text !== undefined) e.textContent = text; return e; };
const mapBox = document.getElementById('map');

// Posição do rótulo de cada cidade: [dx, dy, âncora]
const LABELS = {
  'sao-paulo': [-9, 14, 'end'], 'rio-de-janeiro': [9, 14, 'start'], 'brasilia': [-9, 4, 'end'], 'belo-horizonte': [9, 4, 'start'],
  'curitiba': [-9, 4, 'end'], 'porto-alegre': [-9, 4, 'end'], 'salvador': [9, 4, 'start'], 'recife': [-9, 4, 'end'],
  'fortaleza': [-9, 4, 'end'], 'belem': [9, 4, 'start'], 'manaus': [9, 4, 'start'], 'montreal': [9, 4, 'start'],
};
const VIEWS = { brasil: { lon: [-75, -32], lat: [-34, 6], label: 'Brasil' }, americas: { lon: [-125, -30], lat: [-40, 60], label: 'Américas' } };

let geo, svg, selected = 'sao-paulo', view = 'brasil';

try {
  const res = await fetch('data/americas.json');
  if (!res.ok) throw new Error('HTTP ' + res.status);
  geo = await res.json();
} catch {
  mapBox.replaceChildren(h('div', { class: 'panel-body' }, h('div', { class: 'state state--error', role: 'alert' }, h('strong', {}, 'Mapa indisponível'), h('p', {}, 'Não foi possível carregar os contornos geográficos. A tabela de cidades e os efeitos da escala G continuam disponíveis.'))));
}

const { lonMin, latMax, pxPerDeg } = geo?.extent ?? {};
const px = (lon, lat) => [(lon - lonMin) * pxPerDeg, (latMax - lat) * pxPerDeg];

function buildMap() {
  svg = s('svg', { class: 'map-svg', role: 'group', 'aria-label': 'Mapa com linhas de latitude geomagnética e cidades de referência' });
  const clip = s('clipPath', { id: 'clip-extent' }, undefined);
  clip.append(s('rect', { x: 0, y: 0, width: geo.width, height: geo.height }));
  svg.append(s('defs', {}), clip);
  svg.append(s('path', { d: geo.path, class: 'map-land', 'clip-path': 'url(#clip-extent)' }));

  const iso = s('g', { class: 'iso' });
  const e = geo.extent;
  for (let target = -60; target <= 60; target += 10) {
    const pts = geomagneticIsoline(target, e.lonMin, e.lonMax, e.latMin, e.latMax, 1);
    let d = ''; let pen = false;
    pts.forEach((p) => { if (!p) { pen = false; return; } const [x, y] = px(p[0], p[1]); d += `${pen ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`; pen = true; });
    if (!d) continue;
    iso.append(s('path', { d, class: 'map-iso' }));
    iso.append(s('text', { class: 'map-iso-label', 'data-iso': target }, `${target > 0 ? '+' : target < 0 ? '−' : ''}${Math.abs(target)}°`));
  }
  svg.append(iso);

  const cities = s('g');
  for (const c of CITIES) {
    const [x, y] = px(c.lon, c.lat);
    const [dx, dy, anchor] = LABELS[c.id] ?? [9, 4, 'start'];
    const g = s('g', { tabindex: '0', role: 'button', 'aria-label': `${c.name}: selecionar`, 'data-city': c.id });
    g.append(s('circle', { cx: x, cy: y, r: 5.5, class: `city-dot${c.note ? ' is-ref' : ''}` }), s('text', { x: x + dx, y: y + dy, 'text-anchor': anchor, class: `city-label${c.note ? ' is-ref-label' : ''}` }, c.name.replace(' (Canadá)', '')));
    g.addEventListener('click', () => select(c.id));
    g.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); select(c.id); } });
    cities.append(g);
  }
  svg.append(cities);
  svg.append(s('rect', { x: 0.5, y: 0.5, width: geo.width - 1, height: geo.height - 1, class: 'map-frame' }));
  mapBox.replaceChildren(svg);
  applyView();
}

function applyView() {
  const v = VIEWS[view];
  const [x0, y0] = px(v.lon[0], v.lat[1]); const [x1, y1] = px(v.lon[1], v.lat[0]);
  svg.setAttribute('viewBox', `${x0} ${y0} ${x1 - x0} ${y1 - y0}`);
  // tamanhos em unidades do mapa, compensando o zoom da vista para manter o texto legível
  const k = geo.width / (x1 - x0);
  svg.style.setProperty('--k', String(1 / k));
  svg.querySelectorAll('.city-dot').forEach((c) => c.setAttribute('r', (5.5 / k).toFixed(2)));
  svg.querySelectorAll('.city-label').forEach((l) => { const g = l.parentNode; const [dx, dy, anchor] = LABELS[g.dataset.city] ?? [9, 4, 'start']; const c = g.firstChild; l.setAttribute('x', Number(c.getAttribute('cx')) + dx / k); l.setAttribute('y', Number(c.getAttribute('cy')) + dy / k); });
  // rótulos das isolinhas junto à borda esquerda da vista atual
  svg.querySelectorAll('.map-iso-label').forEach((t, i) => {
    const target = Number(t.dataset.iso);
    const pts = geomagneticIsoline(target, v.lon[0], v.lon[1], v.lat[0], v.lat[1], 1).filter(Boolean);
    if (!pts.length) { t.setAttribute('visibility', 'hidden'); return; }
    const [x, y] = px(pts[0][0], pts[0][1]);
    t.setAttribute('visibility', 'visible'); t.setAttribute('x', x + 4); t.setAttribute('y', y - 4);
  });
  svg.dataset.view = view;
  document.querySelectorAll('[data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === view)));
}

function select(id) {
  selected = id;
  const c = CITIES.find((x) => x.id === id);
  if (svg && c.id === 'montreal' && view !== 'americas') { view = 'americas'; applyView(); }
  svg?.querySelectorAll('[data-city]').forEach((g) => { g.firstChild.classList.toggle('is-selected', g.dataset.city === id); g.classList.toggle('is-selected', g.dataset.city === id); });
  document.querySelectorAll('#cities tbody tr').forEach((tr) => tr.setAttribute('aria-selected', String(tr.dataset.city === id)));
  const gl = geomagneticLatitude(c.lat, c.lon);
  const fmtCoord = (n, pos, neg) => `${fmtNumber(Math.abs(n), 2)}° ${n >= 0 ? pos : neg}`;
  document.getElementById('city-detail').replaceChildren(
    h('strong', {}, c.name), `: ${fmtCoord(c.lat, 'N', 'S')}, ${fmtCoord(c.lon, 'L', 'O')}; latitude geomagnética aproximada de ${fmtNumber(gl, 1)}°. `,
    c.note ? `${c.note}. ` : '', 'Valor calculado, não medido.');
}

// ---- tabela de cidades ----
const tbody = document.querySelector('#cities tbody');
for (const c of CITIES) {
  const gl = geomagneticLatitude(c.lat, c.lon);
  tbody.append(h('tr', { 'data-city': c.id }, h('td', {}, h('button', { type: 'button', onclick: () => select(c.id) }, c.name)), h('td', { class: 'num' }, `${fmtNumber(gl, 1)}°`)));
}

// ---- seletor de vista ----
if (geo) {
  const tabs = h('div', { class: 'tabs', role: 'group', 'aria-label': 'Região exibida', style: 'margin:12px 20px' },
    Object.entries(VIEWS).map(([id, v]) => h('button', { type: 'button', 'data-view': id, 'aria-pressed': String(id === view), onclick: () => { view = id; applyView(); } }, v.label)));
  mapBox.before(tabs);
  buildMap();
}

// ---- efeitos NOAA por nível G ----
const sel = document.getElementById('g-sel');
const fx = document.getElementById('effects');
function showG(g) {
  const d = GSCALE.find((x) => x.g === g);
  sel.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.g) === g)));
  fx.replaceChildren(...[
    ['Nível', `G${d.g} · ${d.name} (Kp ${d.kp})`], ['Redes elétricas', d.grid], ['Satélites e espaçonaves', d.space], ['Outros sistemas', d.other], ['Frequência média', d.freq],
  ].map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v))));
}
sel.replaceChildren(...GSCALE.map((d) => h('button', { type: 'button', 'data-g': d.g, 'aria-label': `G${d.g}, ${d.name}`, onclick: () => showG(d.g) }, `G${d.g}`)));
showG(4);
select(selected);
