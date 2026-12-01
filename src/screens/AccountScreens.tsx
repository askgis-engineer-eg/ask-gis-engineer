import React, { useState } from 'react';
import { View, Alert, Linking, Image, TouchableOpacity, Switch } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import * as ImageManipulator from 'expo-image-manipulator';
import { Screen, Card, T, Header, Btn, Banner, SectionTitle } from '../components/UI';
import { ChoiceRow } from '../components/ChoiceRow';
import { useI18n, pick } from '../i18n';
import { useTheme } from '../theme';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { storage } from '../config/firebase';
import { env, firebaseConfigured } from '../config/env';

export const FREE_DAILY = 10; // keep in sync with functions/src/index.ts

export function AccountScreen() {
  const nav = useNavigation<any>(); const { t } = useI18n(); const { c } = useTheme();
  const { user, isGuest, isAdmin, plan, logout, setPhoto } = useAuth();
  const changePhoto = async () => {
    if (!storage || !user) return;
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8 });
    if (r.canceled) return;
    try {
      const out = await ImageManipulator.manipulateAsync(r.assets[0].uri, [{ resize: { width: 512 } }], { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG });
      const blob = await (await fetch(out.uri)).blob();
      const p = ref(storage, `users/${user.uid}/profile.jpg`); await uploadBytes(p, blob, { contentType: 'image/jpeg' });
      await setPhoto(await getDownloadURL(p));
    } catch { Alert.alert(t('error')); }
  };
  const Row = ({ icon, label, onPress }: { icon: any; label: string; onPress: () => void }) => (
    <Card onPress={onPress}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Ionicons name={icon} size={22} color={c.accent} /><T bold style={{ flex: 1 }}>{label}</T><Ionicons name="chevron-forward" size={18} color={c.sub} style={{ transform: [{ scaleX: t('home') === 'Home' ? 1 : -1 }] }} /></View></Card>
  );
  return (
    <Screen>
      <T bold size={24} style={{ marginBottom: 8 }}>{t('account')}</T>
      {!firebaseConfigured && <Banner kind="warn" text={t('fbMissing')} />}
      <Card style={{ alignItems: 'center' }}>
        <TouchableOpacity onPress={changePhoto} disabled={!user || isGuest}>
          {user?.photoURL ? <Image source={{ uri: user.photoURL }} style={{ width: 84, height: 84, borderRadius: 42 }} /> : <View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: c.chip, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="person" size={40} color={c.accent} /></View>}
        </TouchableOpacity>
        <T bold size={18} style={{ marginTop: 8 }}>{user?.displayName || (isGuest ? t('guest') : user?.email || '—')}</T>
        {user?.email ? <T sub size={13}>{user.email}</T> : null}
        <T size={12} color={plan === 'premium' ? '#E0A800' : c.accent} bold>{plan === 'premium' ? t('planPremium') : t('planFree')}</T>
      </Card>
      {isGuest && <Banner text={t('guestNote')} />}
      {(!user || isGuest) && firebaseConfigured && <Btn label={t('register')} onPress={() => nav.navigate('Auth')} style={{ marginBottom: 12 }} />}
      <Row icon="bookmark" label={t('savedLessons')} onPress={() => nav.navigate('Saved')} />
      <Row icon="star" label={t('subscription')} onPress={() => nav.navigate('Subscription')} />
      <Row icon="settings" label={t('settings')} onPress={() => nav.navigate('Settings')} />
      {isAdmin && <Row icon="shield-checkmark" label={t('adminPanel')} onPress={() => nav.navigate('Admin')} />}
      {user && <Btn kind="ghost" label={t('logout')} icon="log-out-outline" onPress={() => logout()} />}
    </Screen>
  );
}

export function SavedScreen() {
  const nav = useNavigation<any>(); const { t, lang } = useI18n(); const { lessons, bookmarks, done } = useData();
  const list = lessons.filter(l => bookmarks.includes(l.id));
  return (
    <Screen>
      <Header title={t('savedLessons')} onBack={() => nav.goBack()} />
      {list.length === 0 && <T sub>{t('noResults')}</T>}
      {list.map(l => <Card key={l.id} onPress={() => nav.navigate('Lesson', { id: l.id })}><T bold>{pick(l.title, lang)}</T>{done.includes(l.id) && <T size={12} color="#1FA35B">{t('done')}</T>}</Card>)}
      <SectionTitle title={t('savedChats')} /><Btn kind="ghost" icon="chatbubbles" label={t('chats')} onPress={() => nav.navigate('Ask')} />
    </Screen>
  );
}

