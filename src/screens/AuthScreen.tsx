import React, { useState } from 'react';
import { View, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Screen, T, Field, Btn, Banner } from '../components/UI';
import { useI18n } from '../i18n';
import { useAuth } from '../context/AuthContext';
import { isEmail } from '../utils/validate';
import { useNavigation } from '@react-navigation/native';

export default function AuthScreen() {
  const { t } = useI18n(); const { signIn, register, guest, reset, user } = useAuth(); const nav = useNavigation<any>();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState(''); const [email, setEmail] = useState(''); const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const run = async (fn: () => Promise<void>) => {
    setErr(''); setBusy(true);
    try { await fn(); if (user && nav.canGoBack()) nav.goBack(); } catch (e: any) { setErr(e?.message === 'firebase-not-configured' ? t('fbMissing') : t('authErr')); } finally { setBusy(false); }
  };
  const submit = () => {
    if (!isEmail(email)) return setErr(t('emailBad'));
    if (pw.length < 6) return setErr(t('pwShort'));
    run(() => (mode === 'login' ? signIn(email, pw) : register(name.trim(), email, pw)));
  };
  return (
    <Screen>
      <View style={{ alignItems: 'center', marginVertical: 24 }}>
        <View style={{ width: 84, height: 84, borderRadius: 24, backgroundColor: '#0B1F3A', alignItems: 'center', justifyContent: 'center' }}><Ionicons name="globe" size={48} color="#1FA35B" /></View>
        <T bold size={24} style={{ marginTop: 10 }}>{t('appName')}</T><T sub>{t('appNameEn')}</T>
      </View>
      {err ? <Banner kind="error" text={err} /> : null}
      {mode === 'register' && <Field label={t('name')} value={name} onChangeText={setName} maxLength={60} />}
      <Field label={t('email')} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" maxLength={120} />
      <Field label={t('password')} value={pw} onChangeText={setPw} secureTextEntry maxLength={100} />
      <Btn label={mode === 'login' ? t('login') : t('register')} onPress={submit} loading={busy} />
      <View style={{ height: 8 }} />
      {mode === 'login' && <Btn kind="ghost" label={t('forgot')} onPress={() => isEmail(email) ? run(async () => { await reset(email); Alert.alert(t('resetSent')); }) : setErr(t('emailBad'))} />}
      <View style={{ height: 8 }} />
      <Btn kind="ghost" label={mode === 'login' ? t('noAccount') : t('haveAccount')} onPress={() => setMode(mode === 'login' ? 'register' : 'login')} />
      <View style={{ height: 8 }} />
      <Btn kind="ghost" icon="person-outline" label={t('guest')} onPress={() => run(guest)} />
    </Screen>
  );
}
