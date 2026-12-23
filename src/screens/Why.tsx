import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassButton, GlassCard } from '../components/Glass';
import { Orb } from '../components/Orb';
import { fx } from '../feedback';
import { FONT, INK, MUTED } from '../theme';

const WHY = [
  ['Every phone edits colour differently', 'Brightness, warmth and contrast change before you see the photo.'],
  ['Deeper tones lose the most', 'Cameras struggle in shadow, where deeper tones need the most detail.'],
  ['The card travels in your photo', 'It sits beside your skin in the same shot, so we can undo the phone’s edits.'],
];
export function Why({ onStart }: { onStart: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView contentContainerStyle={{ paddingTop: insets.top + 20, paddingHorizontal: 28, paddingBottom: 40 }}>
      <Text style={{ fontFamily: FONT.light, fontSize: 34, lineHeight: 38, letterSpacing: -0.5, color: INK }}>Your phone doesn’t see skin the way you do.</Text>
      <GlassCard radius={30} intensity={50} style={{ marginTop: 20, padding: 20 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center' }}>
          {['#8B5A3A', '#5F4335', '#7E5844'].map((c, i) => <View key={c} style={{ alignItems: 'center', gap: 6 }}><Orb size={54} color={c} live={false} shadow={false} /><Text style={{ fontFamily: FONT.regular, fontSize: 12, color: MUTED }}>Phone {'ABC'[i]}</Text></View>)}
          <Text style={{ fontFamily: FONT.regular, fontSize: 22, color: MUTED }}>→</Text>
          <View style={{ alignItems: 'center', gap: 6 }}><Orb size={64} color="#774B32" live={false} shadow={false} /><Text style={{ fontFamily: FONT.medium, fontSize: 12, color: INK }}>With the card</Text></View>
        </View>
        <Text style={{ fontFamily: FONT.regular, fontSize: 12, color: MUTED, textAlign: 'center', marginTop: 12 }}>Same skin, three phones. Illustration.</Text>
      </GlassCard>
      {WHY.map(([t, d], i) => <View key={t} style={{ paddingVertical: 14, borderTopWidth: i ? 1 : 0, borderColor: 'rgba(0,0,0,0.08)', marginTop: i ? 0 : 12 }}><Text style={{ fontFamily: FONT.medium, fontSize: 17, color: INK }}>{t}</Text><Text style={{ fontFamily: FONT.regular, fontSize: 15, lineHeight: 21, color: MUTED, marginTop: 2 }}>{d}</Text></View>)}
      <View style={{ height: 16 }} /><GlassButton primary label="Start measuring" onPress={() => { fx.confirm(); onStart(); }} />
    </ScrollView>
  );
}
