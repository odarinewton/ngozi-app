import React, { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { SharedValue, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { DeviceMotion } from 'expo-sensors';
import { Orb } from './Orb';
import { OrbitRing, useOrbit } from './Orbit';
import { GlassCard } from './Glass';
import { fx } from '../feedback';
import { FONT, INK, clamp } from '../theme';

export type Dest = 'makeup' | 'match' | 'skin' | 'log';
const DIRS: { key: Dest; dx: number; dy: number; label: string }[] = [
  { key: 'makeup', dx: 0, dy: -1, label: 'Makeup' }, { key: 'match', dx: -1, dy: 0, label: 'Match' },
  { key: 'skin', dx: 1, dy: 0, label: 'Skin' }, { key: 'log', dx: 0, dy: 1, label: 'Log' },
];
const CW = 76, CH = 38;

function Chip({ label, x, y, active, show, always }: { label: string; x: number; y: number; active: boolean; show: SharedValue<number>; always: boolean }) {
  const st = useAnimatedStyle(() => ({
    opacity: always ? 0.8 + show.value * 0.2 : show.value,
    transform: [{ scale: withSpring(active ? 1.14 : 1, { damping: 12, stiffness: 220 }) }],
  }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: x, top: y, width: CW, height: CH }, st]}>
      <GlassCard radius={19} intensity={30} live={false} tint={active ? 'rgba(29,29,31,0.8)' : undefined} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontFamily: FONT.medium, fontSize: 14, color: active ? '#fff' : INK }}>{label}</Text>
      </GlassCard>
    </Animated.View>
  );
}

/** The orb is the navigation: tap = quick check, flick toward a chip = jump there. */
export function Compass({ size, color, onGo, onTap, hints }: { size: number; color: string; onGo: (d: Dest) => void; onTap: () => void; hints?: boolean }) {
  const W = size + 2 * (10 + CW), H = size + 2 * (10 + CH);
  const R = Math.max(size, 110), T = Math.max(size * 0.3, 44);
  const tx = useSharedValue(0), ty = useSharedValue(0), px = useSharedValue(0), py = useSharedValue(0), press = useSharedValue(0), show = useSharedValue(0);
  const [active, setActive] = useState<Dest | null>(null);
  const orbit = useOrbit();
  const cur = useRef<Dest | null>(null), drag = useRef(false), last = useRef({ x: 0, y: 0 });

  useEffect(() => {
    try {
      DeviceMotion.setUpdateInterval(33);
      const sub = DeviceMotion.addListener(({ rotation }) => {
        if (!rotation || drag.current) return;
        tx.value = tx.value * 0.85 + clamp(rotation.gamma * 1.6, -1, 1) * 0.15;
        ty.value = ty.value * 0.85 + clamp((rotation.beta - 0.9) * 1.6, -1, 1) * 0.15;
      });
      return () => sub.remove();
    } catch {}
  }, []);

  const pan = Gesture.Pan().runOnJS(true).minDistance(6)
    .onStart(() => { drag.current = true; show.value = withTiming(1, { duration: 120 }); fx.tap(); })
    .onUpdate(e => {
      last.current = { x: e.absoluteX, y: e.absoluteY };
      const x = clamp(e.translationX, -R, R), y = clamp(e.translationY, -R, R);
      px.value = x * 0.85; py.value = y * 0.85; tx.value = x / R; ty.value = y / R;
      let k: Dest | null = null;
      if (Math.hypot(x, y) > T) k = Math.abs(x) > Math.abs(y) ? (x < 0 ? 'match' : 'skin') : (y < 0 ? 'makeup' : 'log');
      if (k !== cur.current) { cur.current = k; setActive(k); if (k) fx.tick(); }
    })
    .onFinalize((_e, ok) => {
      drag.current = false;
      const k = cur.current; cur.current = null; setActive(null);
      show.value = withTiming(0, { duration: 220 });
      px.value = withSpring(0, { damping: 10, stiffness: 120 }); py.value = withSpring(0, { damping: 10, stiffness: 120 });
      tx.value = withSpring(0, { damping: 8, stiffness: 90 }); ty.value = withSpring(0, { damping: 8, stiffness: 90 });
      if (k && ok) { fx.commit(last.current); onGo(k); }
    });
  const tap = Gesture.Tap().runOnJS(true)
    .onBegin(() => { press.value = withSpring(1, { damping: 12, stiffness: 220 }); })
    .onFinalize(() => { press.value = withSpring(0, { damping: 8, stiffness: 140 }); })
    .onEnd((e, ok) => { if (ok) { fx.press({ x: e.absoluteX, y: e.absoluteY }); onTap(); } });

  const wrap = useAnimatedStyle(() => ({ transform: [{ translateX: px.value }, { translateY: py.value }] }));
  const cx = W / 2, cy = H / 2;
  return (
    <View pointerEvents="box-none" style={{ width: W, height: H, alignItems: 'center', justifyContent: 'center' }}>
      {DIRS.map(d => (
        <Chip key={d.key} label={d.label} always={!!hints} show={show} active={active === d.key}
          x={cx + d.dx * (size / 2 + 10 + (d.dx ? CW / 2 : 0)) - CW / 2} y={cy + d.dy * (size / 2 + 10 + (d.dy ? CH / 2 : 0)) - CH / 2} />
      ))}
      <GestureDetector gesture={Gesture.Exclusive(pan, tap)}>
        <Animated.View style={wrap}>
          {size > 100 && <View style={{ position: 'absolute', width: size, height: size }}><OrbitRing a={orbit} size={size} front={false} tx={tx} ty={ty} /></View>}
          <Orb size={size} color={color} tx={tx} ty={ty} press={press} shadow={size > 100} />
          {size > 100 && <View pointerEvents="none" style={{ position: 'absolute', width: size, height: size }}><OrbitRing a={orbit} size={size} front tx={tx} ty={ty} /></View>}
        </Animated.View>
      </GestureDetector>
    </View>
  );
}
