# Mental Health Buddies (YouTube channel) – video maker

Short blocky 3D stories with a moral, for children (watchable by anyone). Our own town and characters
(not copied from any game). Characters talk with free AI voices (Piper), mouths move with the words.
Every video: captions, "Characters voiced by AI" label, end card with checked helplines, marked "Made for kids".

Helplines (checked on the charities' own sites, 28 Dec 2026):
- Childline 0800 1111 (children and young people), free, any time
- Samaritans 116 123 (anyone), free, any time
- NSPCC Helpline 0808 800 5000 (adults worried about a child), Mon–Fri 10am–4pm
- National Domestic Abuse Helpline 0808 2000 247, free, 24 hours
- Emergency: 999

Make an episode (in a scratch folder with `node_modules/three` and the Piper venv):
1. Write `epNN.json` (cast + scenes + lines; see ep01.json). Abuse is only ever talked about, never shown.
2. `python prep.py epNN.json` – voices, timeline, mouths, music -> epNN/film.json, mix.wav
3. `node render.cjs epNN 100,500,900` to check a few frames, then `node render.cjs epNN` for all
4. `ffmpeg -framerate 30 -i epNN/frames/%05d.jpg -i epNN/mix.wav -c:v libx264 -crf 20 -pix_fmt yuv420p -c:a aac -shortest out.mp4`
