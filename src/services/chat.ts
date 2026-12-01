import { collection, addDoc, doc, updateDoc, deleteDoc, getDocs, query, orderBy, serverTimestamp, writeBatch, limit, where } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { httpsCallable } from 'firebase/functions';
import * as ImageManipulator from 'expo-image-manipulator';
import { db, storage, fns, auth } from '../config/firebase';
import { clean, MAX_IMAGE_BYTES } from '../utils/validate';

export interface Msg { id: string; role: 'user' | 'assistant'; text: string; imagePath?: string; createdAt?: any; error?: boolean }
export interface Conv { id: string; title: string; updatedAt?: any }

const need = () => { if (!db || !auth?.currentUser) throw new Error('not-ready'); return { db, uid: auth.currentUser.uid }; };

export async function createConversation(title: string) {
  const { db, uid } = need();
  const r = await addDoc(collection(db, 'conversations'), { uid, title: clean(title, 80) || 'New chat', createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  return r.id;
}
export const renameConversation = (id: string, title: string) => { const { db } = need(); return updateDoc(doc(db, 'conversations', id), { title: clean(title, 80), updatedAt: serverTimestamp() }); };
export async function deleteConversation(id: string) {
  const { db } = need();
  const msgs = await getDocs(collection(db, 'conversations', id, 'messages'));
  const b = writeBatch(db); msgs.docs.forEach(d => b.delete(d.ref)); b.delete(doc(db, 'conversations', id)); await b.commit();
}
export async function uploadImage(uri: string): Promise<string> {
  if (!storage) throw new Error('not-ready'); const { uid } = need();
  // Resize + re-encode as JPEG: validates it is an image, limits size, and strips EXIF/GPS metadata (privacy).
  const out = await ImageManipulator.manipulateAsync(uri, [{ resize: { width: 1600 } }], { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG });
  const blob = await (await fetch(out.uri)).blob();
  if (blob.size > MAX_IMAGE_BYTES) throw new Error('image-too-large');
  const path = `users/${uid}/uploads/${Date.now()}.jpg`;
  await uploadBytes(ref(storage, path), blob, { contentType: 'image/jpeg' });
  return path;
}
export const imageUrl = (path: string) => getDownloadURL(ref(storage!, path));

export async function sendMessage(convId: string, text: string, imagePath?: string) {
  const { db, uid } = need();
  const data: any = { uid, role: 'user', text: clean(text, 4000), createdAt: serverTimestamp() };
  if (imagePath) data.imagePath = imagePath;
  await addDoc(collection(db, 'conversations', convId, 'messages'), data);
  await updateDoc(doc(db, 'conversations', convId), { updatedAt: serverTimestamp() });
  return askAI(convId);
}
export async function askAI(convId: string) {
  if (!fns) throw new Error('not-ready');
  const call = httpsCallable<{ conversationId: string }, { ok: boolean }>(fns, 'askGisEngineer', { timeout: 120000 });
  await call({ conversationId: convId });
}
export async function regenerate(convId: string) {
  const { db } = need();
  const last = await getDocs(query(collection(db, 'conversations', convId, 'messages'), orderBy('createdAt', 'desc'), limit(1)));
  const d = last.docs[0]; if (d && d.data().role === 'assistant') await deleteDoc(d.ref);
  await askAI(convId);
}
export async function reportAnswer(convId: string, messageId: string, reason: string, question: string, answer: string) {
  const { db, uid } = need();
  await addDoc(collection(db, 'reports'), { uid, conversationId: convId, messageId, reason: clean(reason, 500), question: clean(question, 4000), answer: clean(answer, 8000), status: 'open', createdAt: serverTimestamp() });
}
export const errorKind = (e: any): 'limit' | 'auth' | 'notready' | 'other' => {
  const c = String(e?.code ?? e?.message ?? '');
  if (c.includes('resource-exhausted')) return 'limit';
  if (c.includes('unauthenticated') || c.includes('permission')) return 'auth';
  if (c.includes('not-found') || c.includes('unavailable') || c.includes('not-ready') || c.includes('internal')) return 'notready';
  return 'other';
};