export function SettingsScreen() {
  const nav = useNavigation<any>(); const { t, lang, setLang } = useI18n(); const { mode, setMode } = useTheme(); const { user, removeAccount } = useAuth();
  const [notif, setNotif] = useState(true);
  React.useEffect(() => { AsyncStorage.getItem('notif').then(v => v !== null && setNotif(v === '1')); }, []);
  return (
    <Screen>
      <Header title={t('settings')} onBack={() => nav.goBack()} />
      <SectionTitle title={t('language')} /><ChoiceRow value={lang} onChange={setLang} options={[{ v: 'ar', label: 'العربية' }, { v: 'en', label: 'English' }]} />
      <SectionTitle title={t('theme')} /><ChoiceRow value={mode} onChange={setMode} options={[{ v: 'system', label: t('system') }, { v: 'light', label: t('light') }, { v: 'dark', label: t('dark') }]} />
      <SectionTitle title={t('notifications')} />
      <Card><View style={{ flexDirection: 'row', alignItems: 'center' }}><T style={{ flex: 1 }}>{t('notifications')}</T><Switch value={notif} onValueChange={v => { setNotif(v); AsyncStorage.setItem('notif', v ? '1' : '0'); }} /></View><T sub size={11}>{t('notifNote')}</T></Card>
      <Card onPress={() => nav.navigate('Legal', { k: 'privacy' })}><T bold>{t('privacy')}</T></Card>
      <Card onPress={() => nav.navigate('Legal', { k: 'terms' })}><T bold>{t('terms')}</T></Card>
      <Card onPress={() => nav.navigate('Legal', { k: 'about' })}><T bold>{t('about')}</T></Card>
      <Card onPress={() => env.supportEmail ? Linking.openURL(`mailto:${env.supportEmail}?subject=Ask%20GIS%20Engineer`) : Alert.alert(t('contact'), 'EXPO_PUBLIC_SUPPORT_EMAIL not set')}><T bold>{t('contact')}</T><T sub size={12}>{env.supportEmail || '—'}</T></Card>
      {user && <Btn kind="danger" icon="trash" label={t('deleteAccount')} onPress={() => Alert.alert(t('deleteAccount'), t('confirmDelete'), [{ text: t('cancel') }, { text: t('delete'), style: 'destructive', onPress: async () => { try { await removeAccount(); } catch { Alert.alert(t('error'), 'Sign in again, then retry.'); } } }])} />}
    </Screen>
  );
}

export function SubscriptionScreen() {
  const nav = useNavigation<any>(); const { t } = useI18n(); const { plan } = useAuth();
  return (
    <Screen>
      <Header title={t('subscription')} onBack={() => nav.goBack()} />
      <Card><T sub size={12}>{t('plan')}</T><T bold size={20}>{plan === 'premium' ? t('planPremium') : t('planFree')}</T></Card>
      <Card><T bold>{t('free')}</T><T>• {t('lessons')} / {t('tools')}</T><T>• {FREE_DAILY} {t('freeQuota')}</T></Card>
      <Card><T bold color="#E0A800">{t('planPremium')}</T><T>• {t('courses')} ({t('premium')})</T><T>• AI+</T></Card>
      <Banner kind="warn" text={t('premiumInfo')} />
      <Btn label={t('payNotReady')} icon="card" disabled onPress={() => {}} />
    </Screen>
  );
}

const legal = {
  privacy: { ar: 'سياسة الخصوصية (نموذج يجب مراجعته قبل النشر)\n\nنجمع: البريد والاسم (عند التسجيل)، تقدمك في الدروس، محادثاتك مع المساعد، والصور التي ترفعها بنفسك. لا نبيع بياناتك. الصور والمحادثات تُحفظ في حسابك فقط وتُرسل لمزود الذكاء الاصطناعي لتوليد الإجابة. يمكنك حذف محادثاتك وحسابك من التطبيق. موقع GPS يُقرأ على جهازك ولا يُرسل لخوادمنا.', en: 'Privacy policy (template, review before publishing)\n\nWe collect: email and name (when registering), lesson progress, your assistant conversations, and images you upload. We do not sell data. Images and conversations are stored under your account only and sent to the AI provider to generate answers. You can delete conversations and your account in the app. GPS location is read on-device and not sent to our servers.' },
  terms: { ar: 'شروط الاستخدام (نموذج يجب مراجعته قبل النشر)\n\nالتطبيق لأغراض تعليمية. إجابات المساعد الذكي قد تحتوي أخطاء ولا تغني عن مراجعة مختص قبل استخدامها في أعمال رسمية أو مساحية. يُمنع إساءة استخدام الخدمة أو رفع محتوى غير قانوني.', en: 'Terms of service (template, review before publishing)\n\nThe app is for educational use. AI answers may contain mistakes and do not replace review by a professional before use in official or survey work. Abuse of the service or uploading unlawful content is prohibited.' },
  about: { ar: 'اسأل مهندس GIS — تطبيق تعليمي للمساحة ونظم المعلومات الجغرافية.\nالإصدار 1.0.0\nخرائط © مساهمو OpenStreetMap.', en: 'Ask GIS Engineer — an educational app for surveying and GIS.\nVersion 1.0.0\nMaps © OpenStreetMap contributors.' },
};
export function LegalScreen() {
  const nav = useNavigation<any>(); const { params } = useRoute<any>(); const { t, lang } = useI18n();
  return <Screen><Header title={t(params.k === 'privacy' ? 'privacy' : params.k === 'terms' ? 'terms' : 'about')} onBack={() => nav.goBack()} /><T style={{ lineHeight: 26 }}>{(legal as any)[params.k][lang]}</T></Screen>;
}
