import React, { useEffect, useState } from 'react';
import { View, Alert, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import * as Clipboard from 'expo-clipboard';
import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { WebView } from 'react-native-webview';
import { Screen, Card, T, Header, Field, Btn, Banner, Chip } from '../components/UI';
import { ChoiceRow } from '../components/ChoiceRow';
import { useI18n } from '../i18n';
import { useTheme } from '../theme';
import { num } from '../utils/validate';
import * as G from '../utils/geo';

const fmt = (n: number, d = 4) => (Number.isFinite(n) ? n.toLocaleString('en-US', { maximumFractionDigits: d }) : '-');

export function ToolsScreen() {
  const nav = useNavigation<any>(); const { t } = useI18n(); const { c } = useTheme();
  const items = [
    { k: 'Area', label: t('areaCalc'), icon: 'resize', sub: t('fedRule') }, { k: 'Distance', label: t('distCalc'), icon: 'git-compare', sub: 'Haversine / E-N' },
    { k: 'Coord', label: t('coordConv'), icon: 'locate', sub: 'DD · DMS · UTM (WGS84)' }, { k: 'Gps', label: t('gps'), icon: 'navigate-circle', sub: t('map') },
  ];
  return (
    <Screen>
      <T bold size={24} style={{ marginBottom: 8 }}>{t('tools')}</T>
      {items.map(i => (
        <Card key={i.k} onPress={() => nav.navigate(i.k)}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 46, height: 46, borderRadius: 14, backgroundColor: c.chip, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={i.icon as any} size={24} color={c.accent} /></View>
            <View style={{ flex: 1 }}><T bold>{i.label}</T><T sub size={12}>{i.sub}</T></View>
          </View>
        </Card>
      ))}
    </Screen>
  );
}

export function AreaScreen() {
  const nav = useNavigation<any>(); const { t } = useI18n();
  const [val, setVal] = useState(''); const [from, setFrom] = useState<G.AreaUnit>('m2'); const [err, setErr] = useState('');
  const v = num(val);
  const opts = G.AREA_UNITS.map(u => ({ v: u, label: t(u) }));
  const m2 = v !== null && v >= 0 ? G.convertArea(v, from, 'm2') : null;
  const fqs = m2 !== null ? G.toFeddanQiratSahm(m2) : null;
  return (
    <Screen>
      <Header title={t('areaCalc')} onBack={() => nav.goBack()} />
      <Banner text={t('fedRule')} />
      <Field label={t('value')} value={val} onChangeText={x => { setVal(x); setErr(''); }} keyboardType="decimal-pad" maxLength={20} />
      {val !== '' && (v === null || v < 0) && <Banner kind="error" text={t('invalid')} />}
      <T sub size={13} style={{ marginBottom: 4 }}>{t('from')}</T>
      <ChoiceRow value={from} options={opts} onChange={setFrom} />
      {m2 !== null && (
        <>
          <T bold size={17} style={{ marginVertical: 8 }}>{t('result')}</T>
          {G.AREA_UNITS.map(u => (
            <Card key={u} style={{ flexDirection: 'row', justifyContent: 'space-between' }} onPress={async () => { await Clipboard.setStringAsync(String(G.convertArea(v!, from, u))); Alert.alert(t('copied')); }}>
              <T>{t(u)}</T><T bold>{fmt(G.convertArea(v!, from, u), 4)}</T>
            </Card>
          ))}
          <Card><T sub size={12}>{t('fqs')}</T><T bold size={17}>{fqs!.feddan} {t('feddan')} · {fqs!.qirat} {t('qirat')} · {fqs!.sahm} {t('sahm')}</T></Card>
        </>
      )}
    </Screen>
  );
}

export function DistanceScreen() {
  const nav = useNavigation<any>(); const { t } = useI18n();
  const [mode, setMode] = useState<'geo' | 'proj'>('geo');
  const [a, setA] = useState(['', '']), [b, setB] = useState(['', '']);
  const [out, setOut] = useState<{ d: number; br?: number } | null>(null); const [err, setErr] = useState('');
  const calc = () => {
    const [x1, y1, x2, y2] = [...a, ...b].map(num);
    if ([x1, y1, x2, y2].some(v => v === null)) return setErr(t('invalid'));
    if (mode === 'geo') {
      if (Math.abs(x1!) > 90 || Math.abs(x2!) > 90 || Math.abs(y1!) > 180 || Math.abs(y2!) > 180) return setErr(t('invalid'));
      setErr(''); setOut({ d: G.haversine(x1!, y1!, x2!, y2!), br: G.initialBearing(x1!, y1!, x2!, y2!) });
    } else { setErr(''); setOut({ d: G.planarDistance(x1!, y1!, x2!, y2!) }); }
  };
  const l1 = mode === 'geo' ? t('lat') : t('easting'), l2 = mode === 'geo' ? t('lon') : t('northing');
  return (
    <Screen>
      <Header title={t('distCalc')} onBack={() => nav.goBack()} />
      <ChoiceRow value={mode} onChange={m => { setMode(m); setOut(null); setErr(''); }} options={[{ v: 'geo', label: t('geographic') }, { v: 'proj', label: t('projected') }]} />
      <Banner text={mode === 'geo' ? t('geoNote') : t('projNote')} />
      <T bold>{t('pointA')}</T>
      <Field label={l1} value={a[0]} onChangeText={v => setA([v, a[1]])} keyboardType="numbers-and-punctuation" />
      <Field label={l2} value={a[1]} onChangeText={v => setA([a[0], v])} keyboardType="numbers-and-punctuation" />
      <T bold>{t('pointB')}</T>
      <Field label={l1} value={b[0]} onChangeText={v => setB([v, b[1]])} keyboardType="numbers-and-punctuation" />
      <Field label={l2} value={b[1]} onChangeText={v => setB([b[0], v])} keyboardType="numbers-and-punctuation" />
      {err ? <Banner kind="error" text={err} /> : null}
      <Btn label={t('calc')} icon="calculator" onPress={calc} />
      {out && <Card style={{ marginTop: 12 }}>
        <T sub size={12}>{t('distance')}</T><T bold size={20}>{fmt(out.d, 3)} {t('meters')}  ({fmt(out.d / 1000, 4)} km)</T>
        {out.br !== undefined && <><T sub size={12} style={{ marginTop: 6 }}>{t('bearing')}</T><T bold size={18}>{fmt(out.br, 2)}°</T></>}
      </Card>}
    </Screen>
  );
}

export function CoordScreen() {
  const nav = useNavigation<any>(); const { t } = useI18n();
  const [mode, setMode] = useState<'dd2dms' | 'dms2dd' | 'll2utm' | 'utm2ll'>('dd2dms');
  const [datum, setDatum] = useState<'wgs84' | 'other'>('wgs84');
  const [f, setF] = useState<Record<string, string>>({}); const [hemi, setHemi] = useState<'N' | 'S'>('N'); const [lh, setLh] = useState<{ la: 'N' | 'S'; lo: 'E' | 'W' }>({ la: 'N', lo: 'E' });
  const [out, setOut] = useState<string[] | null>(null); const [err, setErr] = useState('');
  const set = (k: string) => (v: string) => setF(p => ({ ...p, [k]: v }));
  const needDatum = mode === 'll2utm' || mode === 'utm2ll';
  const run = () => {
    setErr(''); setOut(null);
    try {
      if (needDatum) {
        if (datum !== 'wgs84') return setErr(t('datumOnlyWgs'));
        const z = num(f.zone ?? ''); if (z === null || !Number.isInteger(z) || z < 1 || z > 60) return setErr(t('zoneRequired'));
        if (mode === 'll2utm') {
          const la = num(f.lat ?? ''), lo = num(f.lon ?? ''); if (la === null || lo === null || Math.abs(la) > 84 || Math.abs(lo) > 180) return setErr(t('invalid'));
          const cm = G.utmCentralMeridian(z); if (Math.abs(lo - cm) > 6) return setErr(`${t('zoneRequired')} (lon ${lo} / zone ${z}, CM ${cm}°)`);
          if ((la >= 0) !== (hemi === 'N')) return setErr(t('hemisphere') + ': ' + t('invalid'));
          const u = G.latLonToUtm(la, lo, z, hemi === 'N');
          setOut([`Zone ${z}${hemi}  (WGS84)`, `E: ${u.easting.toFixed(3)}`, `N: ${u.northing.toFixed(3)}`]);
        } else {
          const e = num(f.e ?? ''), n = num(f.n ?? ''); if (e === null || n === null || e < 100000 || e > 900000) return setErr(t('invalid'));
          const r = G.utmToLatLon(e, n, z, hemi === 'N'); setOut([`Lat: ${r.lat.toFixed(8)}`, `Lon: ${r.lon.toFixed(8)}`, `Zone ${z}${hemi} (WGS84)`]);
        }
      } else if (mode === 'dd2dms') {
        const la = num(f.lat ?? ''), lo = num(f.lon ?? ''); if (la === null || lo === null || Math.abs(la) > 90 || Math.abs(lo) > 180) return setErr(t('invalid'));
        const A = G.ddToDms(la, true), B = G.ddToDms(lo, false);
        setOut([`${A.d}° ${A.m}' ${A.s}" ${A.hemi}`, `${B.d}° ${B.m}' ${B.s}" ${B.hemi}`]);
      } else {
        const v = ['d1', 'm1', 's1', 'd2', 'm2', 's2'].map(k => num(f[k] ?? '0') ?? NaN);
        if (v.some(Number.isNaN) || v[0] > 90 || v[3] > 180 || v[1] >= 60 || v[2] >= 60 || v[4] >= 60 || v[5] >= 60 || v.some(x => x < 0)) return setErr(t('invalid'));
        setOut([`Lat: ${G.dmsToDd(v[0], v[1], v[2], lh.la).toFixed(8)}`, `Lon: ${G.dmsToDd(v[3], v[4], v[5], lh.lo).toFixed(8)}`]);
      }
    } catch (e: any) { setErr(String(e.message ?? e)); }
  };
  const modes = [{ v: 'dd2dms', label: 'DD → DMS' }, { v: 'dms2dd', label: 'DMS → DD' }, { v: 'll2utm', label: 'Lat/Lon → UTM' }, { v: 'utm2ll', label: 'UTM → Lat/Lon' }] as const;
  return (
    <Screen>
      <Header title={t('coordConv')} onBack={() => nav.goBack()} />
      <ChoiceRow value={mode} options={modes as any} onChange={(m: any) => { setMode(m); setOut(null); setErr(''); }} />
      {needDatum && <>
        <T sub size={13}>{t('datum')}</T>
        <ChoiceRow value={datum} onChange={setDatum} options={[{ v: 'wgs84', label: 'WGS84' }, { v: 'other', label: 'Other / local' }]} />
        <Banner kind={datum === 'wgs84' ? 'info' : 'warn'} text={datum === 'wgs84' ? t('egyptZones') : t('datumOnlyWgs')} />
        <Field label={t('utmZone')} value={f.zone ?? ''} onChangeText={set('zone')} keyboardType="number-pad" maxLength={2} />
        <T sub size={13}>{t('hemisphere')}</T><ChoiceRow value={hemi} onChange={setHemi} options={[{ v: 'N', label: t('north') }, { v: 'S', label: t('south') }]} />
      </>}
      {(mode === 'dd2dms' || mode === 'll2utm') && <>
        <Field label={`${t('lat')} (DD)`} value={f.lat ?? ''} onChangeText={set('lat')} keyboardType="numbers-and-punctuation" />
        <Field label={`${t('lon')} (DD)`} value={f.lon ?? ''} onChangeText={set('lon')} keyboardType="numbers-and-punctuation" />
      </>}
      {mode === 'utm2ll' && <>
        <Field label={t('easting')} value={f.e ?? ''} onChangeText={set('e')} keyboardType="decimal-pad" />
        <Field label={t('northing')} value={f.n ?? ''} onChangeText={set('n')} keyboardType="decimal-pad" />
      </>}
      {mode === 'dms2dd' && <>
        <T bold>{t('lat')}</T><ChoiceRow value={lh.la} onChange={v => setLh({ ...lh, la: v })} options={[{ v: 'N', label: 'N' }, { v: 'S', label: 'S' }]} />
        <View style={{ flexDirection: 'row', gap: 8 }}>{['d1', 'm1', 's1'].map((k, i) => <View key={k} style={{ flex: 1 }}><Field label={['°', "'", '"'][i]} value={f[k] ?? ''} onChangeText={set(k)} keyboardType="decimal-pad" /></View>)}</View>
        <T bold>{t('lon')}</T><ChoiceRow value={lh.lo} onChange={v => setLh({ ...lh, lo: v })} options={[{ v: 'E', label: 'E' }, { v: 'W', label: 'W' }]} />
        <View style={{ flexDirection: 'row', gap: 8 }}>{['d2', 'm2', 's2'].map((k, i) => <View key={k} style={{ flex: 1 }}><Field label={['°', "'", '"'][i]} value={f[k] ?? ''} onChangeText={set(k)} keyboardType="decimal-pad" /></View>)}</View>
      </>}
      {err ? <Banner kind="error" text={err} /> : null}
      <Btn label={t('calc')} icon="swap-horizontal" onPress={run} />
      {out && <Card style={{ marginTop: 12 }} onPress={async () => { await Clipboard.setStringAsync(out.join('\n')); Alert.alert(t('copied')); }}>{out.map((l, i) => <T key={i} bold size={16}>{l}</T>)}<T sub size={11}>{t('copy')}</T></Card>}
    </Screen>
  );
}

const leaflet = (lat: number, lon: number, label: string) => `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/><script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script><style>html,body,#m{height:100%;margin:0}</style></head><body><div id="m"></div><script>
var m=L.map('m').setView([${lat},${lon}],16);L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; OpenStreetMap contributors'}).addTo(m);
L.marker([${lat},${lon}]).addTo(m).bindPopup(${JSON.stringify(label)}).openPopup();</script></body></html>`;

export function MapScreen() {
  const nav = useNavigation<any>(); const { params } = useRoute<any>(); const { t } = useI18n();
  const { lat, lon, label } = params;
  return (
    <Screen scroll={false}>
      <Header title={t('map')} onBack={() => nav.goBack()} />
      <WebView originWhitelist={['*']} source={{ html: leaflet(lat, lon, label ?? `${lat.toFixed(6)}, ${lon.toFixed(6)}`) }} style={{ flex: 1 }} startInLoadingState renderLoading={() => <ActivityIndicator style={{ flex: 1 }} />} />
    </Screen>
  );
}

interface Saved { lat: number; lon: number; acc: number | null; ts: number }
export function GpsScreen() {
  const nav = useNavigation<any>(); const { t } = useI18n();
  const [pos, setPos] = useState<Saved | null>(null); const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [saved, setSaved] = useState<Saved[]>([]);
  useEffect(() => { AsyncStorage.getItem('saved-locs').then(v => v && setSaved(JSON.parse(v))); }, []);
  const get = async () => {
    setErr(''); setBusy(true);
    try {
      const p = await Location.requestForegroundPermissionsAsync();
      if (p.status !== 'granted') { setErr(t('permDenied')); return; }
      const r = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      setPos({ lat: r.coords.latitude, lon: r.coords.longitude, acc: r.coords.accuracy, ts: Date.now() });
    } catch { setErr(t('error')); } finally { setBusy(false); }
  };
  const save = async () => { if (!pos) return; const n = [pos, ...saved].slice(0, 50); setSaved(n); await AsyncStorage.setItem('saved-locs', JSON.stringify(n)); Alert.alert(t('save')); };
  const txt = (p: Saved) => `${p.lat.toFixed(6)}, ${p.lon.toFixed(6)}`;
  return (
    <Screen>
      <Header title={t('gps')} onBack={() => nav.goBack()} />
      <Btn label={t('getLocation')} icon="navigate" onPress={get} loading={busy} />
      {err ? <View style={{ marginTop: 10 }}><Banner kind="error" text={err} /></View> : null}
      {pos && (
        <Card style={{ marginTop: 12 }}>
          <T sub size={12}>{t('lat')} / {t('lon')} (WGS84)</T><T bold size={18}>{txt(pos)}</T>
          <T sub size={12} style={{ marginTop: 6 }}>{t('accuracy')}</T><T bold>{pos.acc != null ? `± ${pos.acc.toFixed(1)} ${t('meters')}` : '-'}</T>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
            <View style={{ flex: 1 }}><Btn kind="ghost" icon="copy" label={t('copy')} onPress={async () => { await Clipboard.setStringAsync(txt(pos)); Alert.alert(t('copied')); }} /></View>
            <View style={{ flex: 1 }}><Btn kind="ghost" icon="bookmark" label={t('saveLoc')} onPress={save} /></View>
          </View>
          <Btn icon="map" label={t('showOnMap')} onPress={() => nav.navigate('Map', { lat: pos.lat, lon: pos.lon })} style={{ marginTop: 8 }} />
        </Card>
      )}
      {saved.length > 0 && <><T bold size={17} style={{ marginTop: 12, marginBottom: 6 }}>{t('savedLocs')}</T>
        {saved.map(s => <Card key={s.ts} onPress={() => nav.navigate('Map', { lat: s.lat, lon: s.lon })}><T bold>{txt(s)}</T><T sub size={12}>{new Date(s.ts).toLocaleString()}</T></Card>)}</>}
    </Screen>
  );
}
