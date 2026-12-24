import React, { ReactNode, useEffect } from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { DeviceMotion } from 'expo-sensors';
import { getSettings } from '../store';
import { clamp } from '../theme';

/** Tilts its children in perspective as the phone moves, so panels read as objects with depth. Off when Motion is Calm. */
export function Tilt({ children, style, max = 7 }: { children: ReactNode; style?: StyleProp<ViewStyle>; max?: number }) {
  const x = useSharedValue(0), y = useSharedValue(0);
  useEffect(() => {
    if (getSettings().motion === 0) return;
    try {
      DeviceMotion.setUpdateInterval(33);
      const s = DeviceMotion.addListener(({ rotation }) => {
        if (!rotation) return;
        x.value = withTiming(clamp(rotation.gamma * 1.6, -1, 1), { duration: 120 }); y.value = withTiming(clamp((rotation.beta - 0.9) * 1.6, -1, 1), { duration: 120 });
      });
      return () => s.remove();
    } catch {}
  }, []);
  const st = useAnimatedStyle(() => ({ transform: [{ perspective: 700 }, { rotateY: `${x.value * max}deg` }, { rotateX: `${-y.value * max}deg` }] }));
  return <Animated.View style={[style, st]}>{children}</Animated.View>;
}
