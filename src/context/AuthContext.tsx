import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signInAnonymously, signOut, sendPasswordResetEmail, updateProfile, deleteUser, User } from 'firebase/auth';
import { doc, setDoc, onSnapshot, serverTimestamp, deleteDoc } from 'firebase/firestore';
import { auth, db } from '../config/firebase';

interface Ctx {
  user: User | null; ready: boolean; isGuest: boolean; isAdmin: boolean; plan: 'free' | 'premium'; photoURL?: string | null;
  signIn: (e: string, p: string) => Promise<void>; register: (n: string, e: string, p: string) => Promise<void>; guest: () => Promise<void>;
  reset: (e: string) => Promise<void>; logout: () => Promise<void>; setPhoto: (url: string) => Promise<void>; removeAccount: () => Promise<void>;
}
const C = createContext<Ctx>(null as any);
export const useAuth = () => useContext(C);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(!auth);
  const [isAdmin, setAdmin] = useState(false);
  const [plan, setPlan] = useState<'free' | 'premium'>('free');
  useEffect(() => {
    if (!auth) return;
    return onAuthStateChanged(auth, async u => {
      setUser(u); setReady(true);
      if (u) { try { const t = await u.getIdTokenResult(); setAdmin(t.claims.admin === true); } catch { setAdmin(false); } } else setAdmin(false);
    });
  }, []);
  useEffect(() => {
    if (!db || !user) { setPlan('free'); return; }
    return onSnapshot(doc(db, 'users', user.uid), s => setPlan((s.data()?.plan as any) === 'premium' ? 'premium' : 'free'), () => {});
  }, [user?.uid]);
  const ensureProfile = async (u: User, name?: string) => {
    if (!db) return;
    await setDoc(doc(db, 'users', u.uid), { uid: u.uid, displayName: name ?? u.displayName ?? '', email: u.email ?? '', isAnonymous: u.isAnonymous, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }, { merge: true });
  };
  const need = () => { if (!auth) throw new Error('firebase-not-configured'); return auth; };
  const value: Ctx = {
    user, ready, isGuest: !!user?.isAnonymous, isAdmin, plan, photoURL: user?.photoURL,
    signIn: async (e, p) => { await signInWithEmailAndPassword(need(), e.trim(), p); },
    register: async (n, e, p) => { const r = await createUserWithEmailAndPassword(need(), e.trim(), p); await updateProfile(r.user, { displayName: n }); await ensureProfile(r.user, n); },
    guest: async () => { const r = await signInAnonymously(need()); await ensureProfile(r.user); },
    reset: async e => { await sendPasswordResetEmail(need(), e.trim()); },
    logout: async () => { await signOut(need()); },
    setPhoto: async url => { if (!auth?.currentUser) return; await updateProfile(auth.currentUser, { photoURL: url }); setUser(Object.assign(Object.create(Object.getPrototypeOf(auth.currentUser)), auth.currentUser)); if (db) await setDoc(doc(db, 'users', auth.currentUser.uid), { photoURL: url, updatedAt: serverTimestamp() }, { merge: true }); },
    removeAccount: async () => { if (!auth?.currentUser) return; const u = auth.currentUser; if (db) await deleteDoc(doc(db, 'users', u.uid)).catch(() => {}); await deleteUser(u); },
  };
  return <C.Provider value={value}>{children}</C.Provider>;
}
