# /// script
# requires-python = ">=3.12,<3.13"
# dependencies = ["torch==2.8.0", "transformers==4.57.6", "safetensors==0.7.0"]
# ///
"""Render local Morisyen TSV files with the pinned MMS checkpoint."""

import argparse
import hashlib
import json
import re
import subprocess
import unicodedata
from pathlib import Path

import torch
from transformers import VitsModel, VitsTokenizer

ROOT = Path(__file__).resolve().parents[2]
INDEX = ROOT / 'src/speech-index.json'
PUBLIC = ROOT / 'public'
SHA256 = '85413687bb6f70472cde322e1d2f86992723c7a94c81eff4896f421eefbb12b1'


def key(text):
    text = unicodedata.normalize('NFC', text).lower().replace('’', "'").replace('‘', "'")
    return re.sub(r"(?:[^\w'-]|_)+", ' ', text).strip()


def phrases(files, vocab):
    result = {}
    for file in files:
        for line in file.read_text(encoding='utf-8').splitlines():
            if not line.strip():
                continue
            display, _, override = line.partition('\t')
            name = key(display)
            sentences = re.split(r'(?<=[.!?…])\s+', override or display)
            spoken = '\n'.join(filter(None, map(key, sentences)))
            if not name or not any(c.isalpha() for c in spoken):
                raise ValueError(f'Empty phrase: {line!r}')
            if set(spoken).difference(vocab, '\n') or any(c.isdigit() for c in spoken):
                raise ValueError(f'Provide a Morisyen pronunciation in column 2: {line!r}')
            if result.setdefault(name, spoken) != spoken:
                raise ValueError(f'Conflicting pronunciations: {name}')
    return result


@torch.inference_mode()
def synthesize(model, tokenizer, text, trim):
    torch.manual_seed(42)
    samples = model(**tokenizer(text, return_tensors='pt')).waveform[0]
    peak = samples.abs().max()
    if not torch.isfinite(peak) or peak < 0.001:
        raise ValueError(f'Invalid waveform: {text}')
    samples = samples * (0.78 / peak)
    # MMS sometimes leaves half a second of silence before a single word.
    if trim:
        active = (samples.abs() > 0.006).nonzero().flatten()
        margin = int(model.config.sampling_rate * 0.08)
        samples = samples[max(0, int(active[0]) - margin):int(active[-1]) + margin]
    return samples.numpy().astype('<f4').tobytes()


def render(model, tokenizer, text, path):
    # MMS has no sentence punctuation. Keep a gap between separately voiced sentences.
    sentences = text.splitlines()
    trim = len(sentences) > 1 or ' ' not in text
    pause = bytes(4 * round(model.config.sampling_rate * 0.15))
    pcm = pause.join(synthesize(model, tokenizer, sentence, trim) for sentence in sentences)
    temp = path.with_suffix('.tmp.mp3')
    subprocess.run([
        'ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(model.config.sampling_rate),
        '-ac', '1', '-i', 'pipe:0', '-c:a', 'libmp3lame', '-b:a', '48k', str(temp),
    ], input=pcm, check=True)
    temp.replace(path)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('model', type=Path)
    parser.add_argument('files', type=Path, nargs='+')
    parser.add_argument('--force', action='store_true', help='Regenerate existing clips')
    args = parser.parse_args()
    with (args.model / 'model.safetensors').open('rb') as weights:
        if hashlib.file_digest(weights, 'sha256').hexdigest() != SHA256:
            raise ValueError('Unexpected MMS model checksum')
    torch.set_num_threads(4)
    tokenizer = VitsTokenizer.from_pretrained(args.model, local_files_only=True)
    batch = phrases(args.files, tokenizer.get_vocab())
    model = VitsModel.from_pretrained(args.model, local_files_only=True, use_safetensors=True).eval()
    index = json.loads(INDEX.read_text())
    (PUBLIC / 'speech').mkdir(exist_ok=True)
    count = 0
    for name, spoken in batch.items():
        clip = 'speech/' + hashlib.sha256(spoken.encode()).hexdigest()[:16] + '.mp3'
        if args.force or not (PUBLIC / clip).exists():
            render(model, tokenizer, spoken, PUBLIC / clip)
            count += 1
        index[name] = clip
    INDEX.write_text(json.dumps(index, ensure_ascii=False, indent=2, sort_keys=True) + '\n')
    print(f'{count} MP3s generated; {len(index)} phrases indexed')


if __name__ == '__main__':
    main()
