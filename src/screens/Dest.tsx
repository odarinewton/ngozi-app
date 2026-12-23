import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassButton, GlassCard } from '../components/Glass';
import { Dest } from '../components/Compass';
import { fx } from '../feedback';
import { Data, Mode } from '../data';
import { FONT, INK, MUTED } from '../theme';

const T: Record<Dest, { title: string; sub: string; cta: string; mode?: Mode }> = {
  makeup: { title: 'Makeup check', sub: 'Does your foundation match your skin?', cta: 'Check my makeup', mode: 'makeup' },
  match: { title: 'Shade match', sub: 'Find your true colour', cta: 'Measure my skin', mode: 'match' },
  skin: { title: 'Skin today', sub: 'Pigmentation and redness over time', cta: 'Measure now', mode: 'skin' },
  log: { title: 'Log', sub: 'Your measurements, kept on this phone', cta: '' },
};
export function DestScreen({ id, data, onStart }: { id: Dest; data: Data; onStart: (m: Mode) => void }) {
  const insets = useSafeAreaInsets(); const t = T[id], last = data.records[0], hasBase = Object.keys(data.baselines).length > 0;
  return (
    <ScrollView contentContainerStyle={{ paddingTop: insets.top + 16, paddingHorizontal: 28, paddingBottom: 220 }} showsVerticalScrollIndicator={false}>
      <Text style={{ fontFamily: FONT.light, fontSize: 34, lineHeight: 38, letterSpacing: -0.5, color: INK }}>{t.title}</Text>
      <Text style={{ fontFamily: FONT.regular, fontSize: 16, color: MUTED, marginTop: 4 }}>{t.sub}</Text>
      <GlassCard radius={30} intensity={50} style={{ marginTop: 20, padding: 22 }}>
        {id === 'log' ? (data.records.length === 0 ? <Text style={{ fontFamily: FONT.regular, fontSize: 16, color: MUTED }}>Nothing yet. Your first measurement will appear here.</Text> :
          data.records.slice(0, 12).map((r, i) => <View key={r.date + i} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderColor: 'rgba(0,0,0,0.08)' }}>
            <Text style={{ fontFamily: FONT.regular, fontSize: 15, color: INK }}>{r.date}  {r.site}</Text><Text style={{ fontFamily: FONT.medium, fontSize: 15, color: INK }}>L* {r.lab[0].toFixed(1)}  MI {r.mi.toFixed(1)}</Text></View>)) :
          id === 'makeup' && !hasBase ? <Text style={{ fontFamily: FONT.regular, fontSize: 16, lineHeight: 23, color: MUTED }}>First measure your bare skin in Skin today, and save it as your baseline. Then we can compare your foundation to it.</Text> :
          last ? <><Text style={{ fontFamily: FONT.light, fontSize: 44, color: INK }}>L* {last.lab[0].toFixed(1)}</Text><Text style={{ fontFamily: FONT.regular, fontSize: 15, color: MUTED, marginTop: 4 }}>Last reading, {last.date}, {last.site}. Confidence {last.conf}.</Text></> :
          <Text style={{ fontFamily: FONT.regular, fontSize: 16, color: MUTED }}>No readings yet.</Text>}
      </GlassCard>
      {t.mode && <View style={{ marginTop: 18 }}><GlassButton primary label={t.cta} onPress={() => { fx.press(); onStart(t.mode!); }} /></View>}
      {id === 'makeup' && !hasBase && <View style={{ marginTop: 10 }}><GlassButton label="Measure bare skin" onPress={() => { fx.tap(); onStart('skin'); }} /></View>}
      <Text style={{ fontFamily: FONT.regular, fontSize: 12, color: MUTED, marginTop: 16 }}>For skin care and beauty. Not a medical diagnosis.</Text>
    </ScrollView>
  );
}
