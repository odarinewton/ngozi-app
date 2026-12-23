import React from 'react';
import Svg, { Circle, Defs, Ellipse, G, RadialGradient, Stop } from 'react-native-svg';
import { TONES } from '../theme';

// Ten equal glassy spheres, one per tone, in a playful (not graded) order so no tone reads as "first" or "last".
export const LOGO_ORDER = [0, 5, 2, 7, 4, 9, 1, 6, 3, 8];

function Bead({ x, y, r, fill }: { x: number; y: number; r: number; fill: string }) {
  return (
    <G>
      <Circle cx={x} cy={y} r={r} fill={fill} />
      <Circle cx={x} cy={y} r={r} fill="url(#lsh)" />
      <Circle cx={x} cy={y} r={r} fill="url(#lbn)" />
      <Circle cx={x} cy={y} r={r} fill="url(#lrim)" />
      <Ellipse cx={x - r * 0.34} cy={y - r * 0.44} rx={r * 0.44} ry={r * 0.22} fill="url(#lhl)" />
      <Circle cx={x - r * 0.26} cy={y - r * 0.34} r={r * 0.1} fill="#fff" fillOpacity={0.95} />
    </G>
  );
}

export function Logo({ size = 44 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityLabel="Ngozi logo">
      <Defs>
        <RadialGradient id="lsh" cx="0.38" cy="0.3" r="0.8"><Stop offset="0" stopColor="#000" stopOpacity="0" /><Stop offset="0.45" stopColor="#000" stopOpacity="0" /><Stop offset="1" stopColor="#2a1608" stopOpacity="0.5" /></RadialGradient>
        <RadialGradient id="lbn" cx="0.72" cy="0.8" r="0.5"><Stop offset="0" stopColor="#fff" stopOpacity="0.28" /><Stop offset="1" stopColor="#fff" stopOpacity="0" /></RadialGradient>
        <RadialGradient id="lrim" cx="0.5" cy="0.5" r="0.5"><Stop offset="0.8" stopColor="#fff" stopOpacity="0" /><Stop offset="1" stopColor="#fff" stopOpacity="0.22" /></RadialGradient>
        <RadialGradient id="lhl" cx="0.5" cy="0.5" r="0.5"><Stop offset="0" stopColor="#fff" stopOpacity="0.85" /><Stop offset="1" stopColor="#fff" stopOpacity="0" /></RadialGradient>
      </Defs>
      {LOGO_ORDER.map((t, i) => {
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        return <Bead key={i} x={50 + Math.cos(a) * 34} y={50 + Math.sin(a) * 34} r={10.5} fill={TONES[t]} />;
      })}
      <Bead x={50} y={50} r={13.5} fill="#FFEFDA" />
    </Svg>
  );
}
