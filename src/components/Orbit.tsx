import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, SharedValue, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { Orb } from './Orb';
import { TONES } from '../theme';
import { LOGO_ORDER } from './Logo';

export function useOrbit() {
  const a = useSharedValue(0);
  useEffect(() => { a.value = withRepeat(withTiming(Math.PI * 2, { duration: 16000, easing: Easing.linear }), -1, false); }, []);
  return a;
}
function Bead({ i, a, size, front, tx, ty }: { i: number; a: SharedValue<number>; size: number; front: boolean; tx: SharedValue<number>; ty: SharedValue<number> }) {
  const d = size * 0.11;
  const st = useAnimatedStyle(() => {
    const t = a.value + (i / LOGO_ORDER.length) * Math.PI * 2, z = Math.sin(t); // z > 0 is nearer the viewer
    return {
      opacity: (z >= 0) === front ? 0.75 + 0.25 * z : 0,
      transform: [{ translateX: Math.cos(t) * size * 0.66 + tx.value * z * 14 }, { translateY: z * size * 0.2 - Math.cos(t) * size * 0.08 + ty.value * z * 14 }, { scale: 1 + z * 0.45 }],
    };
  });
  return <Animated.View style={[{ position: 'absolute', left: size / 2 - d / 2, top: size / 2 - d / 2 }, st]}><Orb size={d} color={TONES[LOGO_ORDER[i]]} live={false} shadow={false} /></Animated.View>;
}
/** Ten tone spheres circling the orb in 3D. Render once behind (front=false) and once in front of it. */
export function OrbitRing(p: { a: SharedValue<number>; size: number; front: boolean; tx: SharedValue<number>; ty: SharedValue<number> }) {
  return <View pointerEvents="none" style={StyleSheet.absoluteFill}>{LOGO_ORDER.map((_, i) => <Bead key={i} i={i} {...p} />)}</View>;
}
