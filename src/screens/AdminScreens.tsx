import React, { useEffect, useState } from 'react';
import { View, Alert, Image, Switch, ActivityIndicator } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { collection, doc, getDocs, setDoc, deleteDoc, updateDoc, serverTimestamp, writeBatch, orderBy, query, limit } from 'firebase/firestore';
import { db, storage } from '../config/firebase';
import { Screen, Card, T, Header, Btn, Field, Banner } from '../components/UI';
import { ChoiceRow } from '../components/ChoiceRow';
import { useI18n, pick } from '../i18n';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import * as seed from '../data/seed';

type Kind = 'categories' | 'courses' | 'lessons' | 'projects';
const getPath = (o: any, p: string) => p.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
const setPath = (o: any, p: string, v: any) => { const ks = p.split('.'); let a = o; ks.slice(0, -1).forEach(k => (a = a[k] ??= {})); a[ks[ks.length - 1]] = v; };
type F = { k: string; label: string; type?: 'multi' | 'num' | 'bool' | 'level' | 'list' | 'bilines' | 'images' };
const common: F[] = [{ k: 'published', label: 'Published', type: 'bool' }, { k: 'order', label: 'Order', type: 'num' }];
const schema: Record<Kind, F[]> = {
  categories: [{ k: 'title.ar', label: 'Title (AR)' }, { k: 'title.en', label: 'Title (EN)' }, { k: 'icon', label: 'Icon (ionicons name)' }, ...common],
  courses: [{ k: 'title.ar', label: 'Title (AR)' }, { k: 'title.en', label: 'Title (EN)' }, { k: 'description.ar', label: 'Description (AR)', type: 'multi' }, { k: 'description.en', label: 'Description (EN)', type: 'multi' }, { k: 'categoryId', label: 'Category ID' }, { k: 'level', label: 'Level', type: 'level' }, { k: 'premium', label: 'Premium', type: 'bool' }, { k: 'imageUrl', label: 'Image URL' }, ...common],
  lessons: [{ k: 'courseId', label: 'Course ID' }, { k: 'title.ar', label: 'Title (AR)' }, { k: 'title.en', label: 'Title (EN)' }, { k: 'description.ar', label: 'Description (AR)', type: 'multi' }, { k: 'description.en', label: 'Description (EN)', type: 'multi' }, { k: 'steps', label: 'Steps (one per line in each language, same order)', type: 'bilines' }, { k: 'imageUrls', label: 'Images', type: 'images' }, { k: 'videoUrl', label: 'Video URL' }, { k: 'reference', label: 'Reference' }, { k: 'level', label: 'Level', type: 'level' }, { k: 'minutes', label: 'Minutes', type: 'num' }, { k: 'related', label: 'Related lesson IDs (comma)', type: 'list' }, { k: 'premium', label: 'Premium', type: 'bool' }, ...common],
  projects: [{ k: 'title.ar', label: 'Title (AR)' }, { k: 'title.en', label: 'Title (EN)' }, { k: 'description.ar', label: 'Description (AR)', type: 'multi' }, { k: 'description.en', label: 'Description (EN)', type: 'multi' }, { k: 'requiredData.ar', label: 'Required data (AR)', type: 'multi' }, { k: 'requiredData.en', label: 'Required data (EN)', type: 'multi' }, { k: 'objectives', label: 'Objectives (one per line)', type: 'bilines' }, { k: 'steps', label: 'Steps (one per line)', type: 'bilines' }, { k: 'expected.ar', label: 'Expected (AR)', type: 'multi' }, { k: 'expected.en', label: 'Expected (EN)', type: 'multi' }, { k: 'level', label: 'Level', type: 'level' }, { k: 'premium', label: 'Premium', type: 'bool' }, ...common],
};

function Guard({ children }: { children: React.ReactNode }) {
  const { isAdmin } = useAuth(); const { t } = useI18n(); const nav = useNavigation<any>();
  if (!isAdmin || !db) return <Screen><Header title={t('admin')} onBack={() => nav.goBack()} /><Banner kind="error" text={t('notAdmin')} /></Screen>;
  return <>{children}</>;
}

export function AdminScreen() {
  const nav = useNavigation<any>(); const { t } = useI18n(); const { refresh } = useData(); const [busy, setBusy] = useState(false);
  const importSeed = async () => {
    if (!db) return; setBusy(true);
    try {
      const all: [Kind, any[]][] = [['categories', seed.categories], ['courses', seed.courses], ['lessons', seed.lessons], ['projects', seed.projects]];
      for (const [k, items] of all) { const b = writeBatch(db); items.forEach(({ id, ...rest }) => b.set(doc(db!, k, id), { ...rest, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }, { merge: true })); await b.commit(); }
      await refresh(); Alert.alert(t('importDone'));
    } catch { Alert.alert(t('error')); } finally { setBusy(false); }
  };
  const items: [string, any][] = [[t('manageCategories'), { kind: 'categories' }], [t('manageCourses'), { kind: 'courses' }], [t('manageLessons'), { kind: 'lessons' }], [t('manageProjects'), { kind: 'projects' }]];
  return (
    <Guard><Screen>
      <Header title={t('admin')} onBack={() => nav.goBack()} />
      {items.map(([l, p]) => <Card key={p.kind} onPress={() => nav.navigate('AdminList', p)}><T bold>{l}</T></Card>)}
      <Card onPress={() => nav.navigate('AdminUsers')}><T bold>{t('manageUsers')}</T></Card>
      <Card onPress={() => nav.navigate('AdminReports')}><T bold>{t('reportsTitle')}</T></Card>
      <Btn kind="ghost" icon="cloud-upload" label={t('importSeed')} onPress={importSeed} loading={busy} />
    </Screen></Guard>
  );
}

