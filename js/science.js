// Tabelas de parâmetros geradas a partir do próprio modelo, para a documentação nunca divergir do código.
import { SECTORS, PREPARATION, BENEFITS, LOSS_PER_LEVEL, MAX_LOSS } from './lib/model.js';
import { fmtNumber } from './lib/format.js';
import { h } from './lib/dom.js';

const table = (caption, head, rows, numFrom = 1) => h('div', { class: 'wide-table' }, h('table', {},
  h('caption', {}, caption),
  h('thead', {}, h('tr', {}, head.map((c, i) => h('th', { scope: 'col', class: i >= numFrom ? 'num' : '' }, c)))),
  h('tbody', {}, rows.map((r) => h('tr', {}, r.map((c, i) => h('td', { class: i >= numFrom ? 'num' : '' }, c)))))));

const out = document.getElementById('model-tables');
out.replaceChildren(
  h('p', { class: 'note' }, `Constantes: ${LOSS_PER_LEVEL} pontos de perda por nível G (antes dos pesos); perda máxima de ${MAX_LOSS} pontos. Todos os valores abaixo são hipóteses didáticas.`),
  table('Peso de cada setor e medida preventiva associada', ['Setor', 'Peso', 'Medida preventiva'],
    SECTORS.map((s) => [s.name, fmtNumber(s.weight, 2), s.measure]), 1),
  table('Fator de preparação da infraestrutura (multiplica a perda inicial)', ['Nível de preparação', 'Fator'],
    PREPARATION.map((p) => [p.name, fmtNumber(p.factor, 2)]), 1),
  table('Fração da perda do setor (linha) recuperada por cada medida (coluna)', ['Setor', ...SECTORS.map((s) => s.name)],
    BENEFITS.map((row, i) => [SECTORS[i].name, ...row.map((b) => (b === 0 ? '—' : fmtNumber(b, 2)))]), 1),
);
