import test from 'node:test'; import assert from 'node:assert';
import * as g from './geo.ts';
test('feddan', () => { assert.equal(g.convertArea(1, 'feddan', 'm2'), 4200); assert.equal(g.convertArea(1, 'feddan', 'qirat'), 24); assert.equal(g.convertArea(1, 'qirat', 'm2'), 175); });
test('fqs', () => { const r = g.toFeddanQiratSahm(4200 + 350 + 175 / 24 * 5); assert.deepEqual([r.feddan, r.qirat, r.sahm], [1, 2, 5]); });
test('utm roundtrip Cairo', () => { const u = g.latLonToUtm(30.0444, 31.2357, 36, true); const b = g.utmToLatLon(u.easting, u.northing, 36, true); assert.ok(Math.abs(b.lat - 30.0444) < 1e-7 && Math.abs(b.lon - 31.2357) < 1e-7); });
test('utm known', () => { const u = g.latLonToUtm(0, 3, 31, true); assert.ok(Math.abs(u.easting - 500000) < 1e-6 && Math.abs(u.northing) < 1e-6); });
test('haversine', () => { const d = g.haversine(0, 0, 0, 1); assert.ok(Math.abs(d - 111195) < 100); });
test('dms', () => { const r = g.ddToDms(30.5, true); assert.deepEqual([r.d, r.m, r.s, r.hemi], [30, 30, 0, 'N']); });
