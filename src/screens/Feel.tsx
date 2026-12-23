import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassCard } from '../components/Glass';
import { fx } from '../feedback';
import { Level, setSettings, useSettings } from '../store';
import { FONT, INK, MUTED } from '../theme';

function Seg({ label, opts, value, onChange }: { label: string; opts: [Level, string][]; value: Level; onChange: (v: Level) => void }) {
  return (
    <View style={{ marginTop: 18 }}>
      <Text style={{ fontFamily: FONT.medium, fontSize: 13, color: MUTED, marginLeft: 4 }}>{label}</Text>
      <GlassCard radius={22} intensity={35} live={false} style={{ flexDirection: 'row', padding: 4, marginTop: 8 }}>
        {opts.map(([v, t]) => (
          <Pressable key={t} accessibilityRole="button" accessibilityState={{ selected: v === value }} onPress={() => onChange(v)}
            style={{ flex: 1, height: 40, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: v === value ? INK : 'transparent' }}>
            <Text style={{ fontFamily: FONT.medium, fontSize: 15, color: v === value ? '#fff' : INK }}>{t}</Text>
          </Pressable>
        ))}
      </GlassCard>
    </View>
  );
}

const PADS: { t: string; d: string; run: (p: { x: number; y: number }) => void }[] = [
  { t: 'Touch', d: 'A felt tap', run: p => fx.press(p) },
  { t: 'Select', d: 'A single harp note', run: () => fx.tone(4) },
  { t: 'Commit', d: 'A low string and bell', run: p => fx.commit(p) },
  { t: 'Reveal', d: 'Swell and sparkle', run: p => fx.reveal(p) },
  { t: 'Gentle retry', d: 'Two soft bells', run: () => fx.retry() },
  { t: 'Countdown', d: 'Three rising notes', run: p => { fx.count(3); setTimeout(() => fx.count(2), 700); setTimeout(() => fx.count(1), 1400); setTimeout(() => fx.confirm(p), 2100); } },
];

export function Feel() {
  const insets = useSafeAreaInsets();
  const s = useSettings();
  const lv: [Level, string][] = [[0, 'Off'], [1, 'Soft'], [2, 'Full']];
  return (
    <ScrollView contentContainerStyle={{ paddingTop: insets.top + 16, paddingHorizontal: 28, paddingBottom: 220 }} showsVerticalScrollIndicator={false}>
      <Text style={{ fontFamily: FONT.light, fontSize: 34, lineHeight: 38, letterSpacing: -0.5, color: INK }}>Feel</Text>
      <Text style={{ fontFamily: FONT.regular, fontSize: 16, color: MUTED, marginTop: 4 }}>Tune how Ngozi responds to you.</Text>
      <Seg label="Sound" opts={lv} value={s.sound} onChange={v => { setSettings({ sound: v }); fx.tone(4); }} />
      <Seg label="Haptics" opts={lv} value={s.haptics} onChange={v => { setSettings({ haptics: v }); fx.press(); }} />
      <Seg label="Motion" opts={[[0, 'Calm'], [2, 'Full']]} value={s.motion} onChange={v => setSettings({ motion: v })} />
      <Text style={{ fontFamily: FONT.medium, fontSize: 13, color: MUTED, marginLeft: 4, marginTop: 26 }}>Try them</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 8 }}>
        {PADS.map(p => (
          <Pressable key={p.t} accessibilityRole="button" style={{ width: '47.8%' }}
            onPress={e => p.run({ x: e.nativeEvent.pageX, y: e.nativeEvent.pageY })}>
            <GlassCard radius={24} intensity={40} live={false} style={{ height: 88, padding: 14, justifyContent: 'center' }}>
              <Text style={{ fontFamily: FONT.medium, fontSize: 17, color: INK }}>{p.t}</Text>
              <Text style={{ fontFamily: FONT.regular, fontSize: 13, color: MUTED, marginTop: 2 }}>{p.d}</Text>
            </GlassCard>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}
