import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const PAGES = ['index.html', 'monitoramento.html', 'simulador.html', 'mapa-de-riscos.html', 'preparacao.html', 'ciencia.html', 'sobre.html'];
const NAV = ['Início', 'Monitoramento', 'Simulador', 'Mapa de riscos', 'Preparação', 'Ciência', 'Sobre o projeto'];
const walk = (dir) => fs.readdirSync(path.join(root, dir)).flatMap((n) => (fs.statSync(path.join(root, dir, n)).isDirectory() ? walk(path.join(dir, n)) : [path.join(dir, n)]));
const jsFiles = walk('js');
const shared = (html, tag) => html.match(new RegExp(`<${tag}[\\s\\S]*?</${tag}>`))[0].replace(/ aria-current="page"/, '');

test('as sete páginas existem, em pt-BR, com menu completo e página atual marcada', () => {
  for (const f of PAGES) {
    const html = read(f);
    assert.match(html, /<html lang="pt-BR"/, f);
    assert.match(html, /<meta name="viewport"/, f);
    assert.match(html, /class="skip-link" href="#conteudo"/, f);
    assert.match(html, /<main id="conteudo"/, f);
    const links = [...html.match(/<ul class="nav-list">[\s\S]*?<\/ul>/)[0].matchAll(/<a href="([^"]+)"( aria-current="page")?>([^<]+)<\/a>/g)];
    assert.deepEqual(links.map((m) => m[3]), NAV, f);
    assert.deepEqual(links.map((m) => m[1]), PAGES, f);
    const current = links.filter((m) => m[2]);
    assert.equal(current.length, 1, f);
    assert.equal(current[0][1], f, f);
  }
});

test('cabeçalho e rodapé são idênticos em todas as páginas', () => {
  const [h0, f0] = [shared(read(PAGES[0]), 'header'), shared(read(PAGES[0]), 'footer')];
  for (const f of PAGES.slice(1)) { assert.equal(shared(read(f), 'header'), h0, f); assert.equal(shared(read(f), 'footer'), f0, f); }
});

test('página inicial traz o texto pedido', () => {
  const html = read('index.html');
  assert.match(html, /O Sol não avisa <em>duas vezes\.<\/em>/);
  assert.ok(html.includes('Monitore a atividade solar, simule seus impactos e descubra como podemos preparar nossas cidades para eventos geomagnéticos extremos.'));
  assert.ok(html.includes('>Simular um apagão<') && html.includes('>Monitorar atividade solar<'));
  assert.match(html, /NASA\/SDO/);
});

test('todo link e recurso local existe', () => {
  for (const f of PAGES) {
    const html = read(f);
    for (const m of html.matchAll(/(?:href|src)="([^"#:]+?)(?:#[^"]*)?"/g)) {
      assert.ok(fs.existsSync(path.join(root, m[1])), `${f} → ${m[1]}`);
    }
    for (const m of html.matchAll(/href="([^"#:]+)#([^"]+)"/g)) {
      assert.ok(new RegExp(`id="${m[2]}"`).test(read(m[1])), `${f} → ${m[1]}#${m[2]}`);
    }
  }
});

test('imports dos módulos JS resolvem', () => {
  for (const f of jsFiles) {
    for (const m of read(f).matchAll(/from '(\.[^']+)'/g)) assert.ok(fs.existsSync(path.resolve(root, path.dirname(f), m[1])), `${f} → ${m[1]}`);
  }
});

test('ids usados pelo JS de cada página existem no HTML', () => {
  const pageOf = { 'home.js': 'index.html', 'monitor.js': 'monitoramento.html', 'simulator.js': 'simulador.html', 'map.js': 'mapa-de-riscos.html', 'preparation.js': 'preparacao.html', 'science.js': 'ciencia.html' };
  for (const [js, page] of Object.entries(pageOf)) {
    const html = read(page), code = read(`js/${js}`);
    assert.ok(html.includes(`js/${js}`), `${page} carrega ${js}`);
    const ids = new Set([...code.matchAll(/(?:\$|getElementById)\('([\w-]+)'\)/g)].map((m) => m[1]));
    for (const id of [...ids]) assert.ok(html.includes(`id="${id}"`), `${js} usa #${id}, ausente em ${page}`);
  }
});

test('sem emojis na interface', () => {
  for (const f of [...PAGES, 'css/main.css', ...jsFiles]) assert.doesNotMatch(read(f), /\p{Extended_Pictographic}/u, f);
});

test('sem degradês, sem scripts ou fontes de terceiros, sem frameworks', () => {
  assert.doesNotMatch(read('css/main.css'), /gradient\(/);
  for (const f of PAGES) {
    const html = read(f);
    assert.doesNotMatch(html, /<script[^>]+src="https?:/, f);
    assert.doesNotMatch(html, /fonts\.(googleapis|gstatic)/, f);
    assert.doesNotMatch(html, /<link[^>]+href="https?:/, f);
  }
  assert.equal(JSON.parse(read('package.json')).dependencies, undefined);
});

test('paleta do briefing presente nas variáveis CSS', () => {
  const css = read('css/main.css');
  for (const [name, hex] of [['--bg', '#08090b'], ['--surface', '#111317'], ['--line', '#25282e'], ['--text', '#f5f5f5'], ['--muted', '#9ca3af'], ['--accent', '#ff7800']]) {
    assert.match(css, new RegExp(`${name}:\\s*${hex}`, 'i'), name);
  }
});

test('imagens externas: só o SDO da NASA, sempre com texto alternativo e fallback', () => {
  for (const f of PAGES) for (const m of read(f).matchAll(/<img[^>]+>/g)) {
    assert.match(m[0], /alt=/, `${f}: img sem alt`);
    if (/src="https?:/.test(m[0])) assert.match(m[0], /src="https:\/\/sdo\.gsfc\.nasa\.gov\//);
  }
  assert.match(read('index.html'), /id="sun-fallback"/);
  assert.match(read('monitoramento.html'), /id="sdo-fallback"/);
});

test('rótulos de origem dos dados presentes: real, derivado e simulação', () => {
  assert.match(read('monitoramento.html'), /tag--real/);
  assert.match(read('simulador.html'), /tag--sim/);
  assert.match(read('simulador.html'), /Cenário educacional baseado em hipóteses/);
  assert.match(read('mapa-de-riscos.html'), /tag--derived/);
});

test('dados do mapa válidos', () => {
  const geo = JSON.parse(read('data/americas.json'));
  assert.ok(geo.width > 0 && geo.height > 0 && geo.path.startsWith('M'));
});

test('compatível com GitHub Pages em subcaminho: .nojekyll e nenhum caminho local absoluto', () => {
  assert.ok(fs.existsSync(path.join(root, '.nojekyll')));
  const files = [...PAGES, ...fs.readdirSync(path.join(root, 'js'), { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => 'js/' + f), 'css/main.css'];
  for (const f of files) {
    const text = read(f);
    assert.doesNotMatch(text, /(?:href|src)=["']\/(?!\/)/, `${f}: href/src absoluto`);
    assert.doesNotMatch(text, /(?:fetch\(|from |import\()\s*["'`]\/(?!\/)/, `${f}: fetch/import absoluto`);
    assert.doesNotMatch(text, /url\(\s*["']?\/(?!\/)/, `${f}: url() absoluto`);
  }
});
