# Makes the voices, the timeline and the mouth movements for one Mental Health Buddies episode.
# Usage: python prep.py ep01.json  ->  ep01/film.json + ep01/voice.wav + ep01/mix.wav
import json, wave, sys, os, subprocess, math, numpy as np
from piper import PiperVoice
from piper.config import SynthesisConfig
EP = json.load(open(sys.argv[1])); OUT = EP['id']; os.makedirs(OUT, exist_ok=True)
V = '/tmp/claude-0/s/850358784060/scratchpad/aigen/voices/'
FPS, SR = 30, 22050
voices = {}
KOK = None
def kokoro(cfg, text, raw):
    # Kokoro: a free, smoother AI voice with British accents (idea from mattpocock/course-video-manager, 30 Dec 2026)
    global KOK
    import soundfile as sf
    from kokoro_onnx import Kokoro
    if KOK is None:
        K = '/tmp/claude-0/s/850358784060/scratchpad/aigen/kokoro/'
        KOK = Kokoro(K + 'kokoro-v1.0.onnx', K + 'voices-v1.0.bin')
    a, sr = KOK.create(text, voice=cfg['voice'], speed=cfg.get('speed', 1.0), lang='en-gb')
    sf.write(raw, a, sr, subtype='PCM_16')
def synth(name, cfg, text, path):
    key = cfg['voice']
    if cfg.get('engine') == 'kokoro':
        raw = path + '.raw.wav'; kokoro(cfg, text, raw)
        p = cfg.get('pitch', 1.0)
        with wave.open(raw) as w: sr = w.getframerate()
        af = (f'asetrate={int(sr*p)},atempo={1/p:.4f},' if p != 1.0 else '') + f'aresample={SR}'
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', raw, '-af', af, '-ac', '1', path], check=True)
        with wave.open(path) as w: return np.frombuffer(w.readframes(w.getnframes()), np.int16)
    if key not in voices:
        voices[key] = PiperVoice.load(V + ('en_GB-vctk-medium' if key == 'vctk' else 'en_GB-' + key + '-medium') + '.onnx')
    sc = SynthesisConfig(speaker_id=cfg['speaker']) if cfg['speaker'] is not None else None
    raw = path + '.raw.wav'
    with wave.open(raw, 'wb') as w:
        voices[key].synthesize_wav(text, w, syn_config=sc) if sc else voices[key].synthesize_wav(text, w)
    # younger-sounding voices: raise the pitch a little, keep the speed
    p = cfg.get('pitch', 1.0)
    with wave.open(raw) as w: sr = w.getframerate()
    af = f'asetrate={int(sr*p)},atempo={1/p:.4f},aresample={SR}' if p != 1.0 else f'aresample={SR}'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', raw, '-af', af, '-ac', '1', path], check=True)
    with wave.open(path) as w: return np.frombuffer(w.readframes(w.getnframes()), np.int16)
SAY_TO_CAP = {"oh eight hundred, one one one one": "0800 1111", "Mister Ade": "Mr Ade"}
def cap(t):
    for a, b in SAY_TO_CAP.items(): t = t.replace(a, b)
    return t
audio = []; t = 0.0; scenes = []; lines = []; mouths = {k: [] for k in EP['cast']}
def silence(sec):
    global t
    n = int(SR * sec); audio.append(np.zeros(n, np.int16)); t += n / SR
for si, sc in enumerate(EP['scenes']):
    s0 = t; silence(0.6 if si else 1.0)
    for li, (who, text) in enumerate(sc['lines']):
        x = synth(who, EP['cast'][who], text, f'{OUT}/l{si}_{li}.wav')
        lines.append({'who': who, 'text': cap(text), 'a': round(t * FPS), 'b': round((t + len(x) / SR) * FPS), 'scene': si})
        audio.append(x); t += len(x) / SR
        silence(EP.get('gap', 0.45))
    silence(1.4 if sc['set'] in ('park',) else (2.6 if sc['set'] == 'end' else 0.5))
    scenes.append({'set': sc['set'], 'a': round(s0 * FPS), 'b': round(t * FPS)})
full = np.concatenate(audio); N = round(len(full) / SR * FPS)
with wave.open(f'{OUT}/voice.wav', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(full.tobytes())
# mouth openness per frame, only for the character speaking
hop = SR // FPS
rms = np.array([np.sqrt(np.mean(full[i*hop:(i+1)*hop].astype(np.float32)**2)) if i*hop < len(full) else 0 for i in range(N)])
rms /= np.percentile(rms[rms > 0], 95) + 1
for k in mouths: mouths[k] = [0.0] * N
for L in lines:
    m = 0
    for f in range(L['a'], min(L['b'] + 3, N)):
        tg = min(1, max(0, (rms[f] - 0.08) * 1.7)); m += (tg - m) * (0.7 if tg > m else 0.45); mouths[L["who"]][f] = round(float(m), 2)
# cheerful, gentle music made here (no licence needed), quiet under the voices
secs = len(full) / SR; D = math.ceil(secs) + 1
ch = [[261.63, 329.63, 392.0], [220.0, 261.63, 329.63], [174.61, 220.0, 261.63], [196.0, 246.94, 293.66]]
f = lambda k: '(' + '+'.join(f'{c[k]}*eq(mod(floor(t/2.5),4),{i})' for i, c in enumerate(ch)) + ')'
env = '(0.5-0.5*cos(2*PI*mod(t,2.5)/2.5))'
expr = f"0.05*{env}*(sin(2*PI*{f(0)}*t)+0.7*sin(2*PI*{f(1)}*t)+0.6*sin(2*PI*{f(2)}*t))+0.025*(0.5-0.5*cos(2*PI*mod(t,0.625)/0.625))*sin(2*PI*2*{f(0)}*t)"
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'lavfi', '-i', f"aevalsrc='{expr}':s=44100:d={D}", '-af', f'lowpass=f=2400,afade=t=in:d=1.5,afade=t=out:st={D-3}:d=3', f'{OUT}/music.wav'], check=True)
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{OUT}/voice.wav', '-i', f'{OUT}/music.wav', '-filter_complex',
                '[0:a]aresample=44100,volume=1.7[v];[1:a]volume=0.5[m];[v][m]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95[a]', '-map', '[a]', f'{OUT}/mix.wav'], check=True)
json.dump({'fps': FPS, 'frames': N, 'cast': EP['cast'], 'scenes': scenes, 'lines': lines, 'mouths': mouths, 'title': EP['title']}, open(f'{OUT}/film.json', 'w'))
print('frames', N, 'secs', round(secs, 1), 'lines', len(lines))
