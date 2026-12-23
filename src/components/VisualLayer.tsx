import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { fx } from '../feedback';
import { getSettings } from '../store';

type Ev = { id: number; kind: 'ripple' | 'sparkle'; x: number; y: number };
let n = 0;

function Ring({ x, y, delay }: { x: number; y: number; delay: number }) {
  const p = useSharedValue(0);
  useEffect(() => { p.value = withDelay(delay, withTiming(1, { duration: 950, easing: Easing.out(Easing.cubic) })); }, []);
  const st = useAnimatedStyle(() => ({ opacity: (1 - p.value) * 0.55 * (p.value > 0 ? 1 : 0), transform: [{ scale: 0.25 + p.value * 1.35 }] }));
  return <Animated.View style={[{ position: 'absolute', left: x - 70, top: y - 70, width: 140, height: 140, borderRadius: 70, borderWidth: 2, borderColor: '#fff', backgroundColor: 'rgba(255,255,255,0.08)' }, st]} />;
}

function Star({ x, y, i }: { x: number; y: number; i: number }) {
  const p = useSharedValue(0);
  const g = useMemo(() => ({ a: (i / 8) * Math.PI * 2 + i * 0.7, d: 60 + ((i * 37) % 50), s: 0.7 + ((i * 13) % 6) / 10, w: i * 70 }), []);
  useEffect(() => { p.value = withDelay(g.w, withTiming(1, { duration: 1500, easing: Easing.out(Easing.quad) })); }, []);
  const st = useAnimatedStyle(() => ({
    opacity: Math.sin(Math.PI * p.value) * (p.value > 0 ? 1 : 0),
    transform: [{ translateX: Math.cos(g.a) * g.d * p.value }, { translateY: Math.sin(g.a) * g.d * p.value - 26 * p.value }, { scale: g.s * (0.4 + 0.6 * Math.sin(Math.PI * p.value)) }, { rotate: `${p.value * 40}deg` }],
  }));
  return (
    <Animated.View style={[{ position: 'absolute', left: x - 9, top: y - 9 }, st]}>
      <Svg width={18} height={18} viewBox="0 0 100 100"><Path d="M50 4 Q53 47 96 50 Q53 53 50 96 Q47 53 4 50 Q47 47 50 4Z" fill="#E4A93A" /></Svg>
    </Animated.View>
  );
}

/** Feedback you can see: soft glass ripples and a few gold sparkles. */
export function VisualLayer() {
  const [evs, setEvs] = useState<Ev[]>([]);
  useEffect(() => fx.onVisual(e => {
    if (getSettings().motion === 0 && e.kind === 'sparkle') return;
    const id = ++n; setEvs(v => [...v, { ...e, id }]);
    setTimeout(() => setEvs(v => v.filter(q => q.id !== id)), 2300);
  }), []);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {evs.map(e => e.kind === 'ripple'
        ? <React.Fragment key={e.id}><Ring x={e.x} y={e.y} delay={0} /><Ring x={e.x} y={e.y} delay={140} /></React.Fragment>
        : <React.Fragment key={e.id}>{Array.from({ length: 8 }, (_, i) => <Star key={i} x={e.x} y={e.y} i={i} />)}</React.Fragment>)}
    </View>
  );
}
