#!/bin/sh
# Downloads the Piper voices listed in voices.json into story/voices/ (about 63 MB each; kept out of git).
# Also needs the piper command: pip install piper-tts
set -e; cd "$(dirname "$0")"; mkdir -p voices
B=https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_GB
for p in northern_english_male/medium/en_GB-northern_english_male-medium alba/medium/en_GB-alba-medium cori/medium/en_GB-cori-medium \
         southern_english_female/low/en_GB-southern_english_female-low aru/medium/en_GB-aru-medium vctk/medium/en_GB-vctk-medium; do
  f=voices/$(basename $p).onnx; [ -s "$f" ] || curl -fsSL -o "$f" "$B/$p.onnx"; [ -s "$f.json" ] || curl -fsSL -o "$f.json" "$B/$p.onnx.json"
done; ls voices