export function AdminListScreen() {
  const nav = useNavigation<any>(); const { params } = useRoute<any>(); const { t, lang } = useI18n(); const data = useData(); const kind: Kind = params.kind;
  const items: any[] = (data as any)[kind];
  const [, force] = useState(0);
  const toggle = async (it: any) => { await updateDoc(doc(db!, kind, it.id), { published: !it.published, updatedAt: serverTimestamp() }); await data.refresh(); force(x => x + 1); };
  const del = (it: any) => Alert.alert(t('confirmDelete'), pick(it.title, lang), [{ text: t('cancel') }, { text: t('delete'), style: 'destructive', onPress: async () => { await deleteDoc(doc(db!, kind, it.id)); await data.refresh(); } }]);
  return (
    <Guard><Screen>
      <Header title={t('admin')} onBack={() => nav.goBack()} />
      <Btn label={t('add')} icon="add" onPress={() => nav.navigate('AdminEdit', { kind })} style={{ marginBottom: 12 }} />
      {items.map(it => (
        <Card key={it.id}>
          <T bold>{pick(it.title, lang)}</T><T sub size={11}>{it.id}</T>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 }}>
            <Switch value={!!it.published} onValueChange={() => toggle(it)} /><T size={12}>{t('publish')}</T>
            <View style={{ flex: 1 }} />
            <Btn label={t('edit')} kind="ghost" onPress={() => nav.navigate('AdminEdit', { kind, id: it.id })} />
            <Btn label={t('delete')} kind="danger" onPress={() => del(it)} />
          </View>
        </Card>))}
    </Screen></Guard>
  );
}

