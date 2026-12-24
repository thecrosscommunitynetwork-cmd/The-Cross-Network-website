# Turns one still picture into a short "moving camera" clip (2.5D parallax), free and on this machine's CPU.
# A small free depth model (Depth Anything V2 Small, Apache-2.0) guesses how far away each part of the picture is;
# the camera then glides so near things move more than far things. Optional effects: snow, dust, mist, flicker
# (candle/firelight) and film grain. Made for Steve on 23 Dec 2026 so story videos feel like footage, not slideshows.
#
# Run: python parallax.py <picture> <out.mp4> [--move in|out|left|right|up|down] [--secs 6] [--fx snow,dust,mist,flicker]
#                                             [--amount 1.0] [--seed 1]
# The picture is still an AI picture (or a credited photo), so the story video keeps its "AI" label.
import argparse, math, subprocess, sys
import numpy as np
import torch
import torch.nn.functional as F
from PIL import Image

W, H, FPS = 1080, 1920, 30


def cover(img, w, h):
    s = max(w / img.width, h / img.height)
    img = img.resize((math.ceil(img.width * s), math.ceil(img.height * s)), Image.LANCZOS)
    x, y = (img.width - w) // 2, (img.height - h) // 2
    return img.crop((x, y, x + w, y + h))


def depth_map(img):
    from transformers import pipeline
    est = pipeline('depth-estimation', model='depth-anything/Depth-Anything-V2-Small-hf', device='cpu')
    d = np.asarray(est(img.resize((518, int(518 * img.height / img.width))))['depth'], dtype=np.float32)
    d = (d - d.min()) / max(1e-6, d.max() - d.min())  # 1 = near, 0 = far
    t = torch.from_numpy(d)[None, None]
    t = F.interpolate(t, size=(H, W), mode='bilinear', align_corners=False)
    for _ in range(3):  # soften edges so near/far borders bend instead of tearing
        t = F.avg_pool2d(t, 31, stride=1, padding=15)
    return t[0, 0]


def ease(x):
    x = min(1.0, max(0.0, x))
    return x * x * (3 - 2 * x)


