import React from 'react';
import { View } from 'react-native';
import { Chip } from './UI';
export function ChoiceRow<T extends string>({ value, options, onChange }: { value: T; options: { v: T; label: string }[]; onChange: (v: T) => void }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{options.map(o => <Chip key={o.v} label={o.label} active={o.v === value} onPress={() => onChange(o.v)} />)}</View>;
}
