import React, { useEffect } from 'react';
import { View } from 'react-native';
import Svg, { Defs, RadialGradient, Stop, Circle, Ellipse } from 'react-native-svg';
import Animated, { Easing, SharedValue, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

type Props = { size: number; color: string; tx?: SharedValue<number>; ty?: SharedValue<number>; press?: SharedValue<number>; live?: boolean; shadow?: boolean };

export function Orb({ size, color, tx, ty, press, live = true, shadow = true }: Props) {
  const breathe = useSharedValue(0.5);
  useEffect(() => {
    if (!live) return;
    breathe.value = 0;
    breathe.value = withRepeat(withTiming(1, { duration: 3400, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [live]);

  const body = useAnimatedStyle(() => {
    const b = breathe.value - 0.5, px = tx ? tx.value : 0, py = ty ? ty.value : 0, pr = press ? press.value : 0;
    return {
      backgroundColor: withTiming(color, { duration: 520 }),
      transform: [{ translateX: -px * size * 0.03 }, { translateY: b * size * 0.06 - py * size * 0.03 }, { scale: (1 + b * 0.03) * (1 - pr * 0.07) }],
    };
  });
  const light = useAnimatedStyle(() => {
    const w = live ? (breathe.value - 0.5) : 0; // the light wanders even when the phone is still
    return { transform: [{ translateX: ((tx ? tx.value : 0) * 0.22 + w * 0.08) * size }, { translateY: ((ty ? ty.value : 0) * 0.22 - w * 0.05) * size }] };
  });
  const glow = useAnimatedStyle(() => ({ transform: [{ translateX: -(tx ? tx.value : 0) * size * 0.16 }, { translateY: -(ty ? ty.value : 0) * size * 0.16 }] }));
  const floor = useAnimatedStyle(() => {
    const b = breathe.value - 0.5, px = tx ? tx.value : 0;
    return { opacity: 0.7 + b * 0.3, transform: [{ translateX: px * size * 0.08 }, { scaleX: 1 - b * 0.12 }] };
  });

  return (
    <View style={{ width: size, height: shadow ? size * 1.12 : size }}>
      {shadow && (
        <Animated.View style={[{ position: 'absolute', bottom: 0, left: size * 0.1, width: size * 0.8, height: size * 0.14 }, floor]}>
          <Svg width="100%" height="100%"><Defs><RadialGradient id="fl" cx="0.5" cy="0.5" r="0.5"><Stop offset="0" stopColor="#3a2216" stopOpacity="0.38" /><Stop offset="1" stopColor="#3a2216" stopOpacity="0" /></RadialGradient></Defs><Ellipse cx="50%" cy="50%" rx="50%" ry="50%" fill="url(#fl)" /></Svg>
        </Animated.View>
      )}
      <Animated.View style={[{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden' }, body]}>
        <Svg width={size} height={size}>
          <Defs>
            <RadialGradient id="sh" cx="0.38" cy="0.3" r="0.8"><Stop offset="0" stopColor="#000" stopOpacity="0" /><Stop offset="0.42" stopColor="#000" stopOpacity="0" /><Stop offset="1" stopColor="#000" stopOpacity="0.5" /></RadialGradient>
            <RadialGradient id="rim" cx="0.5" cy="0.5" r="0.5"><Stop offset="0.82" stopColor="#fff" stopOpacity="0" /><Stop offset="1" stopColor="#fff" stopOpacity="0.2" /></RadialGradient>
          </Defs>
          <Circle cx={size / 2} cy={size / 2} r={size / 2} fill="url(#sh)" />
          <Circle cx={size / 2} cy={size / 2} r={size / 2} fill="url(#rim)" />
        </Svg>
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: size * 0.34, top: size * 0.5, width: size * 0.56, height: size * 0.42 }, glow]}>
          <Svg width="100%" height="100%"><Defs><RadialGradient id="gl" cx="0.5" cy="0.5" r="0.5"><Stop offset="0" stopColor="#ffd9b8" stopOpacity="0.45" /><Stop offset="1" stopColor="#ffd9b8" stopOpacity="0" /></RadialGradient></Defs><Ellipse cx="50%" cy="50%" rx="50%" ry="50%" fill="url(#gl)" /></Svg>
        </Animated.View>
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: size * 0.16, top: size * 0.1, width: size * 0.42, height: size * 0.34 }, light]}>
          <Svg width="100%" height="100%"><Defs><RadialGradient id="hl" cx="0.5" cy="0.5" r="0.5"><Stop offset="0" stopColor="#fff" stopOpacity="0.85" /><Stop offset="1" stopColor="#fff" stopOpacity="0" /></RadialGradient></Defs><Ellipse cx="50%" cy="50%" rx="50%" ry="50%" fill="url(#hl)" /></Svg>
        </Animated.View>
      </Animated.View>
    </View>
  );
}
