"""Free AI picture of a real place, made on this machine (no paid service).
Every picture it makes MUST be shown labelled as AI ("This is an AI generated picture - add your own").
Run:  HF_HUB_OFFLINE=1 <venv>/bin/python ai-picture.py "<description of the real place>" <out.jpg> [seed]
Set up once (if the venv is missing):  uv venv <venv> && uv pip install -p <venv> torch diffusers transformers accelerate
then run once without HF_HUB_OFFLINE=1 to download the free sd-turbo model from huggingface.co.
Look at the result before using it: if it doesn't look like the place, try another seed or a clearer description."""
import sys
import torch
from diffusers import AutoPipelineForText2Image

prompt, out = sys.argv[1], sys.argv[2]
seed = int(sys.argv[3]) if len(sys.argv) > 3 else 1234
pipe = AutoPipelineForText2Image.from_pretrained("stabilityai/sd-turbo", variant="fp16", torch_dtype=torch.float32, safety_checker=None)
torch.set_num_threads(4)
img = pipe(prompt=prompt + ", realistic photograph, natural light, no text, no people in focus",
           num_inference_steps=4, guidance_scale=0.0, width=768, height=512,
           generator=torch.Generator().manual_seed(seed)).images[0]
img = img.resize((600, 400)).convert("RGB")
img.save(out, quality=72, optimize=True, progressive=True)
print(out)
