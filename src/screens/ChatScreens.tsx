import React, { useEffect, useRef, useState } from 'react';
import { View, FlatList, TouchableOpacity, Alert, Image, KeyboardAvoidingView, Platform, TextInput, ActivityIndicator, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Markdown from 'react-native-markdown-display';
import * as Clipboard from 'expo-clipboard';
import * as ImagePicker from 'expo-image-picker';
import { collection, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { db } from '../config/firebase';
import { Screen, Card, T, Header, Btn, Banner, Empty, Field, font } from '../components/UI';
import { useI18n } from '../i18n';
import { useTheme } from '../theme';
import { useAuth } from '../context/AuthContext';
import { firebaseConfigured } from '../config/env';
import * as chat from '../services/chat';
import { ALLOWED_IMAGE_TYPES } from '../utils/validate';

export function ChatsScreen() {
  const nav = useNavigation<any>(); const { t } = useI18n(); const { c } = useTheme(); const { user } = useAuth();
  const [list, setList] = useState<chat.Conv[]>([]); const [loading, setLoading] = useState(true);
  const [renaming, setRenaming] = useState<string | null>(null); const [title, setTitle] = useState('');
  useEffect(() => {
    if (!db || !user) { setLoading(false); return; }
    return onSnapshot(query(collection(db, 'conversations'), where('uid', '==', user.uid), orderBy('updatedAt', 'desc')), s => { setList(s.docs.map(d => ({ id: d.id, ...(d.data() as any) }))); setLoading(false); }, () => setLoading(false));
  }, [user?.uid]);
  if (!firebaseConfigured) return <Screen><Header title={t('ask')} /><Banner kind="warn" text={t('aiNotReady')} /><Banner text={t('fbMissing')} /></Screen>;
  if (!user) return <Screen><Header title={t('ask')} /><Banner text={t('loginForAI')} /><Btn label={t('login')} onPress={() => nav.navigate('Auth')} /></Screen>;
  return (
    <Screen>
      <T bold size={24} style={{ marginBottom: 8 }}>{t('ask')}</T>
      <Btn label={t('newChat')} icon="add-circle" onPress={() => nav.navigate('Chat', {})} />
      <T sub size={11} style={{ marginVertical: 8 }}>{t('disclaimer')}</T>
      {loading && <ActivityIndicator color={c.accent} />}
      {!loading && list.length === 0 && <Empty text={t('chats')} icon="chatbubbles-outline" />}
      {list.map(cv => (
        <Card key={cv.id} onPress={() => nav.navigate('Chat', { id: cv.id })}>
          {renaming === cv.id ? (
            <View><Field value={title} onChangeText={setTitle} maxLength={80} autoFocus />
              <View style={{ flexDirection: 'row', gap: 8 }}><View style={{ flex: 1 }}><Btn label={t('save')} onPress={async () => { await chat.renameConversation(cv.id, title); setRenaming(null); }} /></View><View style={{ flex: 1 }}><Btn kind="ghost" label={t('cancel')} onPress={() => setRenaming(null)} /></View></View></View>
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Ionicons name="chatbubble-ellipses" size={22} color={c.accent} /><T bold style={{ flex: 1 }} numberOfLines={1}>{cv.title}</T>
              <TouchableOpacity hitSlop={8} onPress={() => { setRenaming(cv.id); setTitle(cv.title); }}><Ionicons name="pencil" size={20} color={c.sub} /></TouchableOpacity>
              <TouchableOpacity hitSlop={8} onPress={() => Alert.alert(t('confirmDelete'), cv.title, [{ text: t('cancel') }, { text: t('delete'), style: 'destructive', onPress: () => chat.deleteConversation(cv.id) }])}><Ionicons name="trash" size={20} color={c.danger} /></TouchableOpacity>
            </View>
          )}
        </Card>
      ))}
    </Screen>
  );
}

function Bubble({ m, convId, last, onRegen, question }: { m: chat.Msg; convId: string; last: boolean; onRegen: () => void; question: string }) {
  const { c } = useTheme(); const { t } = useI18n(); const mine = m.role === 'user';
  const [img, setImg] = useState<string | null>(null);
  useEffect(() => { if (m.imagePath) chat.imageUrl(m.imagePath).then(setImg).catch(() => {}); }, [m.imagePath]);
  const md = { body: { ...font(), color: mine ? c.userText : c.text, fontSize: 15 }, code_inline: { backgroundColor: 'rgba(120,120,120,0.2)' }, code_block: { backgroundColor: '#0B1F3A', color: '#E6F5EC', padding: 8, borderRadius: 8, fontFamily: 'Courier' }, fence: { backgroundColor: '#0B1F3A', color: '#E6F5EC', padding: 8, borderRadius: 8, fontFamily: 'Courier' }, link: { color: '#1FA35B' }, heading1: { ...font(true) }, heading2: { ...font(true) }, strong: { ...font(true) } };
  return (
    <View style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '88%', marginBottom: 10 }}>
      <View style={{ backgroundColor: mine ? c.userBubble : c.botBubble, borderRadius: 18, padding: 12, borderWidth: mine ? 0 : 1, borderColor: c.border }}>
        {img && <Image source={{ uri: img }} style={{ width: 220, height: 160, borderRadius: 10, marginBottom: 8 }} resizeMode="cover" />}
        {m.text ? <Markdown style={md as any} onLinkPress={(u: string) => { Linking.openURL(u); return false; }}>{m.text}</Markdown> : null}
      </View>
      {!mine && (
        <View style={{ flexDirection: 'row', gap: 16, marginTop: 4, paddingHorizontal: 6 }}>
          <TouchableOpacity onPress={async () => { await Clipboard.setStringAsync(m.text); Alert.alert(t('copied')); }}><Ionicons name="copy-outline" size={18} color={c.sub} /></TouchableOpacity>
          {last && <TouchableOpacity onPress={onRegen}><Ionicons name="refresh" size={18} color={c.sub} /></TouchableOpacity>}
          <TouchableOpacity onPress={() => Alert.alert(t('report'), '', [{ text: t('cancel') }, { text: t('report'), onPress: async () => { await chat.reportAnswer(convId, m.id, 'user-report', question, m.text); Alert.alert(t('reportSent')); } }])}><Ionicons name="flag-outline" size={18} color={c.sub} /></TouchableOpacity>
        </View>
      )}
    </View>
  );
}