class Particles:
    """Snow or dust: soft dots on three depth layers, near ones bigger, faster and brighter."""
    def __init__(self, kind, rng):
        self.kind = kind
        n = 420 if kind == 'snow' else 160
        self.x, self.y = rng.uniform(0, W, n), rng.uniform(0, H, n)
        self.z = rng.choice([0.35, 0.65, 1.0], n, p=[0.5, 0.32, 0.18])
        self.ph = rng.uniform(0, 6.28, n)
        self.vy = (rng.uniform(60, 110, n) if kind == 'snow' else rng.uniform(-6, 6, n)) * self.z
        self.vx = (rng.uniform(-12, 12, n) if kind == 'snow' else rng.uniform(-10, 10, n)) * self.z

    def draw(self, frame, t):
        r = (2.2 if self.kind == 'snow' else 1.6) * self.z * (1.6 if self.kind == 'snow' else 1.0)
        a = (0.85 if self.kind == 'snow' else 0.35) * self.z
        x = (self.x + self.vx * t + 14 * np.sin(self.ph + t * 1.3) * self.z) % W
        y = (self.y + self.vy * t + (6 * np.sin(self.ph + t * 0.7) if self.kind == 'dust' else 0)) % H
        col = np.array([1.0, 1.0, 1.0] if self.kind == 'snow' else [1.0, 0.92, 0.78], dtype=np.float32)
        for xi, yi, ri, ai in zip(x, y, r, a):
            R = int(ri * 2.5) + 1
            x0, x1, y0, y1 = max(0, int(xi) - R), min(W, int(xi) + R + 1), max(0, int(yi) - R), min(H, int(yi) + R + 1)
            if x0 >= x1 or y0 >= y1:
                continue
            gx, gy = np.meshgrid(np.arange(x0, x1) - xi, np.arange(y0, y1) - yi)
            m = (np.exp(-(gx * gx + gy * gy) / (2 * ri * ri)) * ai)[..., None]
            frame[y0:y1, x0:x1] = frame[y0:y1, x0:x1] * (1 - m) + col * m


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('src'); ap.add_argument('out')
    ap.add_argument('--move', default='in', choices=['in', 'out', 'left', 'right', 'up', 'down'])
    ap.add_argument('--secs', type=float, default=6.0)
    ap.add_argument('--fx', default='')
    ap.add_argument('--amount', type=float, default=1.0)
    ap.add_argument('--seed', type=int, default=1)
    a = ap.parse_args()
    rng = np.random.default_rng(a.seed)
    fx = set(filter(None, a.fx.split(',')))
    img = cover(Image.open(a.src).convert('RGB'), W, H)
    d = depth_map(img)
    src = torch.from_numpy(np.asarray(img, dtype=np.float32) / 255).permute(2, 0, 1)[None]
    ys, xs = torch.meshgrid(torch.linspace(-1, 1, H), torch.linspace(-1, 1, W), indexing='ij')
    n = int(round(a.secs * FPS))
    parts = [Particles(k, rng) for k in ('snow', 'dust') if k in fx]
    mist = None
    if 'mist' in fx:  # a slow-moving soft cloud layer, thicker far away
        m = torch.rand(1, 1, H // 48, W // 48, generator=torch.Generator().manual_seed(a.seed))
        mist = F.interpolate(m, size=(H, W * 2 // 1), mode='bicubic', align_corners=False)[0, 0].clamp(0, 1)
    flick = np.cumsum(rng.normal(0, 1, n)); flick = (flick - flick.mean()) / (flick.std() + 1e-6)
    ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS),
                           '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', a.out], stdin=subprocess.PIPE)
    k = 0.045 * a.amount  # how far near things travel, as a share of the frame
    for i in range(n):
        p = ease(i / max(1, n - 1)) * 0.85 + 0.15 * (i / max(1, n - 1))  # gentle start, steady glide
        dz = 0.10 * a.amount * p if a.move == 'in' else 0.10 * a.amount * (1 - p) if a.move == 'out' else 0.04
        sx = {'left': -1, 'right': 1}.get(a.move, 0) * (p - 0.5) * 2 * k
        sy = {'up': -1, 'down': 1}.get(a.move, 0) * (p - 0.5) * 2 * k
        scale = 1 + dz * (0.35 + 0.65 * d)  # near things grow faster when the camera moves in
        gx = xs / (scale * 1.06) - sx * (0.25 + 0.75 * d)
        gy = ys / (scale * 1.06) - sy * (0.25 + 0.75 * d)
        out = F.grid_sample(src, torch.stack([gx, gy], -1)[None], mode='bilinear', padding_mode='border', align_corners=True)[0]
        fr = out.permute(1, 2, 0).numpy().copy()
        t = i / FPS
        if mist is not None:
            off = int(t * 26) % W
            m = mist[:, off:off + W].numpy()[..., None] * (1 - d.numpy()[..., None]) * 0.28
            fr = fr * (1 - m) + np.array([0.86, 0.88, 0.9], dtype=np.float32) * m
        if 'flicker' in fx:
            fr = fr * (1 + 0.035 * flick[i] + 0.02 * math.sin(t * 11.3)) * np.array([1.03, 1.0, 0.95], dtype=np.float32)
        for pt in parts:
            pt.draw(fr, t)
        fr = fr + rng.normal(0, 0.018, (H // 2, W // 2, 1)).astype(np.float32).repeat(2, 0).repeat(2, 1)  # film grain
        ff.stdin.write((np.clip(fr, 0, 1) * 255).astype(np.uint8).tobytes())
    ff.stdin.close()
    sys.exit(ff.wait())


if __name__ == '__main__':
    main()
