// Gera data/americas.json (contornos simplificados das Américas) para a página "Mapa de riscos".
// Fonte dos dados: Natural Earth (domínio público), via pacote npm "world-atlas".
// Uso (fora do repositório, só quando for regenerar):
//   mkdir /tmp/mapbuild && cd /tmp/mapbuild && npm init -y && npm i world-atlas topojson-client
//   node /caminho/do/repo/scripts/build-map.mjs /tmp/mapbuild /caminho/do/repo/data/americas.json
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const [,, workdir = '.', out = 'data/americas.json'] = process.argv;
const require = createRequire(path.resolve(workdir) + '/');
const { feature } = require('topojson-client');
const topo = JSON.parse(readFileSync(require.resolve('world-atlas/countries-110m.json'), 'utf8'));

const EXTENT = { lonMin: -125, lonMax: -30, latMin: -40, latMax: 60, pxPerDeg: 8 };
const { lonMin, lonMax, latMin, latMax, pxPerDeg } = EXTENT;
const W = (lonMax - lonMin) * pxPerDeg, H = (latMax - latMin) * pxPerDeg;
const px = ([lon, lat]) => [(lon - lonMin) * pxPerDeg, (latMax - lat) * pxPerDeg];

function ringToPath(ring) {
  const pts = ring.map(px);
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  // descarta anéis totalmente fora do recorte
  if (Math.max(...xs) < 0 || Math.min(...xs) > W || Math.max(...ys) < 0 || Math.min(...ys) > H) return '';
  // descarta anéis que cruzam o antimeridiano (saltos gigantes viram linhas falsas)
  if (pts.some((q, i) => i && Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]) > 200)) return '';
  const kept = [pts[0]];
  for (const p of pts.slice(1)) {
    const q = kept[kept.length - 1];
    if (Math.hypot(p[0] - q[0], p[1] - q[1]) >= 0.8) kept.push(p);
  }
  if (kept.length < 4) return '';
  return 'M' + kept.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L') + 'Z';
}

const fc = feature(topo, topo.objects.countries);
let d = '';
for (const f of fc.features) {
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  for (const poly of polys) for (const ring of poly) d += ringToPath(ring);
}
writeFileSync(out, JSON.stringify({
  extent: EXTENT, width: W, height: H, path: d,
  source: 'Natural Earth (domínio público) via world-atlas/countries-110m',
}));
console.log('ok', out, (d.length / 1024).toFixed(1) + ' KB de path');
