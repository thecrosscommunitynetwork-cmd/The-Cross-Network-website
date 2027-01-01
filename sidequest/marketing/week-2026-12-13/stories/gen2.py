# Run: HF_HUB_DISABLE_XET=1 python gen2.py stories.json <out folder>   (needs: pip install diffusers transformers torch accelerate)
# Makes 2 AI pictures per scene for the stories in stories.json -> OUT/<id>/<scene>-<seed>.png (skips ones already made)
import json, sys, os, time, torch
from diffusers import AutoPipelineForText2Image
spec, OUT = sys.argv[1], sys.argv[2]
d = json.load(open(spec))
pipe = AutoPipelineForText2Image.from_pretrained("stabilityai/sd-turbo", variant="fp16", torch_dtype=torch.float32, safety_checker=None)
torch.set_num_threads(4)
for st in d['stories']:
    os.makedirs(f"{OUT}/{st['id']}", exist_ok=True)
    for i, sc in enumerate(st['scenes'], 1):
        for seed in (1, 2):
            f = f"{OUT}/{st['id']}/{i}-{seed}.png"
            if os.path.exists(f): continue
            t = time.time()
            img = pipe(prompt=f"{sc['p']}, {d['style']}", num_inference_steps=4, guidance_scale=0.0, width=512, height=768,
                       generator=torch.Generator().manual_seed(seed * 1000 + i)).images[0]
            img.save(f); print(st['id'], i, seed, f"{time.time()-t:.1f}s", flush=True)
    print('DONE', st['id'], flush=True)
