import React, { useMemo, useState } from 'react';
import { View, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { Screen, Card, T, SectionTitle, Field, Chip, Banner, LevelBadge } from '../components/UI';
import { useI18n, pick } from '../i18n';
import { useTheme } from '../theme';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { firebaseConfigured } from '../config/env';

export default function HomeScreen() {
  const nav = useNavigation<any>(); const { t, lang } = useI18n(); const { c } = useTheme();
  const { lessons, courses, projects, recent, categories } = useData(); const { user } = useAuth();
  const [q, setQ] = useState('');
  const toolList = [
    { k: 'Area', label: t('areaCalc'), icon: 'resize' }, { k: 'Distance', label: t('distCalc'), icon: 'git-compare' },
    { k: 'Coord', label: t('coordConv'), icon: 'locate' }, { k: 'Gps', label: t('gps'), icon: 'navigate-circle' },
  ];
  const results = useMemo(() => {
    const s = q.trim().toLowerCase(); if (!s) return null;
    const has = (b: any) => `${b?.ar ?? ''} ${b?.en ?? ''}`.toLowerCase().includes(s);
    return {
      lessons: lessons.filter(l => has(l.title) || has(l.description)).slice(0, 8),
      tools: toolList.filter(x => x.label.toLowerCase().includes(s)),
      projects: projects.filter(p => has(p.title)).slice(0, 4),
    };
  }, [q, lessons, projects, lang]);
  const quick = [
    { id: 'arcgis', label: 'ArcGIS Pro', icon: 'layers' }, { id: 'qgis', label: 'QGIS', icon: 'map' },
    { id: 'surveying', label: lang === 'ar' ? 'المساحة' : 'Surveying', icon: 'compass' }, { id: 'rs', label: lang === 'ar' ? 'الاستشعار' : 'Remote Sensing', icon: 'earth' },
  ];
  const recentLessons = recent.map(id => lessons.find(l => l.id === id)).filter(Boolean) as typeof lessons;
  const topics = lessons.slice(0, 8);
  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 }}>
        <View style={{ width: 46, height: 46, borderRadius: 14, backgroundColor: '#0B1F3A', alignItems: 'center', justifyContent: 'center' }}><Ionicons name="globe" size={26} color="#1FA35B" /></View>
        <View style={{ flex: 1 }}><T bold size={19}>{t('appName')}</T><T sub size={12}>{t('appNameEn')}</T></View>
      </View>
      {!firebaseConfigured && <Banner kind="warn" text={t('fbMissing')} />}
      <T bold size={22}>{t('welcome')}{user?.displayName ? ` ${user.displayName}` : ''} 👋</T>
      <T sub style={{ marginBottom: 12 }}>{t('welcomeSub')}</T>
      <Field value={q} onChangeText={setQ} placeholder={t('search')} />
      {results ? (
        <View>
          {results.tools.map(x => <Card key={x.k} onPress={() => nav.navigate(x.k)}><T bold>{x.label}</T></Card>)}
          {results.lessons.map(l => <Card key={l.id} onPress={() => nav.navigate('Lesson', { id: l.id })}><T bold>{pick(l.title, lang)}</T><T sub size={12}>{pick(l.description, lang)}</T></Card>)}
          {results.projects.map(p => <Card key={p.id} onPress={() => nav.navigate('Project', { id: p.id })}><T bold>{pick(p.title, lang)}</T></Card>)}
          {!results.tools.length && !results.lessons.length && !results.projects.length && <T sub>{t('noResults')}</T>}
        </View>
      ) : (
        <>
          <TouchableOpacity activeOpacity={0.9} onPress={() => nav.navigate('Ask')} style={{ backgroundColor: '#0B1F3A', borderRadius: 20, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 }}>
            <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: '#1FA35B', alignItems: 'center', justifyContent: 'center' }}><Ionicons name="sparkles" size={24} color="#fff" /></View>
            <View style={{ flex: 1 }}><T bold color="#fff" size={16}>{t('askShortcut')}</T><T color="#B9C7D8" size={12}>{t('askShortcutSub')}</T></View>
          </TouchableOpacity>
          <SectionTitle title={t('quick')} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {quick.map(x => {
              const course = courses.find(cc => cc.categoryId === x.id);
              return (
                <TouchableOpacity key={x.id} style={{ flex: 1, backgroundColor: c.card, borderRadius: 16, paddingVertical: 14, alignItems: 'center', borderWidth: 1, borderColor: c.border }} onPress={() => course ? nav.navigate('Course', { id: course.id }) : nav.navigate('Learn')}>
                  <Ionicons name={x.icon as any} size={24} color={c.accent} /><T size={11} bold style={{ marginTop: 4, textAlign: 'center' }}>{x.label}</T>
                </TouchableOpacity>
              );
            })}
          </View>
          {recentLessons.length > 0 && <>
            <SectionTitle title={t('recent')} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {recentLessons.map(l => <Card key={l.id} style={{ width: 210, marginEnd: 10 }} onPress={() => nav.navigate('Lesson', { id: l.id })}><T bold numberOfLines={2}>{pick(l.title, lang)}</T><T sub size={12}>{l.minutes} {t('minutes')}</T></Card>)}
            </ScrollView></>}
          <SectionTitle title={t('popular')} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{topics.map(l => <Chip key={l.id} label={pick(l.title, lang)} onPress={() => nav.navigate('Lesson', { id: l.id })} />)}</View>
          <SectionTitle title={t('paths')} action={t('seeAll')} onAction={() => nav.navigate('Learn')} />
          {courses.filter(cc => !cc.premium).slice(0, 4).map(cc => (
            <Card key={cc.id} onPress={() => nav.navigate('Course', { id: cc.id })}>
              <T bold>{pick(cc.title, lang)}</T><T sub size={12}>{pick(cc.description, lang)}</T>
              <View style={{ flexDirection: 'row', marginTop: 6 }}><LevelBadge level={cc.level} /></View>
            </Card>))}
          <SectionTitle title={t('featured')} action={t('seeAll')} onAction={() => nav.navigate('Projects')} />
          {projects.slice(0, 3).map(p => <Card key={p.id} onPress={() => nav.navigate('Project', { id: p.id })}><T bold>{pick(p.title, lang)}</T><T sub size={12}>{pick(p.description, lang)}</T></Card>)}
          <T sub size={11} style={{ marginTop: 8 }}>{t('disclaimer')}</T>
        </>
      )}
    </Screen>
  );
}