export function AdminEditScreen() {
  const nav = useNavigation<any>(); const { params } = useRoute<any>(); const { t } = useI18n(); const data = useData(); const kind: Kind = params.kind;
  const existing = params.id ? (data as any)[kind].find((x: any) => x.id === params.id) : null;
  const [docId, setDocId] = useState(existing?.id ?? '');
  const [vals, setVals] = useState<Record<string, any>>(() => {
    const v: Record<string, any> = {};
    schema[kind].forEach(f => {
      const cur = existing ? getPath(existing, f.k) : undefined;
      if (f.type === 'bilines') v[f.k] = { ar: (cur ?? []).map((x: any) => x.ar).join('\n'), en: (cur ?? []).map((x: any) => x.en).join('\n') };
      else if (f.type === 'list') v[f.k] = (cur ?? []).join(',');
      else if (f.type === 'images') v[f.k] = cur ?? [];
      else if (f.type === 'bool') v[f.k] = cur ?? (f.k === 'published' ? false : false);
      else v[f.k] = cur === undefined ? (f.type === 'num' ? '0' : f.type === 'level' ? 'beginner' : '') : String(cur);
    });
    return v;
  });
  const [busy, setBusy] = useState(false);
  const set = (k: string, v: any) => setVals(p => ({ ...p, [k]: v }));
  const upload = async (k: string) => {
    if (!storage) return;
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.9 }); if (r.canceled) return;
    try {
      const out = await ImageManipulator.manipulateAsync(r.assets[0].uri, [{ resize: { width: 1400 } }], { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG });
      const blob = await (await fetch(out.uri)).blob(); const p = ref(storage, `content/${kind}/${Date.now()}.jpg`);
      await uploadBytes(p, blob, { contentType: 'image/jpeg' }); set(k, [...vals[k], await getDownloadURL(p)]);
    } catch { Alert.alert(t('error')); }
  };
  const save = async () => {
    const id = docId.trim(); if (!/^[a-z0-9][a-z0-9-_]{1,60}$/i.test(id)) return Alert.alert('ID', 'a-z 0-9 - _ (2-60)');
    const out: any = {};
    for (const f of schema[kind]) {
      const v = vals[f.k];
      if (f.type === 'bilines') { const a = v.ar.split('\n').map((s: string) => s.trim()).filter(Boolean), e = v.en.split('\n').map((s: string) => s.trim()); out[f.k] = a.map((x: string, i: number) => ({ ar: x, en: e[i] ?? '' })); }
      else if (f.type === 'list') out[f.k] = v.split(',').map((s: string) => s.trim()).filter(Boolean);
      else if (f.type === 'num') setPath(out, f.k, Number(v) || 0);
      else setPath(out, f.k, v);
    }
    if (kind === 'lessons' && out.videoUrl && !/^https?:\/\//.test(out.videoUrl)) return Alert.alert('Video URL', 'https://...');
    setBusy(true);
    try {
      await setDoc(doc(db!, kind, id), { ...out, ...(existing ? {} : { createdAt: serverTimestamp() }), updatedAt: serverTimestamp() }, { merge: true });
      await data.refresh(); nav.goBack();
    } catch { Alert.alert(t('error')); } finally { setBusy(false); }
  };
  return (
    <Guard><Screen>
      <Header title={`${t('edit')} · ${kind}`} onBack={() => nav.goBack()} />
      <Field label="ID" value={docId} onChangeText={setDocId} editable={!existing} autoCapitalize="none" />
      {schema[kind].map(f => {
        const v = vals[f.k];
        if (f.type === 'bool') return <View key={f.k} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}><T style={{ flex: 1 }}>{f.label}</T><Switch value={!!v} onValueChange={x => set(f.k, x)} /></View>;
        if (f.type === 'level') return <View key={f.k}><T sub size={13}>{f.label}</T><ChoiceRow value={v} onChange={x => set(f.k, x)} options={[{ v: 'beginner', label: t('beginner') }, { v: 'intermediate', label: t('intermediate') }, { v: 'advanced', label: t('advanced') }]} /></View>;
        if (f.type === 'bilines') return <View key={f.k}><T sub size={13}>{f.label}</T><Field label="AR" value={v.ar} multiline onChangeText={x => set(f.k, { ...v, ar: x })} /><Field label="EN" value={v.en} multiline onChangeText={x => set(f.k, { ...v, en: x })} /></View>;
        if (f.type === 'images') return <View key={f.k} style={{ marginBottom: 12 }}><T sub size={13}>{f.label}</T>{v.map((u: string) => <Image key={u} source={{ uri: u }} style={{ height: 100, borderRadius: 10, marginVertical: 4 }} />)}<Btn kind="ghost" icon="image" label={t('uploadImage')} onPress={() => upload(f.k)} /></View>;
        return <Field key={f.k} label={f.label} value={String(v ?? '')} multiline={f.type === 'multi'} onChangeText={x => set(f.k, x)} keyboardType={f.type === 'num' ? 'number-pad' : 'default'} />;
      })}
      <Btn label={t('save')} onPress={save} loading={busy} />
    </Screen></Guard>
  );
}

export function AdminUsersScreen() {
  const nav = useNavigation<any>(); const { t } = useI18n(); const [users, setUsers] = useState<any[]>([]); const [loading, setLoading] = useState(true);
  const load = async () => { const s = await getDocs(query(collection(db!, 'users'), limit(200))); setUsers(s.docs.map(d => ({ id: d.id, ...d.data() }))); setLoading(false); };
  useEffect(() => { load().catch(() => setLoading(false)); }, []);
  return (
    <Guard><Screen>
      <Header title={t('manageUsers')} onBack={() => nav.goBack()} />
      {loading && <ActivityIndicator />}
      {users.map(u => (
        <Card key={u.id}><T bold>{u.displayName || u.email || (u.isAnonymous ? 'guest' : u.id)}</T><T sub size={11}>{u.email} · {u.id}</T>
          <ChoiceRow value={u.plan === 'premium' ? 'premium' : 'free'} onChange={async p => { await updateDoc(doc(db!, 'users', u.id), { plan: p }); load(); }} options={[{ v: 'free', label: t('planFree') }, { v: 'premium', label: t('planPremium') }]} /></Card>))}
      <T sub size={11}>Admin role is granted only by Firebase custom claims (see README), never from the app.</T>
    </Screen></Guard>
  );
}

export function AdminReportsScreen() {
  const nav = useNavigation<any>(); const { t } = useI18n(); const [rows, setRows] = useState<any[]>([]);
  const load = async () => { const s = await getDocs(query(collection(db!, 'reports'), orderBy('createdAt', 'desc'), limit(100))); setRows(s.docs.map(d => ({ id: d.id, ...d.data() }))); };
  useEffect(() => { load().catch(() => {}); }, []);
  return (
    <Guard><Screen>
      <Header title={t('reportsTitle')} onBack={() => nav.goBack()} />
      {rows.length === 0 && <T sub>{t('noResults')}</T>}
      {rows.map(r => (
        <Card key={r.id}><T size={12} sub>{r.status} · {r.conversationId}</T>
          <T size={13}>Q: {r.question}</T><T size={13}>A: {r.answer}</T>
          {r.status === 'open' && <Btn label={t('resolve')} onPress={async () => { await updateDoc(doc(db!, 'reports', r.id), { status: 'resolved' }); load(); }} style={{ marginTop: 6 }} />}
        </Card>))}
    </Screen></Guard>
  );
}
