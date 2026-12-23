export const INK = '#1D1D1F', MUTED = '#6E6E73', GROUND = '#F5F5F7';
export const TONES = ['#F6E3D3','#EBCBB0','#DCB08B','#C89570','#B07A56','#946142','#774B32','#5C3925','#432919','#2D1B10'];
export const FONT = { light: 'Jost_300Light', regular: 'Jost_400Regular', medium: 'Jost_500Medium' };
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export function mix(h: string, t: string, k: number) {
  const p = (s: string, i: number) => parseInt(s.slice(i, i + 2), 16);
  const c = [1, 3, 5].map(i => Math.round(p(h, i) + (p(t, i) - p(h, i)) * k));
  return '#' + c.map(x => x.toString(16).padStart(2, '0')).join('');
}
