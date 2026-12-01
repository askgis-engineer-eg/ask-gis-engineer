import React, { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { View, ActivityIndicator, Text, ScrollView } from 'react-native';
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
class Boundary extends React.Component<{ children: React.ReactNode }, { err: any }> {
  state = { err: null as any };
  static getDerivedStateFromError(err: any) { return { err }; }
  render() {
    if (!this.state.err) return this.props.children;
    return (
      <ScrollView style={{ flex: 1, backgroundColor: '#fff' }} contentContainerStyle={{ padding: 24, paddingTop: 64 }}>
        <Text style={{ fontSize: 18, fontWeight: 'bold', marginBottom: 12 }}>حصل خطأ في التطبيق / App error</Text>
        <Text selectable style={{ fontSize: 13 }}>{String(this.state.err?.stack || this.state.err?.message || this.state.err)}</Text>
      </ScrollView>
    );
  }
}

export default function App() {
  const [loaded, fontError] = useFonts({ Cairo_400Regular, Cairo_700Bold });
  const [waited, setWaited] = useState(false);
  // never block first render on fonts: fall back to the system font after an error or 2.5 s
  useEffect(() => { const t = setTimeout(() => setWaited(true), 2500); return () => clearTimeout(t); }, []);
  if (!loaded && !fontError && !waited) return <View style={{ flex: 1, justifyContent: 'center', backgroundColor: '#fff' }}><ActivityIndicator /></View>;
  return (
    <Boundary><SafeAreaProvider><ThemeProvider><I18nProvider><AuthProvider><DataProvider><Inner /></DataProvider></AuthProvider></I18nProvider></ThemeProvider></SafeAreaProvider></Boundary>
  );
}
