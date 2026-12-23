import React, { ReactNode, useEffect, useState } from 'react';
import { Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withSpring, withTiming } from 'react-native-reanimated';
import { FONT, INK } from '../theme';

type CardProps = { children?: ReactNode; style?: StyleProp<ViewStyle>; radius?: number; intensity?: number; live?: boolean; tint?: string };

export function GlassCard({ children, style, radius = 28, intensity = 45, live = true, tint }: CardProps) {
  const sheen = useSharedValue(0);
  const [w, setW] = useState(0);
  useEffect(() => {
    if (live) sheen.value = withRepeat(withTiming(1, { duration: 7500, easing: Easing.inOut(Easing.quad) }), -1, false);
  }, [live]);
  const band = useAnimatedStyle(() => ({ transform: [{ translateX: -80 + sheen.value * (w + 160) }, { rotate: '18deg' }] }));
  return (
    <View onLayout={e => setW(e.nativeEvent.layout.width)}
      style={[{ borderRadius: radius, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.7)', backgroundColor: tint ?? 'rgba(255,255,255,0.3)' }, style]}>
      <BlurView intensity={intensity} tint="light" experimentalBlurMethod="dimezisBlurView" style={StyleSheet.absoluteFill} />
      <LinearGradient colors={['rgba(255,255,255,0.55)', 'rgba(255,255,255,0.06)', 'rgba(255,255,255,0.28)']} locations={[0, 0.5, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} pointerEvents="none" />
      {live && w > 0 && (
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: -60, bottom: -60, width: 56 }, band]}>
          <LinearGradient colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.38)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} />
        </Animated.View>
      )}
      {children}
    </View>
  );
}

type BtnProps = { label: string; onPress: () => void; onPressIn?: () => void; primary?: boolean };

export function GlassButton({ label, onPress, onPressIn, primary }: BtnProps) {
  const s = useSharedValue(1);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <Pressable accessibilityRole="button" onPressIn={() => { s.value = withSpring(0.96, { damping: 14, stiffness: 300 }); onPressIn?.(); }}
      onPressOut={() => { s.value = withSpring(1, { damping: 9, stiffness: 180 }); }} onPress={onPress}>
      <Animated.View style={st}>
        <GlassCard radius={29} intensity={30} tint={primary ? 'rgba(29,29,31,0.86)' : undefined} style={{ height: 58, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: FONT.medium, fontSize: 18, letterSpacing: 0.2, color: primary ? '#fff' : INK }}>{label}</Text>
        </GlassCard>
      </Animated.View>
    </Pressable>
  );
}
