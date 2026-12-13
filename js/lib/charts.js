// Gráficos SVG próprios, sem dependências. Cada gráfico é redesenhado quando o contêiner muda de largura,
// mostra dica ao passar o mouse ou ao navegar com as setas do teclado, e vem acompanhado de tabela de dados.
import { fmtDayHour } from './format.js';

const NS = 'http://www.w3.org/2000/svg';
const el = (name, attrs = {}, text) => {
  const e = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  return e;
};

const M = { top: 14, right: 16, bottom: 28, left: 46 };

function timeTicks(t0, t1, width) {
  const hours = (t1 - t0) / 3600000;
  const stepH = [1, 2, 3, 6, 12, 24, 48].find((s) => hours / s <= Math.max(3, Math.floor(width / 110))) ?? 48;
  const step = stepH * 3600000;
  const ticks = [];
  for (let t = Math.ceil(t0 / step) * step; t <= t1; t += step) ticks.push(t);
  return ticks;
}

const axisDate = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });
const tickLabel = (t, spanHours) => {
  const parts = Object.fromEntries(axisDate.formatToParts(new Date(t)).map((p) => [p.type, p.value]));
  return spanHours > 30 ? `${parts.day}/${parts.month}` : `${parts.hour}h`;
};

/**
 * Gráfico temporal. type: 'bars' | 'line'.
 * opts: { data:[{date,value,...}], type, height, yMin, yMax, yLog, yTicks, yFormat, highlight(point)->bool,
 *         pointStyle(point)->'solid'|'outline', tooltip(point)->string[], label, bands:[{value,label}], nowLine }
 */
