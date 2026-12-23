"""Ngozi sound palette. Plucked strings (Karplus-Strong), tuned bells and a soft pad, all in D major pentatonic,
finished with a small stereo reverb. Tweak PEAK / reverb mix here and re-run."""
import numpy as np, wave, os
SR = 44100; rng = np.random.default_rng(7)
OUT = os.path.join(os.path.dirname(__file__), "..", "assets", "sounds")
def lp(x, a):
    y = np.zeros_like(x); s = 0.0
    for i in range(len(x)): s += a * (x[i] - s); y[i] = s
    return y
def pluck(f, dur, decay=0.9965, warm=3):
    n = int(SR * dur); N = int(SR / f); b = rng.uniform(-1, 1, N)
    for _ in range(warm): b = (b + np.roll(b, 1)) / 2
    out = np.zeros(n)
    for i in range(n):
        j = i % N; out[i] = b[j]; b[j] = decay * 0.5 * (b[j] + b[(j + 1) % N])
    return out * np.minimum(1, np.arange(n) / (SR * .003))
def bell(f, dur, d=3.2):
    t = np.arange(int(SR * dur)) / SR; out = np.zeros_like(t)
    for r, a, k in [(.5, .35, .8), (1, 1, 1), (1.19, .5, 1.3), (1.5, .4, 1.6), (2, .45, 2), (2.5, .2, 2.6), (3, .15, 3.4)]:
        out += a * np.sin(2 * np.pi * f * r * t) * np.exp(-d * k * t)
    return out * np.minimum(1, t / .004)
def pad(freqs, dur, att=.35):
    t = np.arange(int(SR * dur)) / SR; out = np.zeros_like(t)
    for f in freqs:
        for c in (-2, 0, 2): out += np.sin(2 * np.pi * f * 2 ** (c / 1200) * t)
    env = np.minimum(1, t / att) ** 2 * np.exp(-1.6 * np.maximum(0, t - att))
    return lp(out * env, .08)
def felt(dur=.18, f=170, click=True):
    t = np.arange(int(SR * dur)) / SR; x = np.sin(2 * np.pi * f * t) * np.exp(-t * 38)
    if click: x[:int(SR * .006)] += lp(rng.uniform(-1, 1, int(SR * .006)), .25) * .8
    return x
def at(sig, t0, n):
    o = np.zeros(n); i = int(t0 * SR); m = min(len(sig), n - i); o[i:i + m] = sig[:m]; return o
def verb(x, mix, rt):
    n = len(x); L = int(SR * rt); t = np.arange(L) / SR; ir = []
    for _ in range(2):
        r = lp(rng.uniform(-1, 1, L), .2) * np.exp(-6.9 * t / rt); r[:int(SR * .015)] = 0; ir.append(r)
    wet = [np.fft.irfft(np.fft.rfft(x, n + L) * np.fft.rfft(i, n + L), n + L) for i in ir]
    m = max(np.abs(w).max() for w in wet) or 1; wet = [w / m * np.abs(x).max() for w in wet]
    dry = np.pad(x, (0, L)); return np.stack([dry * (1 - mix) + wet[0] * mix * 1.4, dry * (1 - mix) + wet[1] * mix * 1.4], 1)
def save(name, x, peak, mix=.2, rt=1.1):
    st = verb(x, mix, rt); st = st / (np.abs(st).max() or 1) * peak
    nz = np.where(np.abs(st).max(1) > peak * .004)[0]; st = st[:nz[-1] + int(SR * .08)]
    fade = np.minimum(1, np.arange(len(st)) [::-1] / (SR * .05))[:, None]; st = st * fade
    w = wave.open(os.path.join(OUT, name + ".wav"), "wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((st * 32767).astype("<i2").tobytes()); w.close()
D = dict(D3=146.83, A3=220, D4=293.66, E4=329.63, Fs4=369.99, A4=440, B4=493.88, D5=587.33, E5=659.25, Fs5=739.99, A5=880, B5=987.77, D6=1174.66)
save("tap", felt(), .5, .06, .5); save("tick", felt(.08, 520, False) * .6, .3, .05, .4)
n = int(SR * 1.4); save("open", at(pluck(D["A4"], .9), 0, n) + at(pluck(D["E5"], .9), .12, n), .5, .25, 1.2)
n = int(SR * 1.6); save("commit", at(pluck(D["D3"], 1.2, .998), 0, n) * 1.2 + at(pluck(D["A4"], 1.2), .07, n) + at(bell(D["D5"], 1.2) * .4, .07, n), .6, .3, 1.3)
for i, f in enumerate([D["A4"], D["B4"], D["D5"]][::-1]): save("c%d" % (i + 1), pluck(f, .45, .997), .45, .12, .7)
n = int(SR * 1.8); save("confirm", sum(at(pluck(D[k], 1.3), .09 * j, n) for j, k in enumerate(["D4", "A4", "D5", "Fs5"])), .6, .3, 1.4)
n = int(SR * 3.2); x = at(pad([D["D3"], D["A3"], D["E4"], D["Fs4"]], 2.6) * .5, 0, n)
for t0, k in [(.5, "A5"), (.68, "D6"), (.86, "Fs5")]: x += at(bell(D[k], 1.8) * .25, t0, n)
save("reveal", x, .65, .38, 1.8)
n = int(SR * 1.5); save("retry", at(bell(D["Fs4"], 1.0) * .6, 0, n) + at(bell(D["D4"], 1.1) * .6, .22, n), .5, .3, 1.2)
for i, k in enumerate(["B5", "A5", "Fs5", "E5", "D5", "B4", "A4", "Fs4", "E4", "D4"]): save("t%d" % i, pluck(D[k], 1.0), .55, .22, 1.0)
