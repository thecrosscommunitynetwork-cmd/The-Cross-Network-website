import sys, json, torch
from diffusers import AutoPipelineForText2Image
J = json.load(open(sys.argv[1]))
pipe = AutoPipelineForText2Image.from_pretrained("stabilityai/sd-turbo", variant="fp16", torch_dtype=torch.float32, safety_checker=None)
torch.set_num_threads(4)
STYLE = "cinematic film still, dramatic moody lighting, volumetric mist, highly detailed, photorealistic, 35mm, no text, no watermark"
for k, p in J.items():
    for seed in (11, 29):
        img = pipe(prompt=p + ", " + STYLE, num_inference_steps=4, guidance_scale=0.0, width=512, height=896,
                   generator=torch.Generator().manual_seed(seed)).images[0]
        img.save(f"ai/{k}-{seed}.png"); print(k, seed, flush=True)