export function timeChart(container, opts) {
  const { data, type = 'line', height = 260, yLog = false, yFormat = (v) => String(v), highlight = () => false } = opts;
  const wrap = document.createElement('div');
  wrap.className = 'chart';
  const tip = document.createElement('div');
  tip.className = 'chart-tip'; tip.hidden = true; tip.setAttribute('aria-hidden', 'true');
  container.replaceChildren(wrap);
  wrap.append(tip);
  let svg;

  function draw() {
    const width = Math.max(280, Math.floor(wrap.clientWidth || container.clientWidth || 600));
    svg?.remove();
    svg = el('svg', { viewBox: `0 0 ${width} ${height}`, width, height, role: 'img', 'aria-label': opts.label, tabindex: '0', class: 'chart-svg' });
    const iw = width - M.left - M.right, ih = height - M.top - M.bottom;
    const t0 = data[0].date.getTime(), t1 = data[data.length - 1].date.getTime();
    const pad = type === 'bars' ? ((t1 - t0) / (data.length - 1 || 1)) / 2 : 0;
    const x = (t) => M.left + ((t - (t0 - pad)) / ((t1 + pad) - (t0 - pad) || 1)) * iw;
    const ys = data.map((d) => d.value);
    const yMin = opts.yMin ?? Math.min(...ys), yMax = opts.yMax ?? Math.max(...ys);
    const f = yLog ? Math.log10 : (v) => v;
    const y = (v) => M.top + ih - ((f(v) - f(yMin)) / (f(yMax) - f(yMin) || 1)) * ih;
    const yTicks = opts.yTicks ?? [yMin, yMax];

    for (const v of yTicks) {
      svg.append(el('line', { x1: M.left, x2: width - M.right, y1: y(v), y2: y(v), class: 'chart-grid' }));
      svg.append(el('text', { x: M.left - 8, y: y(v) + 4, class: 'chart-axis', 'text-anchor': 'end' }, yFormat(v)));
    }
    for (const band of opts.bands ?? []) {
      svg.append(el('line', { x1: M.left, x2: width - M.right, y1: y(band.value), y2: y(band.value), class: 'chart-band' }));
      svg.append(el('text', { x: width - M.right - 4, y: y(band.value) - 4, class: 'chart-axis chart-band-label', 'text-anchor': 'end' }, band.label));
    }
    const span = (t1 - t0) / 3600000;
    for (const t of timeTicks(t0, t1, width)) {
      svg.append(el('line', { x1: x(t), x2: x(t), y1: M.top + ih, y2: M.top + ih + 4, class: 'chart-tick' }));
      svg.append(el('text', { x: x(t), y: height - 8, class: 'chart-axis', 'text-anchor': 'middle' }, tickLabel(t, span)));
    }
    if (opts.nowLine) {
      const now = Date.now();
      if (now > t0 && now < t1) {
        svg.append(el('line', { x1: x(now), x2: x(now), y1: M.top, y2: M.top + ih, class: 'chart-now' }));
        svg.append(el('text', { x: x(now) + 4, y: M.top + 10, class: 'chart-axis' }, 'agora'));
      }
    }

    if (type === 'bars') {
      const bw = Math.max(2, (iw / data.length) * 0.72);
      for (const d of data) {
        const outline = opts.pointStyle?.(d) === 'outline';
        const cls = ['chart-bar', highlight(d) ? 'is-hot' : '', outline ? 'is-outline' : ''].join(' ').trim();
        const top = y(d.value);
        svg.append(el('rect', { x: x(d.date.getTime()) - bw / 2, y: top, width: bw, height: Math.max(1, M.top + ih - top), class: cls }));
      }
    } else {
      let path = '';
      data.forEach((d, i) => { path += `${i ? 'L' : 'M'}${x(d.date.getTime()).toFixed(1)} ${y(d.value).toFixed(1)}`; });
      svg.append(el('path', { d: path, class: 'chart-line' }));
      for (const d of data.filter(highlight)) svg.append(el('circle', { cx: x(d.date.getTime()), cy: y(d.value), r: 2.5, class: 'chart-dot is-hot' }));
    }

    const cursor = el('line', { y1: M.top, y2: M.top + ih, class: 'chart-cursor' });
    cursor.style.display = 'none';
    const marker = el('circle', { r: 4, class: 'chart-marker' });
    marker.style.display = 'none';
    svg.append(cursor, marker);

    let index = -1;
    const show = (i) => {
      index = Math.max(0, Math.min(data.length - 1, i));
      const d = data[index];
      const cx = x(d.date.getTime());
      cursor.setAttribute('x1', cx); cursor.setAttribute('x2', cx); cursor.style.display = '';
      marker.setAttribute('cx', cx); marker.setAttribute('cy', y(d.value)); marker.style.display = type === 'line' ? '' : 'none';
      tip.replaceChildren(...opts.tooltip(d).map((line, k) => { const s = document.createElement(k ? 'span' : 'strong'); s.textContent = line; return s; }));
      tip.hidden = false;
      const w = tip.offsetWidth;
      tip.style.left = `${Math.min(Math.max(cx - w / 2, 0), width - w)}px`;
      tip.style.top = `${Math.max(0, y(d.value) - tip.offsetHeight - 10)}px`;
    };
    const hide = () => { cursor.style.display = 'none'; marker.style.display = 'none'; tip.hidden = true; index = -1; };
    const nearest = (clientX) => {
      const rect = svg.getBoundingClientRect();
      const t = t0 - pad + ((clientX - rect.left - M.left) / iw) * ((t1 + pad) - (t0 - pad));
      let best = 0;
      data.forEach((d, i) => { if (Math.abs(d.date - t) < Math.abs(data[best].date - t)) best = i; });
      return best;
    };
    svg.addEventListener('pointermove', (e) => show(nearest(e.clientX)));
    svg.addEventListener('pointerleave', hide);
    svg.addEventListener('blur', hide);
    svg.addEventListener('keydown', (e) => {
      const keys = { ArrowLeft: -1, ArrowRight: 1, Home: -Infinity, End: Infinity };
      if (!(e.key in keys)) return;
      e.preventDefault();
      const step = keys[e.key];
      show(index < 0 ? (step < 0 ? data.length - 1 : 0) : Number.isFinite(step) ? index + step : step < 0 ? 0 : data.length - 1);
    });
    wrap.prepend(svg);
  }

  draw();
  let lastWidth = wrap.clientWidth;
  if ('ResizeObserver' in window) {
    new ResizeObserver(() => { if (wrap.clientWidth !== lastWidth) { lastWidth = wrap.clientWidth; draw(); } }).observe(wrap);
  }
}

/** Tabela de dados equivalente ao gráfico, em <details>, para leitores de tela e consulta precisa. */
export function dataTable(container, { caption, columns, rows }) {
  const details = document.createElement('details');
  details.className = 'data-details';
  const summary = document.createElement('summary');
  summary.textContent = 'Ver dados em tabela';
  const scroller = document.createElement('div');
  scroller.className = 'table-scroll';
  const table = document.createElement('table');
  const cap = document.createElement('caption'); cap.textContent = caption;
  const thead = table.createTHead().insertRow();
  for (const c of columns) { const th = document.createElement('th'); th.scope = 'col'; th.textContent = c; thead.append(th); }
  const tbody = table.createTBody();
  for (const r of rows) { const tr = tbody.insertRow(); for (const cell of r) tr.insertCell().textContent = cell; }
  table.prepend(cap);
  scroller.append(table);
  details.append(summary, scroller);
  container.append(details);
}

export { fmtDayHour };
