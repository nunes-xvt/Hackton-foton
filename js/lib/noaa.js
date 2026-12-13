// Acesso e interpretação dos dados públicos do NOAA SWPC e da imagem do SDO/NASA.
// Funções de interpretação são puras (sem rede, sem DOM) para poderem ser testadas.
// Nenhum valor é estimado ou preenchido: dado ausente ou inválido é descartado.

export const SWPC = 'https://services.swpc.noaa.gov';
export const ENDPOINTS = {
  kp: `${SWPC}/products/noaa-planetary-k-index.json`,
  kpForecast: `${SWPC}/products/noaa-planetary-k-index-forecast.json`,
  // Os antigos products/solar-wind/plasma-*.json deixaram de existir (HTTP 404).
  // O arquivo abaixo cobre cerca de 24 h, com um registro por minuto e por espaçonave.
  windDay: `${SWPC}/json/rtsw/rtsw_wind_1m.json`,
  windRecent: `${SWPC}/json/rtsw/rtsw_wind_1m.json`,
  xray: `${SWPC}/json/goes/primary/xrays-1-day.json`,
};

export const SDO_CHANNELS = [
  { id: '0304', label: '304 Å', note: 'Cromosfera e protuberâncias' },
  { id: '0193', label: '193 Å', note: 'Coroa e buracos coronais' },
  { id: '0171', label: '171 Å', note: 'Coroa quieta e arcos magnéticos' },
];
export const sdoUrl = (id, size = 1024) => `https://sdo.gsfc.nasa.gov/assets/img/latest/latest_${size}_${id}.jpg`;

export async function fetchJson(url, { timeout = 12000, fetchImpl = globalThis.fetch } = {}) {
  const response = await fetchImpl(url, { cache: 'no-store', signal: AbortSignal.timeout(timeout) });
  if (!response.ok) throw new Error('HTTP ' + response.status);
  return response.json();
}

/** Os horários do SWPC vêm em UTC, às vezes sem o sufixo de fuso. */
export function parseTime(text) {
  if (typeof text !== 'string' || !text) return null;
  const iso = /(?:Z|[+-]\d\d:?\d\d)$/i.test(text) ? text : text.trim().replace(' ', 'T') + 'Z';
  const d = new Date(iso);
  return Number.isFinite(d.getTime()) ? d : null;
}

const num = (v) => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

/** Aceita matriz com linha de cabeçalho (formato antigo) ou lista de objetos (formato atual). */
export function toRecords(data) {
  if (!Array.isArray(data)) throw new Error('Formato inesperado');
  if (data.length && Array.isArray(data[0])) {
    const [header, ...rows] = data;
    if (!header.every((h) => typeof h === 'string')) throw new Error('Cabeçalho ausente');
    return rows.map((row) => Object.fromEntries(header.map((h, i) => [h, row[i]])));
  }
  return data.filter((r) => r && typeof r === 'object');
}

// ---------- Kp e escala G ----------

/** Escala G da NOAA: G1 = Kp 5, ..., G5 = Kp 9. Abaixo de 5 não há tempestade na escala. */
export function kpToG(kp) {
  if (!Number.isFinite(kp)) return null;
  return Math.max(0, Math.min(5, Math.round(kp) - 4));
}
export const G_LABELS = ['Sem tempestade', 'G1 · Fraca', 'G2 · Moderada', 'G3 · Forte', 'G4 · Severa', 'G5 · Extrema'];
export const gLabel = (g) => (g === null ? 'Indisponível' : G_LABELS[g]);

/** @returns {{date: Date, kp: number, status: 'observed'|'estimated'|'predicted'}[]} em ordem cronológica */
export function parseKp(data) {
  return toRecords(data)
    .map((r) => {
      const date = parseTime(r.time_tag);
      const kp = num(r.Kp ?? r.kp ?? r.k_index);
      if (!date || kp === null || kp < 0 || kp > 9) return null;
      const status = ['observed', 'estimated', 'predicted'].includes(r.observed) ? r.observed : 'observed';
      return { date, kp, status };
    })
    .filter(Boolean)
    .sort((a, b) => a.date - b.date);
}

