import React, { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassButton, GlassCard } from '../components/Glass';
import { fx } from '../feedback';
import { validCode } from '../data';
import { FONT, INK, MUTED } from '../theme';

const KEEP = ['Pigmentation and redness values', 'Average card and skin colours', 'Phone model and photo quality'];
const NEVER = ['Your photos', 'Your face shape or landmarks', 'Your name beside your results'];
const List = ({ title, rows, ok }: { title: string; rows: string[]; ok: boolean }) => (
  <View style={{ marginTop: 16 }}>
    <Text style={{ fontFamily: FONT.medium, fontSize: 13, color: MUTED, marginLeft: 4, marginBottom: 8 }}>{title}</Text>
    <GlassCard radius={24} intensity={45} live={false}>
      {rows.map((r, i) => <View key={r} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, height: 44, paddingHorizontal: 16, borderTopWidth: i ? 1 : 0, borderColor: 'rgba(0,0,0,0.08)' }}>
        <Text style={{ fontFamily: FONT.medium, fontSize: 16, color: ok ? '#1B6B4F' : MUTED }}>{ok ? '✓' : '×'}</Text><Text style={{ fontFamily: FONT.regular, fontSize: 15, color: INK }}>{r}</Text></View>)}
    </GlassCard>
  </View>
);
export function Consent({ onAgree, onGuest, onClose }: { onAgree: () => void; onGuest: () => void; onClose: () => void }) {
  const insets = useSafeAreaInsets(); const [code, setCode] = useState(''), [agree, setAgree] = useState(false), [bad, setBad] = useState(false);
  const go = () => { if (!agree) { fx.retry(); return; } if (!validCode(code)) { setBad(true); fx.retry(); return; } fx.confirm(); onAgree(); };
  return (
    <ScrollView contentContainerStyle={{ paddingTop: insets.top + 20, paddingHorizontal: 28, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Text style={{ fontFamily: FONT.light, fontSize: 32, lineHeight: 36, letterSpacing: -0.5, color: INK }}>Your photo stays on your phone.</Text>
      <Text style={{ fontFamily: FONT.regular, fontSize: 15, lineHeight: 21, color: MUTED, marginTop: 8 }}>We process every photo on your phone and delete it straight away. Take part only if you are 18 or over.</Text>
      <List title="What we keep" rows={KEEP} ok /><List title="What we never keep" rows={NEVER} ok={false} />
      <Text style={{ fontFamily: FONT.medium, fontSize: 13, color: MUTED, marginLeft: 4, marginTop: 18 }}>Study code (only if you have one)</Text>
      <TextInput value={code} onChangeText={t => { setCode(t); setBad(false); }} placeholder="NGZ-XXXXXX" autoCapitalize="characters" autoCorrect={false} accessibilityLabel="Study code"
        style={{ height: 50, borderRadius: 16, borderWidth: 1, borderColor: bad ? '#A3260F' : '#D2D2D7', backgroundColor: 'rgba(255,255,255,0.7)', paddingHorizontal: 16, fontFamily: FONT.regular, fontSize: 17, color: INK, marginTop: 6 }} />
      {bad && <Text style={{ fontFamily: FONT.regular, fontSize: 13, color: '#A3260F', marginTop: 6 }}>That code doesn’t look right. Check it with your coordinator.</Text>}
      <Pressable onPress={() => { fx.tick(); setAgree(a => !a); }} accessibilityRole="switch" accessibilityState={{ checked: agree }} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 18 }}>
        <View style={{ width: 52, height: 32, borderRadius: 16, backgroundColor: agree ? INK : '#C9C9CE', padding: 3, alignItems: agree ? 'flex-end' : 'flex-start' }}><View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: '#fff' }} /></View>
        <Text style={{ fontFamily: FONT.regular, fontSize: 15, color: INK, flex: 1 }}>I understand and agree</Text></Pressable>
      <View style={{ height: 22 }} /><GlassButton primary label="Join the study" onPress={go} />
      <View style={{ height: 10 }} /><GlassButton label="Just try it, no code" onPress={() => { if (!agree) { fx.retry(); return; } fx.confirm(); onGuest(); }} />
      <Text style={{ fontFamily: FONT.regular, fontSize: 13, color: MUTED, textAlign: 'center', marginTop: 8 }}>Without a code, nothing ever leaves your phone. Turn on “I understand and agree” first.</Text>
      <Pressable onPress={onClose} style={{ height: 44, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: FONT.regular, fontSize: 15, color: MUTED }}>Not now</Text></Pressable>
    </ScrollView>
  );
}
