import React, { useEffect } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassButton, GlassCard } from '../components/Glass';
import { fx } from '../feedback';
import { Issue } from '../vision/analyze';
import { FONT, INK, MUTED } from '../theme';

const MSG: Record<Issue, [string, string]> = {
  CARD_NOT_FOUND: ['We couldn’t find the card', 'Fit the card in the frame so its four black squares sit on the small boxes.'],
  GLARE: ['Shine on the skin window', 'Turn away from the lamp or window glare. Don’t use flash.'],
  CLIP_LIGHT: ['Part of the picture is too bright', 'Move out of direct light, or lower the brightness.'],
  CLIP_DARK: ['The darkest patches are too dim', 'Face a window so the light is bright and even.'],
  FIT_POOR: ['The colours didn’t line up', 'Use daylight, and keep the card clean and flat.'],
  SKEW: ['The card isn’t parallel to the phone', 'Hold the phone flat above the card.'],
  ILLUM_UNEVEN: ['The light is uneven across the card', 'Face the window so light falls evenly on the card.'],
  SKIN_DARK_RAW: ['Skin looks very dark in the photo', 'More light makes this reading more reliable.'],
};
export function Retake({ issues, onRetake, onClose }: { issues: Issue[]; onRetake: () => void; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  useEffect(() => { fx.retry(); }, []);
  const list = issues.length ? issues : (['FIT_POOR'] as Issue[]);
  return (
    <ScrollView contentContainerStyle={{ paddingTop: insets.top + 24, paddingHorizontal: 28, paddingBottom: 40 }}>
      <Text style={{ fontFamily: FONT.light, fontSize: 36, lineHeight: 40, letterSpacing: -0.5, color: INK }}>Let’s retake that one</Text>
      <Text style={{ fontFamily: FONT.regular, fontSize: 16, color: MUTED, marginTop: 6 }}>Cameras lose detail in shadow, and deeper tones lose the most. A better photo means a more trustworthy reading.</Text>
      <GlassCard radius={30} intensity={50} style={{ marginTop: 22 }}>
        {list.map((i, k) => (
          <View key={i} style={{ padding: 18, borderTopWidth: k ? 1 : 0, borderColor: 'rgba(0,0,0,0.08)' }}>
            <Text style={{ fontFamily: FONT.medium, fontSize: 17, color: INK }}>{MSG[i][0]}</Text>
            <Text style={{ fontFamily: FONT.regular, fontSize: 15, lineHeight: 21, color: MUTED, marginTop: 2 }}>{MSG[i][1]}</Text>
          </View>
        ))}
      </GlassCard>
      <View style={{ height: 24 }} />
      <GlassButton primary label="Retake photo" onPress={() => { fx.confirm(); onRetake(); }} />
      <View style={{ height: 8 }} />
      <GlassButton label="Not now" onPress={() => { fx.tap(); onClose(); }} />
    </ScrollView>
  );
}
