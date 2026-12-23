"""Ngozi logo: ten glassy tone spheres around a pearl. Renders icon.png (with background), logo.png (transparent),
icon-foreground.png (Android adaptive, transparent, safe-zone padded)."""
import numpy as np, math, os
from PIL import Image, ImageFilter
S = 2048
ORDER = [0, 5, 2, 7, 4, 9, 1, 6, 3, 8]
TONES = ["#F6E3D3","#EBCBB0","#DCB08B","#C89570","#B07A56","#946142","#774B32","#5C3925","#432919","#2D1B10"]
rgb = lambda h: np.array([int(h[i:i+2], 16) for i in (1, 3, 5)], float) / 255
nrm = lambda v: np.array(v, float) / np.linalg.norm(v)
LIGHT, BOUNCE = nrm([-.45, -.62, .64]), nrm([.5, .65, .57])
HALF = nrm(LIGHT + np.array([0, 0, 1]))

def sphere(base, r):
    d = int(2 * r) + 4; y, x = np.mgrid[0:d, 0:d]; c = (d - 1) / 2
    nx, ny = (x - c) / r, (y - c) / r; rr = nx**2 + ny**2
    nz = np.sqrt(np.clip(1 - rr, 0, 1)); n = np.stack([nx, ny, nz], -1)
    diff = np.clip((n * LIGHT).sum(-1), 0, 1)
    t = np.clip(.25 + .9 * diff, 0, 1)[..., None]
    col = (base ** 1.7 * (1 - t) + base * t) * (.62 + .50 * diff)[..., None]
    col += np.clip(base * 1.3 + .12, 0, 1) * (np.clip((n * BOUNCE).sum(-1), 0, 1) ** 3 * .30)[..., None]   # refracted bounce light
    col += (np.clip(-ny, 0, 1) * nz * .09)[..., None]                                                         # sky reflection
    col += np.clip(base * 1.1 + .2, 0, 1) * ((1 - nz) ** 3 * .22)[..., None]                                                                   # glass rim
    col += (np.clip((n * HALF).sum(-1), 0, 1) ** 110 * .95)[..., None]                                       # specular point
    win = np.clip(1 - (((nx + .34) / .44) ** 2 + ((ny + .44) / .22) ** 2), 0, 1) ** .7                       # soft window reflection
    col = col * (1 - win[..., None] * .55) + win[..., None] * .55
    arc = np.clip(1 - np.abs(np.sqrt(rr) - .80) / .035, 0, 1) * np.clip(ny * .9 + nx * .5, 0, 1) * .15         # thin lower arc
    col += arc[..., None]
    a = np.clip((1 - np.sqrt(rr)) * r / 1.4, 0, 1)
    return Image.fromarray((np.dstack([np.clip(col, 0, 1), a]) * 255).astype("uint8"), "RGBA")

def build(k, bg=None):
    im = Image.new("RGBA", (S, S), bg or (0, 0, 0, 0)); P = lambda x, y: (S / 2 + (x - 50) * k, S / 2 + (y - 50) * k)
    items = [(50 + math.cos(i / 10 * 2 * math.pi - math.pi / 2) * 34, 50 + math.sin(i / 10 * 2 * math.pi - math.pi / 2) * 34, 10.5, rgb(TONES[t])) for i, t in enumerate(ORDER)]
    items.append((50, 50, 13.5, rgb("#FFEFDA")))
    for x, y, r, base in items:                                   # soft contact shadows first
        L = Image.new("RGBA", (S, S), (0, 0, 0, 0)); cx, cy = P(x, y); rp = r * k
        ImageDraw_ellipse(L, [cx - rp * .85 + rp * .12, cy + rp * .62, cx + rp * .85 + rp * .12, cy + rp * 1.05])
        im = Image.alpha_composite(im, L.filter(ImageFilter.GaussianBlur(rp * .28)))
    for x, y, r, base in items:
        sp = sphere(base, r * k); cx, cy = P(x, y); im.alpha_composite(sp, (int(cx - sp.width / 2), int(cy - sp.height / 2)))
    return im.resize((1024, 1024), Image.LANCZOS)

def ImageDraw_ellipse(layer, box):
    from PIL import ImageDraw
    ImageDraw.Draw(layer).ellipse(box, fill=(60, 36, 22, 95))

out = os.path.join(os.path.dirname(__file__), "..", "assets")
build(S / 100 * .78, (245, 245, 247, 255)).convert("RGB").save(os.path.join(out, "icon.png"))
build(S / 100 * .98).save(os.path.join(out, "logo.png"))
build(S / 100 * .60).save(os.path.join(out, "icon-foreground.png"))
