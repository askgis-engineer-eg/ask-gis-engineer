import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type ThemeMode = 'system' | 'light' | 'dark';
const light = { bg: '#F2F5F8', card: '#FFFFFF', text: '#0B1F3A', sub: '#5B6B80', primary: '#0B1F3A', accent: '#1FA35B', border: '#E1E7EE', danger: '#D64545', userBubble: '#0B1F3A', userText: '#FFFFFF', botBubble: '#FFFFFF', chip: '#E6F5EC', onPrimary: '#FFFFFF' };
const dark: typeof light = { bg: '#071427', card: '#0F2440', text: '#EAF1F8', sub: '#95A7BC', primary: '#1FA35B', accent: '#35C57A', border: '#1B3555', danger: '#F26D6D', userBubble: '#1FA35B', userText: '#FFFFFF', botBubble: '#0F2440', chip: '#133A33', onPrimary: '#FFFFFF' };
export type Colors = typeof light;
const Ctx = createContext<{ c: Colors; isDark: boolean; mode: ThemeMode; setMode: (m: ThemeMode) => void }>({ c: light, isDark: false, mode: 'system', setMode: () => {} });
export const useTheme = () => useContext(Ctx);
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const sys = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>('system');
  useEffect(() => { AsyncStorage.getItem('theme').then(v => v && setModeState(v as ThemeMode)); }, []);
  const setMode = (m: ThemeMode) => { setModeState(m); AsyncStorage.setItem('theme', m); };
  const isDark = mode === 'system' ? sys === 'dark' : mode === 'dark';
  const value = useMemo(() => ({ c: isDark ? dark : light, isDark, mode, setMode }), [isDark, mode]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export const shadow = { shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 3 } as const;
