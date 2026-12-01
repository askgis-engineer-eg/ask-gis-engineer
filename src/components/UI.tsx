import React from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, ActivityIndicator, StyleSheet, TextInputProps, ViewStyle, StyleProp } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, shadow } from '../theme';
import { useI18n } from '../i18n';

export const font = (bold = false) => ({ fontFamily: bold ? 'Cairo_700Bold' : 'Cairo_400Regular' });
export function T({ children, style, bold, size = 15, color, sub, ...rest }: any) {
  const { c } = useTheme();
  return <Text {...rest} style={[font(bold), { fontSize: size, color: color ?? (sub ? c.sub : c.text) }, style]}>{children}</Text>;
}
export function Screen({ children, scroll = true, pad = true, bottomPad = 24 }: { children: React.ReactNode; scroll?: boolean; pad?: boolean; bottomPad?: number }) {
  const { c } = useTheme(); const ins = useSafeAreaInsets();
  const style = { flex: 1, backgroundColor: c.bg, paddingTop: ins.top };
  if (!scroll) return <View style={style}>{children}</View>;
  return <View style={style}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: pad ? 16 : 0, paddingBottom: bottomPad }}>{children}</ScrollView></View>;
}
export function Card({ children, style, onPress }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  const { c } = useTheme();
  const s = [{ backgroundColor: c.card, borderRadius: 18, padding: 14, borderWidth: 1, borderColor: c.border, marginBottom: 12 }, shadow, style];
  return onPress ? <TouchableOpacity activeOpacity={0.85} onPress={onPress} style={s}>{children}</TouchableOpacity> : <View style={s}>{children}</View>;
}
export function Btn({ label, onPress, icon, kind = 'primary', loading, disabled, style }: { label: string; onPress: () => void; icon?: any; kind?: 'primary' | 'ghost' | 'danger'; loading?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  const bg = kind === 'primary' ? c.accent : kind === 'danger' ? c.danger : 'transparent';
  const fg = kind === 'ghost' ? c.accent : '#fff';
  return (
    <TouchableOpacity disabled={disabled || loading} onPress={onPress} activeOpacity={0.85}
      style={[{ backgroundColor: bg, borderRadius: 14, paddingVertical: 12, paddingHorizontal: 16, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, opacity: disabled ? 0.5 : 1, borderWidth: kind === 'ghost' ? 1 : 0, borderColor: c.accent }, style]}>
      {loading ? <ActivityIndicator color={fg} /> : <>{icon && <Ionicons name={icon} size={18} color={fg} />}<Text style={[font(true), { color: fg, fontSize: 15 }]}>{label}</Text></>}
    </TouchableOpacity>
  );
}
export function Field({ label, ...p }: TextInputProps & { label?: string }) {
  const { c } = useTheme();
  return (
    <View style={{ marginBottom: 12 }}>
      {label ? <T size={13} sub style={{ marginBottom: 4 }}>{label}</T> : null}
      <TextInput placeholderTextColor={c.sub} {...p} style={[font(), { backgroundColor: c.card, color: c.text, borderColor: c.border, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, textAlign: 'auto' }, p.style]} />
    </View>
  );
}
export function Chip({ label, active, onPress, icon }: { label: string; active?: boolean; onPress?: () => void; icon?: any }) {
  const { c } = useTheme();
  return (
    <TouchableOpacity onPress={onPress} disabled={!onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: active ? c.accent : c.chip, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, marginEnd: 8, marginBottom: 8 }}>
      {icon && <Ionicons name={icon} size={14} color={active ? '#fff' : c.accent} />}
      <T size={13} bold color={active ? '#fff' : c.accent}>{label}</T>
    </TouchableOpacity>
  );
}
export function SectionTitle({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, marginBottom: 8 }}>
      <T bold size={18}>{title}</T>{action ? <TouchableOpacity onPress={onAction}><T size={13} color="#1FA35B" bold>{action}</T></TouchableOpacity> : null}
    </View>
  );
}
export function Header({ title, onBack, right }: { title: string; onBack?: () => void; right?: React.ReactNode }) {
  const { c } = useTheme(); const { rtl } = useI18n();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10, gap: 8 }}>
      {onBack && <TouchableOpacity onPress={onBack} hitSlop={10}><Ionicons name={rtl ? 'arrow-forward' : 'arrow-back'} size={24} color={c.text} /></TouchableOpacity>}
      <T bold size={19} style={{ flex: 1 }} numberOfLines={1}>{title}</T>{right}
    </View>
  );
}
export function Banner({ text, kind = 'info' }: { text: string; kind?: 'info' | 'warn' | 'error' }) {
  const { c } = useTheme();
  const bg = kind === 'error' ? c.danger : kind === 'warn' ? '#E0A800' : c.accent;
  return <View style={{ borderLeftWidth: 4, borderLeftColor: bg, backgroundColor: c.card, borderRadius: 10, padding: 10, marginBottom: 12, borderWidth: 1, borderColor: c.border }}><T size={13}>{text}</T></View>;
}
export function Empty({ text, icon = 'search' }: { text: string; icon?: any }) {
  const { c } = useTheme();
  return <View style={{ alignItems: 'center', padding: 30, gap: 8 }}><Ionicons name={icon} size={36} color={c.sub} /><T sub>{text}</T></View>;
}
export const LevelBadge = ({ level }: { level: string }) => { const { t } = useI18n(); return <Chip label={t(level as any)} icon="speedometer" />; };
export const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center' } });
