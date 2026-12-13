// Latitude geomagnética aproximada por dipolo centrado (cálculo geométrico, não é medição).
// Polo geomagnético norte aproximado: 80,7° N, 72,7° O (ordem de grandeza do IGRF recente).
const POLE = { lat: 80.7, lon: -72.7 };
const rad = (d) => (d * Math.PI) / 180;
const deg = (r) => (r * 180) / Math.PI;

export function geomagneticLatitude(lat, lon) {
  const s = Math.sin(rad(lat)) * Math.sin(rad(POLE.lat))
    + Math.cos(rad(lat)) * Math.cos(rad(POLE.lat)) * Math.cos(rad(lon - POLE.lon));
  return deg(Math.asin(Math.max(-1, Math.min(1, s))));
}

/** Pontos [lon, lat] de uma isolinha de latitude geomagnética `target`, varrendo as longitudes. */
export function geomagneticIsoline(target, lonMin, lonMax, latMin, latMax, step = 1) {
  const points = [];
  for (let lon = lonMin; lon <= lonMax; lon += step) {
    // geomagLat cresce com a latitude geográfica nesta faixa: busca por bisseção
    let lo = -89.9, hi = 89.9;
    if (geomagneticLatitude(lo, lon) > target || geomagneticLatitude(hi, lon) < target) { points.push(null); continue; }
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2;
      if (geomagneticLatitude(mid, lon) < target) lo = mid; else hi = mid;
    }
    const lat = (lo + hi) / 2;
    points.push(lat >= latMin && lat <= latMax ? [lon, lat] : null);
  }
  return points;
}
