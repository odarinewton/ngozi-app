import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { BlurView } from 'expo-blur';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { TONES, mix } from '../theme';

function Blob({ color, size, x, y, dur, dx, dy }: { color: string; size: number; x: number; y: number; dur: number; dx: number; dy: number }) {
  const p = useSharedValue(0);
  useEffect(() => { p.value = withRepeat(withTiming(1, { duration: dur, easing: Easing.inOut(Easing.sin) }), -1, true); }, []);
  const st = useAnimatedStyle(() => ({ backgroundColor: withTiming(color, { duration: 700 }), transform: [{ translateX: (p.value - 0.5) * dx }, { translateY: (p.value - 0.5) * dy }] }));
  return <Animated.View style={[{ position: 'absolute', left: x, top: y, width: size, height: size, borderRadius: size / 2, opacity: 0.8 }, st]} />;
}

export function Backdrop({ tone }: { tone: string }) {
  return (
    <View style={StyleSheet.absoluteFill}>
      <Blob color={tone} size={330} x={-90} y={40} dur={9000} dx={90} dy={60} />
      <Blob color={mix(tone, '#ffffff', 0.55)} size={300} x={140} y={300} dur={11000} dx={-80} dy={90} />
      <Blob color={TONES[2]} size={280} x={-40} y={560} dur={13000} dx={70} dy={-70} />
      <BlurView intensity={90} tint="light" experimentalBlurMethod="dimezisBlurView" style={StyleSheet.absoluteFill} />
    </View>
  );
}
