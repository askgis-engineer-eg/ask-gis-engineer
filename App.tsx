import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { View, ActivityIndicator } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts, Cairo_400Regular, Cairo_700Bold } from '@expo-google-fonts/cairo';
import { ThemeProvider, useTheme } from './src/theme';
import { I18nProvider } from './src/i18n';
import { AuthProvider } from './src/context/AuthContext';
import { DataProvider } from './src/context/DataContext';
import Nav from './src/navigation';

function Inner() {
  const { isDark } = useTheme();
  return <><StatusBar style={isDark ? 'light' : 'dark'} /><Nav /></>;
}
export default function App() {
  const [ok] = useFonts({ Cairo_400Regular, Cairo_700Bold });
  if (!ok) return <View style={{ flex: 1, justifyContent: 'center' }}><ActivityIndicator /></View>;
  return (
    <SafeAreaProvider><ThemeProvider><I18nProvider><AuthProvider><DataProvider><Inner /></DataProvider></AuthProvider></I18nProvider></ThemeProvider></SafeAreaProvider>
  );
}
