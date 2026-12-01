import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { collection, getDocs, query, where, onSnapshot, doc, setDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../config/firebase';
import { useAuth } from './AuthContext';
import * as seed from '../data/seed';
import type { Category, Course, Lesson, Project } from '../data/types';

interface Content { categories: Category[]; courses: Course[]; lessons: Lesson[]; projects: Project[] }
interface Ctx extends Content {
  bookmarks: string[]; done: string[]; recent: string[]; source: 'bundled' | 'remote'; refresh: () => Promise<void>;
  toggleBookmark: (id: string) => Promise<void>; setDone: (id: string, v: boolean) => Promise<void>; markViewed: (id: string) => void;
  progressOf: (courseId: string) => number;
}
const C = createContext<Ctx>(null as any);
export const useData = () => useContext(C);
const bundled: Content = { categories: seed.categories, courses: seed.courses, lessons: seed.lessons, projects: seed.projects };
const sortBy = <T extends { order?: number }>(a: T[]) => [...a].sort((x, y) => (x.order ?? 0) - (y.order ?? 0));

export function DataProvider({ children }: { children: React.ReactNode }) {
  const { user, isAdmin } = useAuth();
  const [content, setContent] = useState<Content>(bundled);
  const [source, setSource] = useState<'bundled' | 'remote'>('bundled');
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const [done, setDoneState] = useState<string[]>([]);
  const [recent, setRecent] = useState<string[]>([]);

  const refresh = useCallback(async () => {
    // offline-friendly: show cached/bundled first, then replace with Firestore if it has content
    const cached = await AsyncStorage.getItem('content-cache');
    if (cached) { try { setContent(JSON.parse(cached)); setSource('remote'); } catch {} }
    if (!db || !user) return;
    try {
      const get = async <T,>(name: string) => {
        const col = collection(db!, name);
        const q = isAdmin ? col : query(col, where('published', '==', true));
        return (await getDocs(q)).docs.map(d => ({ id: d.id, ...d.data() }) as unknown as T);
      };
      const [categories, courses, lessons, projects] = await Promise.all([get<Category>('categories'), get<Course>('courses'), get<Lesson>('lessons'), get<Project>('projects')]);
      if (courses.length || lessons.length) {
        const c: Content = { categories: sortBy(categories), courses: sortBy(courses), lessons: sortBy(lessons), projects: sortBy(projects) };
        setContent(c); setSource('remote'); AsyncStorage.setItem('content-cache', JSON.stringify(c));
      }
    } catch {}
  }, [user?.uid, isAdmin]);
  useEffect(() => { refresh(); }, [refresh]);
  useEffect(() => { AsyncStorage.getItem('recent').then(v => v && setRecent(JSON.parse(v))); }, []);

  // bookmarks & progress: Firestore when signed in, device storage otherwise
  useEffect(() => {
    if (!db || !user) {
      AsyncStorage.getItem('local-bm').then(v => setBookmarks(v ? JSON.parse(v) : []));
      AsyncStorage.getItem('local-done').then(v => setDoneState(v ? JSON.parse(v) : []));
      return;
    }
    const u1 = onSnapshot(query(collection(db, 'bookmarks'), where('uid', '==', user.uid)), s => setBookmarks(s.docs.map(d => d.data().lessonId)), () => {});
    const u2 = onSnapshot(query(collection(db, 'user_progress'), where('uid', '==', user.uid)), s => setDoneState(s.docs.filter(d => d.data().completed).map(d => d.data().lessonId)), () => {});
    return () => { u1(); u2(); };
  }, [user?.uid]);

  const toggleBookmark = async (id: string) => {
    const on = bookmarks.includes(id);
    if (!db || !user) { const n = on ? bookmarks.filter(x => x !== id) : [...bookmarks, id]; setBookmarks(n); await AsyncStorage.setItem('local-bm', JSON.stringify(n)); return; }
    const ref = doc(db, 'bookmarks', `${user.uid}_${id}`);
    if (on) await deleteDoc(ref); else await setDoc(ref, { uid: user.uid, lessonId: id, createdAt: serverTimestamp() });
  };
  const setDone = async (id: string, v: boolean) => {
    if (!db || !user) { const n = v ? [...new Set([...done, id])] : done.filter(x => x !== id); setDoneState(n); await AsyncStorage.setItem('local-done', JSON.stringify(n)); return; }
    await setDoc(doc(db, 'user_progress', `${user.uid}_${id}`), { uid: user.uid, lessonId: id, completed: v, updatedAt: serverTimestamp() });
  };
  const markViewed = (id: string) => setRecent(r => { const n = [id, ...r.filter(x => x !== id)].slice(0, 10); AsyncStorage.setItem('recent', JSON.stringify(n)); return n; });
  const progressOf = (courseId: string) => {
    const ls = content.lessons.filter(l => l.courseId === courseId); if (!ls.length) return 0;
    return ls.filter(l => done.includes(l.id)).length / ls.length;
  };
  return <C.Provider value={{ ...content, bookmarks, done, recent, source, refresh, toggleBookmark, setDone, markViewed, progressOf }}>{children}</C.Provider>;
}