export function ChatScreen() {
  const nav = useNavigation<any>(); const { params } = useRoute<any>(); const { t } = useI18n(); const { c } = useTheme(); const ins = useSafeAreaInsets();
  const [convId, setConvId] = useState<string | undefined>(params?.id);
  const [msgs, setMsgs] = useState<chat.Msg[]>([]); const [text, setText] = useState(params?.seed ? `${params.seed}: ` : '');
  const [img, setImg] = useState<string | null>(null); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const list = useRef<FlatList>(null);
  useEffect(() => {
    if (!db || !convId) return;
    return onSnapshot(query(collection(db, 'conversations', convId, 'messages'), orderBy('createdAt', 'asc')), s => setMsgs(s.docs.map(d => ({ id: d.id, ...(d.data({ serverTimestamps: 'estimate' }) as any) }))), () => {});
  }, [convId]);
  useEffect(() => { setTimeout(() => list.current?.scrollToEnd({ animated: true }), 100); }, [msgs.length, busy]);
  const fail = (e: any) => { const k = chat.errorKind(e); setErr(k === 'limit' ? t('aiLimit') : k === 'notready' ? t('aiNotReady') : k === 'auth' ? t('loginForAI') : t('error')); };
  const pick = async (camera: boolean) => {
    const perm = camera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;
    const r = await (camera ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync)({ mediaTypes: ['images'], quality: 0.9 });
    if (r.canceled || !r.assets[0]) return;
    const a = r.assets[0];
    if (a.mimeType && !ALLOWED_IMAGE_TYPES.includes(a.mimeType)) return Alert.alert(t('invalid'), 'JPG / PNG / WebP');
    setImg(a.uri);
  };
  const send = async () => {
    const body = text.trim(); if ((!body && !img) || busy) return;
    setErr(''); setBusy(true);
    try {
      let id = convId; if (!id) { id = await chat.createConversation(body.slice(0, 40) || t('newChat')); setConvId(id); }
      let path: string | undefined; if (img) path = await chat.uploadImage(img);
      setText(''); setImg(null);
      await chat.sendMessage(id, body || '(image)', path);
    } catch (e: any) { fail(e); } finally { setBusy(false); }
  };
  const regen = async () => { if (!convId) return; setErr(''); setBusy(true); try { await chat.regenerate(convId); } catch (e) { fail(e); } finally { setBusy(false); } };
  const lastBot = [...msgs].reverse().find(m => m.role === 'assistant')?.id;
  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: ins.top }}>
      <Header title={t('ask')} onBack={() => nav.goBack()} right={<TouchableOpacity onPress={() => { setConvId(undefined); setMsgs([]); setErr(''); }}><Ionicons name="add-circle-outline" size={26} color={c.accent} /></TouchableOpacity>} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <FlatList ref={list} data={msgs} keyExtractor={m => m.id} contentContainerStyle={{ padding: 14 }}
          ListEmptyComponent={<View><Empty text={t('askShortcutSub')} icon="sparkles" /><T sub size={11} style={{ textAlign: 'center' }}>{t('disclaimer')}</T><T sub size={11} style={{ textAlign: 'center', marginTop: 6 }}>{t('privacyShot')}</T></View>}
          renderItem={({ item, index }) => <Bubble m={item} convId={convId!} last={item.id === lastBot} onRegen={regen} question={msgs[index - 1]?.text ?? ''} />}
          ListFooterComponent={<>{busy && <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><ActivityIndicator color={c.accent} /><T sub size={13}>{t('thinking')}</T></View>}{err ? <Banner kind="error" text={err} /> : null}</>} />
        {img && <View style={{ paddingHorizontal: 14 }}><View style={{ width: 70 }}><Image source={{ uri: img }} style={{ width: 70, height: 70, borderRadius: 10 }} /><TouchableOpacity onPress={() => setImg(null)} style={{ position: 'absolute', top: -6, end: -6 }}><Ionicons name="close-circle" size={22} color={c.danger} /></TouchableOpacity></View></View>}
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, padding: 10, paddingBottom: 10 + ins.bottom * 0.5, borderTopWidth: 1, borderTopColor: c.border, backgroundColor: c.card }}>
          <TouchableOpacity onPress={() => pick(false)} hitSlop={6}><Ionicons name="image-outline" size={26} color={c.accent} /></TouchableOpacity>
          <TouchableOpacity onPress={() => pick(true)} hitSlop={6}><Ionicons name="camera-outline" size={26} color={c.accent} /></TouchableOpacity>
          <TextInput value={text} onChangeText={setText} multiline maxLength={4000} placeholder={t('typeQuestion')} placeholderTextColor={c.sub} style={[font(), { flex: 1, maxHeight: 120, backgroundColor: c.bg, color: c.text, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8, fontSize: 15 }]} />
          <TouchableOpacity onPress={send} disabled={busy} style={{ backgroundColor: c.accent, width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', opacity: busy ? 0.5 : 1 }}><Ionicons name="send" size={20} color="#fff" /></TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}
