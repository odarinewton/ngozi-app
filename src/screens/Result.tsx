import React, { useEffect, useState } from 'react';
import { Dimensions, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassButton, GlassCard } from '../components/Glass';
import { Orb } from '../components/Orb';
import { Tilt } from '../components/Tilt';
import { fx } from '../feedback';
import { Analysis } from '../vision/analyze';
import { Lab, deltaE00, hexToLab, labToHex } from '../vision/color';
import { Measurement, Mode } from '../data';
import { FONT, INK, MUTED, TONES } from '../theme';

// Design thresholds (assumptions to be validated against colorimeter data; see dissertation, section 7.6)
const MATCH = (d: number) => (d <= 1.5 ? ['Very close', '#1B6B4F'] : d <= 3 ? ['Close', '#1B6B4F'] : d <= 5 ? ['Noticeable', '#8A4B00'] : ['Different', '#A3260F']);
const EVEN = (sd: number) => (sd < 1 ? ['Even', '#1B6B4F'] : sd < 2 ? ['Slightly uneven', '#8A4B00'] : ['Uneven', '#A3260F']);
const UNDERTONE = (h: number) => (h >= 58 ? 'Warm-leaning' : h <= 48 ? 'Cool-leaning' : 'Neutral-leaning');
const Row = ({ l, v, c = INK, top = true }: { l: string; v: string; c?: string; top?: boolean }) => (
  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', height: 52, paddingHorizontal: 18, borderTopWidth: top ? 1 : 0, borderColor: 'rgba(0,0,0,0.08)' }}>
    <Text style={{ fontFamily: FONT.regular, fontSize: 16, color: INK }}>{l}</Text><Text style={{ fontFamily: FONT.medium, fontSize: 16, color: c }}>{v}</Text>
  </View>
);

export function Result({ mode, an, baseline, prev, onSave, onRetake, onClose }: { mode: Mode; an: Analysis; baseline?: Lab; prev?: Measurement; onSave: (asBaseline: boolean, dE?: number) => void; onRetake: () => void; onClose: () => void }) {
  const insets = useSafeAreaInsets(); const lab = an.lab!, hex = labToHex(lab);
  const [asBase, setAsBase] = useState(true);
  useEffect(() => { const w = Dimensions.get('window'); fx.reveal({ x: w.width / 2, y: w.height * 0.24 }); }, []);
  const near = TONES.map((t, i) => ({ i, d: deltaE00(lab, hexToLab(t)) })).sort((a, b) => a.d - b.d)[0];
  const dE = baseline ? deltaE00(lab, baseline) : undefined;
  const [mv, mc] = dE !== undefined ? MATCH(dE) : ['', INK], [ev, ec] = an.evenness !== undefined ? EVEN(an.evenness) : ['', INK];
  const conf = an.conf === 'high' ? 'High' : an.conf === 'moderate' ? 'Moderate' : 'Low';
  const da = prev ? lab[1] - prev.lab[1] : undefined, dL = prev ? lab[0] - prev.lab[0] : undefined;
  const headline = mode === 'makeup' ? (dE !== undefined ? mv : 'Need a baseline') : mode === 'match' ? `Tone ${near.i + 1} of 10` : `L* ${lab[0].toFixed(1)}`;
  const sub = mode === 'makeup' ? `Foundation versus your bare skin` : mode === 'match' ? UNDERTONE(an.hue ?? 55) + ' (indicative)' : 'Lightness (L*)';
  return (
    <ScrollView contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 28, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
      <View style={{ alignItems: 'center', height: 190, justifyContent: 'center' }}><Orb size={140} color={hex} /></View>
      <Text style={{ fontFamily: FONT.light, fontSize: 52, lineHeight: 56, letterSpacing: -1, color: INK, textAlign: 'center' }}>{headline}</Text>
      <Text style={{ fontFamily: FONT.regular, fontSize: 15, color: MUTED, textAlign: 'center', marginTop: 4 }}>{sub}</Text>
      <Tilt style={{ marginTop: 22 }}><GlassCard radius={30} intensity={50}>
        {mode === 'skin' && <>
          <Row top={false} l="Pigmentation (melanin index)" v={an.mi!.toFixed(1)} />
          <Row l="Redness (a*)" v={lab[1].toFixed(1) + (da !== undefined ? (Math.abs(da) < 1.5 ? ', steady' : da > 0 ? ', higher' : ', lower') : '')} />
          <Row l="Lightness change" v={dL !== undefined ? (Math.abs(dL) < 1.5 ? 'Steady' : dL > 0 ? 'Lighter' : 'Deeper') : 'First reading'} />
        </>}
        {mode === 'match' && <>
          <Row top={false} l="L*  a*  b*" v={`${lab[0].toFixed(1)}  ${lab[1].toFixed(1)}  ${lab[2].toFixed(1)}`} />
          <Row l="Closest ramp tone" v={`${near.i + 1} of 10`} />
          <Row l="Hue angle" v={`${(an.hue ?? 0).toFixed(0)}°`} />
        </>}
        {mode === 'makeup' && (dE !== undefined ? <>
          <Row top={false} l="Shade match" v={`${mv} (ΔE ${dE.toFixed(1)})`} c={mc} />
          <Row l="Coverage" v={ev || 'n/a'} c={ec} />
          <Row l="Blend at edges" v="Not measured yet" c={MUTED} />
        </> : <Row top={false} l="Baseline" v="Measure bare skin first" c="#8A4B00" />)}
        <Row l="Confidence" v={`${conf}, ±${an.sdL!.toFixed(1)} L*`} c={an.conf === 'high' ? '#1B6B4F' : '#8A4B00'} />
      </GlassCard></Tilt>
      {an.issues.length > 0 && <Text style={{ fontFamily: FONT.regular, fontSize: 14, lineHeight: 20, color: '#8A4B00', marginTop: 12 }}>Lighting or angle was not ideal, so treat this as approximate.</Text>}
      {mode === 'skin' && <Pressable onPress={() => { fx.tick(); setAsBase(v => !v); }} accessibilityRole="switch" accessibilityState={{ checked: asBase }} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 16 }}>
        <View style={{ width: 52, height: 32, borderRadius: 16, backgroundColor: asBase ? INK : '#C9C9CE', padding: 3, alignItems: asBase ? 'flex-end' : 'flex-start' }}><View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: '#fff' }} /></View>
        <Text style={{ fontFamily: FONT.regular, fontSize: 15, color: INK, flex: 1 }}>Use as my bare-skin baseline for {''}this site</Text></Pressable>}
      <View style={{ height: 22 }} />
      <GlassButton primary label="Save result" onPress={() => { fx.confirm(); onSave(mode === 'skin' && asBase, dE); }} />
      <View style={{ height: 10 }} />
      <GlassButton label="Retake" onPress={() => { fx.tap(); onRetake(); }} />
      <Pressable onPress={onClose} style={{ height: 44, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: FONT.regular, fontSize: 15, color: MUTED }}>Discard</Text></Pressable>
    </ScrollView>
  );
}
