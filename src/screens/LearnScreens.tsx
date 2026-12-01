import React, { useEffect, useState } from 'react';
import { View, Linking, Image, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Screen, Card, T, Header, Chip, Btn, LevelBadge, SectionTitle, Empty } from '../components/UI';
import { useI18n, pick } from '../i18n';
import { useTheme } from '../theme';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';

const Progress = ({ v }: { v: number }) => { const { c } = useTheme(); return <View style={{ height: 6, backgroundColor: c.border, borderRadius: 3, marginTop: 8 }}><View style={{ height: 6, width: `${Math.round(v * 100)}%`, backgroundColor: c.accent, borderRadius: 3 }} /></View>; };

export function LearnScreen() {
  const nav = useNavigation<any>(); const { t, lang } = useI18n(); const { categories, courses, progressOf, projects } = useData(); const { plan } = useAuth();
  const [cat, setCat] = useState<string>('all');
  const list = courses.filter(c => cat === 'all' || c.categoryId === cat);
  return (
    <Screen>
      <T bold size={24} style={{ marginBottom: 8 }}>{t('learn')}</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        <Chip label={t('seeAll')} active={cat === 'all'} onPress={() => setCat('all')} />
        {categories.map(c => <Chip key={c.id} label={pick(c.title, lang)} active={cat === c.id} onPress={() => setCat(c.id)} />)}
      </View>
      {list.length === 0 && <Empty text={t('noResults')} />}
      {list.map(c => (
        <Card key={c.id} onPress={() => nav.navigate('Course', { id: c.id })}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T bold size={16} style={{ flex: 1 }}>{pick(c.title, lang)}</T>{c.premium && <Ionicons name={plan === 'premium' ? 'star' : 'lock-closed'} size={18} color="#E0A800" />}</View>
          <T sub size={12}>{pick(c.description, lang)}</T>
          <View style={{ flexDirection: 'row', marginTop: 8 }}><LevelBadge level={c.level} /></View>
          <Progress v={progressOf(c.id)} />
        </Card>
      ))}
      <Btn label={t('projects')} icon="flask" kind="ghost" onPress={() => nav.navigate('Projects')} />
    </Screen>
  );
}

export function CourseScreen() {
  const nav = useNavigation<any>(); const { params } = useRoute<any>(); const { t, lang } = useI18n();
  const { courses, lessons, done, progressOf } = useData(); const { plan } = useAuth();
  const course = courses.find(c => c.id === params.id); const ls = lessons.filter(l => l.courseId === params.id);
  if (!course) return <Screen><Header title={t('error')} onBack={() => nav.goBack()} /></Screen>;
  const locked = course.premium && plan !== 'premium';
  return (
    <Screen>
      <Header title={pick(course.title, lang)} onBack={() => nav.goBack()} />
      <T sub style={{ marginBottom: 6 }}>{pick(course.description, lang)}</T>
      <T size={12} sub>{t('progress')}: {Math.round(progressOf(course.id) * 100)}%</T><Progress v={progressOf(course.id)} />
      {locked && <Card style={{ marginTop: 12 }} onPress={() => nav.navigate('Subscription')}><T bold>🔒 {t('lockedPremium')}</T></Card>}
      <SectionTitle title={t('lessons')} />
      {ls.length === 0 && <Empty text={t('noResults')} />}
      {ls.map((l, i) => (
        <Card key={l.id} onPress={() => (locked || (l.premium && plan !== 'premium')) ? nav.navigate('Subscription') : nav.navigate('Lesson', { id: l.id })}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Ionicons name={done.includes(l.id) ? 'checkmark-circle' : 'ellipse-outline'} size={24} color="#1FA35B" />
            <View style={{ flex: 1 }}><T bold>{i + 1}. {pick(l.title, lang)}</T><T sub size={12}>{l.minutes} {t('minutes')} · {t(l.level)}</T></View>
          </View>
        </Card>
      ))}
    </Screen>
  );
}