/** Última leitura que não é previsão. */
export const latestKp = (series) => [...series].reverse().find((p) => p.status !== 'predicted') ?? null;

// ---------- vento solar ----------

/**
 * Velocidade em km/s e densidade em prótons/cm³. O arquivo rtsw_wind_1m.json traz leituras de
 * várias espaçonaves (ex.: DSCOVR/SOLAR1, ACE, IMAP) misturadas; só a fonte marcada como
 * `active` é usada, para não duplicar nem alternar horários entre instrumentos.
 * @returns {{date: Date, speed: number, density: number|null}[]} em ordem cronológica
 */
export function parseWind(data) {
  const records = toRecords(data);
  const hasActive = records.some((r) => typeof r.active === 'boolean');
  const seen = new Set();
  return records
    .filter((r) => !hasActive || r.active === true)
    .map((r) => {
      const date = parseTime(r.time_tag ?? r.TimeStamp);
      const speed = num(r.speed ?? r.proton_speed ?? r.WindSpeed);
      if (!date || speed === null || speed <= 0 || speed > 3000) return null;
      const density = num(r.density ?? r.proton_density);
      return { date, speed, density: density !== null && density >= 0 ? density : null };
    })
    .filter((p) => {
      if (!p || seen.has(+p.date)) return false;
      seen.add(+p.date);
      return true;
    })
    .sort((a, b) => a.date - b.date);
}

// ---------- raios X (GOES) ----------

const XRAY_CLASSES = [
  { letter: 'X', min: 1e-4 }, { letter: 'M', min: 1e-5 }, { letter: 'C', min: 1e-6 },
  { letter: 'B', min: 1e-7 }, { letter: 'A', min: 1e-8 },
];
/** Classe de erupção solar a partir do fluxo em 0,1–0,8 nm (W/m²). Ex.: 2,3e-6 → "C2.3". */
export function classifyXray(flux) {
  if (!Number.isFinite(flux) || flux <= 0) return null;
  const c = XRAY_CLASSES.find((k) => flux >= k.min) ?? { letter: 'A', min: 1e-8 };
  const value = flux / c.min;
  return `${c.letter}${value >= 10 && c.letter !== 'X' ? Math.floor(value) : value.toFixed(1)}`;
}

/** Usa a banda longa (0,1–0,8 nm), padrão para classificar erupções. */
export function parseXray(data) {
  return toRecords(data)
    .filter((r) => r.energy === '0.1-0.8nm')
    .map((r) => {
      const date = parseTime(r.time_tag);
      const flux = num(r.flux ?? r.observed_flux);
      return date && flux !== null && flux > 0 ? { date, flux } : null;
    })
    .filter(Boolean)
    .sort((a, b) => a.date - b.date);
}

// ---------- utilidades de séries ----------

/** Agrupa em janelas de `minutes` minutos, aplicando `reduce` aos valores de `key`. */
export function downsample(points, minutes, key, reduce = 'mean') {
  const size = minutes * 60000;
  const buckets = new Map();
  for (const p of points) {
    const k = Math.floor(p.date.getTime() / size);
    if (!buckets.has(k)) buckets.set(k, []);
    buckets.get(k).push(p[key]);
  }
  return [...buckets.entries()].sort((a, b) => a[0] - b[0]).map(([k, vals]) => ({
    date: new Date(k * size + size / 2),
    [key]: reduce === 'max' ? Math.max(...vals) : vals.reduce((s, v) => s + v, 0) / vals.length,
  }));
}

export const isStale = (date, maxAgeMinutes, now = Date.now()) => !date || now - date.getTime() > maxAgeMinutes * 60000;
