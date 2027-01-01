import torch,sys
from diffusers import AutoPipelineForText2Image
torch.set_num_threads(4)
p=AutoPipelineForText2Image.from_pretrained("stabilityai/sdxl-turbo",torch_dtype=torch.bfloat16,variant="fp16");p.enable_attention_slicing()
P="professional head and shoulders portrait photo of a friendly confident British woman aged about 42, shoulder-length dark chocolate brown hair, smooth natural skin, warm smile, smart navy blazer, looking straight at the camera, soft studio light, plain warm grey background, sharp focus, photorealistic, natural skin"
N="blonde, light hair, wrinkles, old, aged, auburn, ginger, red hair, cartoon, painting, blurry, distorted face, extra fingers, text, watermark"
for i,s in enumerate([8,18,28,38,48,58]):
    g=torch.Generator().manual_seed(s)
    im=p(prompt=P,negative_prompt=N,num_inference_steps=4,guidance_scale=0.0,width=768,height=768,generator=g).images[0]
    im.save(f"lindc{i+1}.png");print("done",i+1,flush=True)
