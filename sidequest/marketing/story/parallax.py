# "3D camera" move for one still AI picture (Steve, 25 Dec 2026: "make it move like the Facebook one").
# Free and runs on this machine: a depth model (Depth Anything V2 Small, Apache 2.0) finds what is near and far,
# then the camera drifts and pushes in so near things slide past far things (parallax), with gentle drifting
# dust/smoke and a soft light flicker. People do not walk (that needs an AI video model on a graphics card,
# see ../colab/heritage_scenes.ipynb); this makes a still feel alive.
# Run: <venv>/bin/python parallax.py <picture> <out.mp4> [seconds=5] [move=in|left|right|up]
import sys, subprocess, math
import numpy as np, torch
import torch.nn.functional as F
from PIL import Image
from transformers import pipeline

src, out = sys.argv[1], sys.argv[2]
secs = float(sys.argv[3]) if len(sys.argv) > 3 else 5.0
move = sys.argv[4] if len(sys.argv) > 4 else 'in'
W, H, FPS = 720, 1080, 30

img = Image.open(src).convert('RGB').resize((W, H), Image.LANCZOS)
depth = pipeline('depth-estimation', model='depth-anything/Depth-Anything-V2-Small-hf', device='cpu')(img)['depth']
d = np.asarray(depth.resize((W, H), Image.BILINEAR), dtype=np.float32)
d = (d - d.min()) / max(1e-6, d.max() - d.min())            # 1 = near, 0 = far
d = torch.from_numpy(d)[None, None]
d = F.avg_pool2d(d, 9, 1, 4)                                 # soften edges so the warp doesn't tear

im = torch.from_numpy(np.asarray(img, dtype=np.float32) / 255).permute(2, 0, 1)[None]
ys, xs = torch.meshgrid(torch.linspace(-1, 1, H), torch.linspace(-1, 1, W), indexing='ij')
base = torch.stack([xs, ys], -1)[None]

rng = np.random.default_rng(7)
N = 90                                                       # floating dust / smoke specks
px, py = rng.uniform(0, W, N), rng.uniform(0, H, N)
vx, vy = rng.uniform(-6, 6, N), rng.uniform(-22, -6, N)
pr, pa = rng.uniform(1.0, 3.2, N), rng.uniform(0.15, 0.5, N)
yy, xx = np.mgrid[0:H, 0:W]

ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS),
                       '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'medium', out], stdin=subprocess.PIPE)
n = int(secs * FPS)
for i in range(n):
    t = i / max(1, n - 1)
    e = t * t * (3 - 2 * t)                                  # smooth start and stop
    sx = {'left': 0.05, 'right': -0.05}.get(move, 0.02 * math.sin(e * math.pi)) * (e if move in ('left', 'right') else 1)
    sy = -0.03 * e if move == 'up' else 0.0
    zoom = 1.0 + 0.07 * e                                    # push in
    # near pixels (d≈1) move more than far ones: a moving camera
    g = base.clone()
    g[..., 0] = g[..., 0] / zoom - sx * d[0, 0] - sx * 0.15
    g[..., 1] = g[..., 1] / zoom - sy * d[0, 0] - 0.012 * e * d[0, 0]
    fr = F.grid_sample(im, g, mode='bilinear', padding_mode='border', align_corners=True)[0].permute(1, 2, 0).numpy()
    fr = fr * (0.97 + 0.03 * math.sin(i * 0.37) * math.sin(i * 0.11))   # soft light flicker
    fr = np.clip(fr, 0, 1)
    # dust and smoke specks drifting up, brighter near the camera
    cx, cy = (px + vx * i / FPS) % W, (py + vy * i / FPS) % H
    layer = np.zeros((H, W), np.float32)
    for k in range(N):
        x0, y0, r = int(cx[k]), int(cy[k]), pr[k]
        a, b = max(0, y0 - 5), min(H, y0 + 6); c, dd = max(0, x0 - 5), min(W, x0 + 6)
        if a >= b or c >= dd: continue
        layer[a:b, c:dd] = np.maximum(layer[a:b, c:dd], pa[k] * np.exp(-((yy[a:b, c:dd] - cy[k]) ** 2 + (xx[a:b, c:dd] - cx[k]) ** 2) / (2 * r * r)))
    fr = fr + layer[..., None] * (1 - fr) * 0.8
    ff.stdin.write((np.clip(fr, 0, 1) * 255).astype(np.uint8).tobytes())
ff.stdin.close(); ff.wait()
print(out, f'{secs:.1f}s')