export function LessonScreen() {
  const nav = useNavigation<any>(); const { params } = useRoute<any>(); const { t, lang } = useI18n(); const { c } = useTheme();
  const { lessons, bookmarks, toggleBookmark, done, setDone, markViewed } = useData();
  const l = lessons.find(x => x.id === params.id);
  useEffect(() => { if (l) markViewed(l.id); }, [l?.id]);
  if (!l) return <Screen><Header title={t('error')} onBack={() => nav.goBack()} /></Screen>;
  const saved = bookmarks.includes(l.id), isDone = done.includes(l.id);
  const related = lessons.filter(x => l.related.includes(x.id));
  return (
    <Screen>
      <Header title={pick(l.title, lang)} onBack={() => nav.goBack()} right={<TouchableOpacity onPress={() => toggleBookmark(l.id)}><Ionicons name={saved ? 'bookmark' : 'bookmark-outline'} size={24} color={c.accent} /></TouchableOpacity>} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}><LevelBadge level={l.level} /><Chip label={`${l.minutes} ${t('minutes')}`} icon="time" /></View>
      <T style={{ marginBottom: 10 }}>{pick(l.description, lang)}</T>
      {l.imageUrls.map(u => <Image key={u} source={{ uri: u }} style={{ width: '100%', height: 190, borderRadius: 14, marginBottom: 10 }} resizeMode="cover" />)}
      <SectionTitle title={t('steps')} />
      {l.steps.map((s, i) => (
        <Card key={i}><View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}><T bold color="#fff" size={13}>{i + 1}</T></View>
          <T style={{ flex: 1, lineHeight: 24 }}>{pick(s, lang)}</T></View></Card>
      ))}
      {l.videoUrl ? <Btn label={t('openVideo')} icon="logo-youtube" kind="ghost" onPress={() => Linking.openURL(l.videoUrl!)} style={{ marginBottom: 10 }} /> : null}
      {l.reference ? <T sub size={12}>{t('reference')}: {l.reference}</T> : null}
      <Btn label={isDone ? t('done') : t('markDone')} icon={isDone ? 'checkmark-circle' : 'checkmark'} onPress={() => setDone(l.id, !isDone)} kind={isDone ? 'ghost' : 'primary'} />
      <Btn label={t('ask')} icon="sparkles" kind="ghost" style={{ marginTop: 8 }} onPress={() => nav.navigate('Chat', { seed: pick(l.title, lang) })} />
      {related.length > 0 && <><SectionTitle title={t('related')} />{related.map(r => <Card key={r.id} onPress={() => nav.push('Lesson', { id: r.id })}><T bold>{pick(r.title, lang)}</T></Card>)}</>}
    </Screen>
  );
}

export function ProjectsScreen() {
  const nav = useNavigation<any>(); const { t, lang } = useI18n(); const { projects } = useData();
  return (
    <Screen>
      <Header title={t('projects')} onBack={() => nav.goBack()} />
      {projects.map(p => <Card key={p.id} onPress={() => nav.navigate('Project', { id: p.id })}><T bold>{pick(p.title, lang)}</T><T sub size={12}>{pick(p.description, lang)}</T><View style={{ flexDirection: 'row', marginTop: 6 }}><LevelBadge level={p.level} /></View></Card>)}
    </Screen>
  );
}

export function ProjectScreen() {
  const nav = useNavigation<any>(); const { params } = useRoute<any>(); const { t, lang } = useI18n();
  const p = useData().projects.find(x => x.id === params.id);
  if (!p) return <Screen><Header title={t('error')} onBack={() => nav.goBack()} /></Screen>;
  return (
    <Screen>
      <Header title={pick(p.title, lang)} onBack={() => nav.goBack()} />
      <LevelBadge level={p.level} />
      <T style={{ marginVertical: 8 }}>{pick(p.description, lang)}</T>
      <SectionTitle title={t('requiredData')} /><Card><T>{pick(p.requiredData, lang)}</T></Card>
      <SectionTitle title={t('objectives')} /><Card>{p.objectives.map((o, i) => <T key={i} style={{ marginBottom: 4 }}>• {pick(o, lang)}</T>)}</Card>
      <SectionTitle title={t('steps')} />{p.steps.map((s, i) => <Card key={i}><T>{i + 1}. {pick(s, lang)}</T></Card>)}
      <SectionTitle title={t('expected')} /><Card><T>{pick(p.expected, lang)}</T></Card>
    </Screen>
  );
}
