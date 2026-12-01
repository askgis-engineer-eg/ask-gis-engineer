// Pure GIS math. No UI / network. Reference: WGS84 ellipsoid.
export const FEDDAN_M2 = 4200, QIRAT_M2 = 175, SAHM_M2 = 175 / 24; // 1 feddan=24 qirat, 1 qirat=24 sahm
export type AreaUnit = 'm2' | 'km2' | 'ha' | 'acre' | 'feddan' | 'qirat' | 'sahm';
export const AREA_UNITS: AreaUnit[] = ['m2', 'km2', 'ha', 'acre', 'feddan', 'qirat', 'sahm'];
export const M2_PER: Record<AreaUnit, number> = {
  m2: 1, km2: 1e6, ha: 1e4, acre: 4046.8564224, feddan: FEDDAN_M2, qirat: QIRAT_M2, sahm: SAHM_M2,
};
export function convertArea(v: number, from: AreaUnit, to: AreaUnit) { return (v * M2_PER[from]) / M2_PER[to]; }
/** Split square meters into feddan / qirat / sahm (sahm rounded to 2 dp). */
export function toFeddanQiratSahm(m2: number) {
  const fed = Math.floor(m2 / FEDDAN_M2 + 1e-9);
  const rem1 = m2 - fed * FEDDAN_M2;
  const q = Math.floor(rem1 / QIRAT_M2 + 1e-9);
  const sahm = (rem1 - q * QIRAT_M2) / SAHM_M2;
  return { feddan: fed, qirat: q, sahm: Math.round(sahm * 100) / 100 };
}

const R = 6371008.8; // mean Earth radius (m)
const rad = (d: number) => (d * Math.PI) / 180;
export function haversine(lat1: number, lon1: number, lat2: number, lon2: number) {
  const dLat = rad(lat2 - lat1), dLon = rad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}
export function initialBearing(lat1: number, lon1: number, lat2: number, lon2: number) {
  const y = Math.sin(rad(lon2 - lon1)) * Math.cos(rad(lat2));
  const x = Math.cos(rad(lat1)) * Math.sin(rad(lat2)) - Math.sin(rad(lat1)) * Math.cos(rad(lat2)) * Math.cos(rad(lon2 - lon1));
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}
export function planarDistance(e1: number, n1: number, e2: number, n2: number) { return Math.hypot(e2 - e1, n2 - n1); }

export function ddToDms(dd: number, isLat: boolean) {
  const hemi = isLat ? (dd >= 0 ? 'N' : 'S') : dd >= 0 ? 'E' : 'W';
  const a = Math.abs(dd); let d = Math.floor(a); let m = Math.floor((a - d) * 60);
  let s = Math.round(((a - d) * 60 - m) * 60 * 1e4) / 1e4;
  if (s >= 60) { s = 0; m += 1; } if (m >= 60) { m = 0; d += 1; }
  return { d, m, s, hemi };
}
export function dmsToDd(d: number, m: number, s: number, hemi: 'N' | 'S' | 'E' | 'W') {
  const v = Math.abs(d) + m / 60 + s / 3600; return hemi === 'S' || hemi === 'W' ? -v : v;
}

// WGS84 UTM (Kruger series, Karney 2011). Only WGS84 is supported on purpose.
const A = 6378137, F = 1 / 298.257223563, K0 = 0.9996, N_ = F / (2 - F);
const AA = (A / (1 + N_)) * (1 + N_ ** 2 / 4 + N_ ** 4 / 64);
const ALPHA = [N_ / 2 - (2 * N_ ** 2) / 3 + (5 * N_ ** 3) / 16, (13 * N_ ** 2) / 48 - (3 * N_ ** 3) / 5, (61 * N_ ** 3) / 240];
const BETA = [N_ / 2 - (2 * N_ ** 2) / 3 + (37 * N_ ** 3) / 96, N_ ** 2 / 48 + N_ ** 3 / 15, (17 * N_ ** 3) / 480];
const DELTA = [2 * N_ - (2 * N_ ** 2) / 3 - 2 * N_ ** 3, (7 * N_ ** 2) / 3 - (8 * N_ ** 3) / 5, (56 * N_ ** 3) / 15];
export const utmCentralMeridian = (zone: number) => (zone - 1) * 6 - 180 + 3;
export function latLonToUtm(lat: number, lon: number, zone: number, north: boolean) {
  if (Math.abs(lat) > 84) throw new Error('UTM is only defined between 80S and 84N');
  const lam = rad(lon - utmCentralMeridian(zone)), phi = rad(lat);
  const c = (2 * Math.sqrt(N_)) / (1 + N_);
  const t = Math.sinh(Math.atanh(Math.sin(phi)) - c * Math.atanh(c * Math.sin(phi)));
  const xi0 = Math.atan2(t, Math.cos(lam)), eta0 = Math.atanh(Math.sin(lam) / Math.sqrt(1 + t * t));
  let xi = xi0, eta = eta0;
  ALPHA.forEach((al, i) => { const j = i + 1; xi += al * Math.sin(2 * j * xi0) * Math.cosh(2 * j * eta0); eta += al * Math.cos(2 * j * xi0) * Math.sinh(2 * j * eta0); });
  return { easting: 500000 + K0 * AA * eta, northing: (north ? 0 : 10000000) + K0 * AA * xi };
}
export function utmToLatLon(e: number, n: number, zone: number, north: boolean) {
  const xi = (n - (north ? 0 : 10000000)) / (K0 * AA), eta = (e - 500000) / (K0 * AA);
  let xi0 = xi, eta0 = eta;
  BETA.forEach((b, i) => { const j = i + 1; xi0 -= b * Math.sin(2 * j * xi) * Math.cosh(2 * j * eta); eta0 -= b * Math.cos(2 * j * xi) * Math.sinh(2 * j * eta); });
  const chi = Math.asin(Math.sin(xi0) / Math.cosh(eta0));
  let phi = chi; DELTA.forEach((d, i) => { phi += d * Math.sin(2 * (i + 1) * chi); });
  const lam = Math.atan2(Math.sinh(eta0), Math.cos(xi0));
  return { lat: (phi * 180) / Math.PI, lon: utmCentralMeridian(zone) + (lam * 180) / Math.PI };
}
export const defaultUtmZone = (lon: number) => Math.min(60, Math.max(1, Math.floor((lon + 180) / 6) + 1));
