import React, { useEffect } from 'react';
import { Dimensions, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassButton, GlassCard } from '../components/Glass';
import { Orb } from '../components/Orb';
import { Tilt } from '../components/Tilt';
import { fx } from '../feedback';
import { Estimate } from '../vision/nocard';
import { deltaE00, hexToLab, labToHex } from '../vision/color';
import { Mode } from '../data';
import { FONT, INK, MUTED, TONES } from '../theme';

export function EstimateScreen({ mode, est, onSave, onRetake, onCard, onClose }: { mode: Mode; est: Estimate; onSave: () => void; onRetake: () => void; onCard: () => void; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  useEffect(() => { const w = Dimensions.get('window'); fx.reveal({ x: w.width / 2, y: w.height * 0.24 }); }, []);
  const a = est.spots[0], pair = est.spots.length > 1;
  const near = TONES.map((t, i) => ({ i, d: deltaE00(a.lab, hexToLab(t)) })).sort((p, q) => p.d - q.d)[0].i;
  const d = est.dE ?? 0;
  const head = pair ? (d <= 3 ? 'Good match' : d <= 6 ? 'Slightly off' : 'Not a match') : `Around tone ${near + 1}`;
  const rows: [string, string][] = pair
    ? [['Difference between spots', `ΔE ${d.toFixed(1)}`], ['Fairness of comparison', 'Same photo, same light']]
    : [['Likely range', `Tones ${Math.max(1, near)} to ${Math.min(10, near + 2)}`], ['Evenness', a.evenness < 1.5 ? 'Even' : a.evenness < 3 ? 'Slightly uneven' : 'Uneven']];
  return (
    <ScrollView contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 28, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
      <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 22, height: 190 }}>
        {est.spots.map((s, i) => <View key={i} style={{ alignItems: 'center' }}><Orb size={pair ? 108 : 140} color={labToHex(s.lab)} />{pair && <Text style={{ fontFamily: FONT.regular, fontSize: 13, color: MUTED }}>{i ? 'Right spot' : 'Left spot'}</Text>}</View>)}
      </View>
      <Text style={{ fontFamily: FONT.light, fontSize: 42, lineHeight: 46, letterSpacing: -0.8, color: INK, textAlign: 'center' }}>{head}</Text>
      <Text style={{ fontFamily: FONT.medium, fontSize: 14, color: '#8A4B00', textAlign: 'center', marginTop: 6 }}>{mode === 'makeup' ? 'Quick comparison, no card' : 'Estimate only, no card'}</Text>
      <Tilt style={{ marginTop: 20 }}>
        <GlassCard radius={30} intensity={50}>
          {rows.map(([l, v], i) => <View key={l} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', height: 52, paddingHorizontal: 18, borderTopWidth: i ? 1 : 0, borderColor: 'rgba(0,0,0,0.08)' }}><Text style={{ fontFamily: FONT.regular, fontSize: 16, color: INK }}>{l}</Text><Text style={{ fontFamily: FONT.medium, fontSize: 16, color: INK }}>{v}</Text></View>)}
        </GlassCard>
      </Tilt>
      <Text style={{ fontFamily: FONT.regular, fontSize: 14, lineHeight: 20, color: MUTED, marginTop: 14 }}>{pair ? 'Comparing two spots in one photo works well without a card. The colours themselves are still approximate.' : 'Phones and lighting shift colour, so treat this as a guide. A Rangi card gives a calibrated reading.'}</Text>
      {est.issues.includes('SKIN_DARK_RAW') && <Text style={{ fontFamily: FONT.regular, fontSize: 14, color: '#8A4B00', marginTop: 8 }}>The photo was dim. More light will help.</Text>}
      <View style={{ height: 20 }} /><GlassButton primary label="Save" onPress={() => { fx.confirm(); onSave(); }} />
      <View style={{ height: 10 }} /><GlassButton label="Try again" onPress={() => { fx.tap(); onRetake(); }} />
      <View style={{ height: 10 }} /><GlassButton label="Use a card for precision" onPress={() => { fx.tap(); onCard(); }} />
      <Pressable onPress={onClose} style={{ height: 44, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: FONT.regular, fontSize: 15, color: MUTED }}>Discard</Text></Pressable>
    </ScrollView>
  );
}
