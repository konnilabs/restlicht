"""Rebuild the CC0 loops on macOS. No Python dependencies. See docs/AUDIO.md."""
from array import array
import hashlib
import math
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import wave

HZ = 24000
PREFIX = 881000
TARGET = Path(__file__).resolve().parents[2] / "public" / "audio"

# Public HQ preview, checksum of the portion used, start, duration, crossfade,
# low-pass cut-off, target RMS. The two spot effects keep their natural tails.
CLIPS = {
    "office": ("537769_3287894", "1bd0f1cdc94ffefe2fa879fb34d6c3bc70598093f4bf44ec84f945438ad5a1bc",
               1.0, 9.5, 1.5, 1450, 0.065),
    "airport": ("705421_2250422", "9e40e86b7eab807e76dda97901c835b4027710270b0d9f519e01e62758213ac7",
                1.5, 11, 1.5, 2900, 0.077),
    "tunnels": ("440123_623488", "81a7b63402f0c6561c897bd93fb2e383c29b2daa374c0d2658f262ea4feed890",
                4, 16, 1.6, 1850, 0.094),
    "drops": ("547253_11512256", "e404739af2b3e781240db9db5f66c64751d30aa69c9418f4a3989085d880c4a6",
              0.02, 13.35, 0, 4350, 0.028),
    "steps": ("371014_4541240", "e621aef7eb1560a055c579a4c0fd48fb5ace24d9c1f9df97cb930fd9547349b5",
              13.15, 5.95, 0, 1450, 0.098),
}


def fetch(key, checksum):
    if len(sys.argv) > 1:
        with (Path(sys.argv[1]) / (key.split("_")[0] + ".mp3")).open("rb") as f:
            data = f.read(PREFIX)
    else:
        url = f"https://cdn.freesound.org/previews/{key[:3]}/{key}-hq.mp3"
        data = subprocess.check_output(["curl", "-fsS", "--max-time", "90", "--range",
                                       f"0-{PREFIX - 1}", url])[:PREFIX]
    if hashlib.sha256(data).hexdigest() != checksum:
        raise ValueError(f"{key} hat sich geändert. Quelle und CC0 vor Übernahme neu prüfen.")
    return data


def filter_band(samples, cutoff):
    low = dc = 0
    alpha = 1 - math.exp(-2 * math.pi * cutoff / HZ)
    baseline = 1 - math.exp(-2 * math.pi * 24 / HZ)
    for i, sample in enumerate(samples):
        dc += (sample - dc) * baseline
        low += (sample - dc - low) * alpha
        samples[i] = low


def crossfade(samples, overlap):
    # Crossfade the tail into the head in place. Correct for correlated material
    # so a steady fluorescent hum doesn't dip or swell at the loop point.
    head, tail = samples[:overlap], samples[-overlap:]
    total = sum(x*x + y*y for x, y in zip(head, tail))
    corr = max(-0.75, 2 * sum(x*y for x, y in zip(head, tail)) / total)
    for i in range(overlap):
        phase = i / (overlap - 1) * math.pi / 2
        a, b = math.sin(phase), math.cos(phase)
        samples[i] = (head[i] * a + tail[i] * b) / math.sqrt(1 + 2 * a * b * corr)
    del samples[-overlap:]


def build(folder, name, key, checksum, start, duration, fade, cutoff, rms):
    mp3 = folder / f"{name}.mp3"
    wav = folder / f"{name}.wav"
    mp3.write_bytes(fetch(key, checksum))
    subprocess.run(["afconvert", "-f", "WAVE", "-d", f"LEI16@{HZ}", mp3, wav], check=True)
    size, overlap = round(duration * HZ), round(fade * HZ)
    with wave.open(str(wav), "rb") as reader:
        reader.setpos(round(start * HZ))
        raw = array("h", reader.readframes(size + overlap))
        if reader.getnchannels() != 2 or len(raw) != 2 * (size + overlap):
            raise ValueError(f"Unvollständige Stereodatei {key}")
    channels = [array("f", raw[c::2]) for c in range(2)]
    if not fade:
        channels = [array("f", ((l + r) / 2 for l, r in zip(*channels)))]
    for samples in channels:
        filter_band(samples, cutoff)
        if fade:
            crossfade(samples, overlap)
        else:
            for i in range(size):
                samples[i] *= min(1, i / (0.08 * HZ), (size - i - 1) / (0.8 * HZ))
    peak = max(abs(x) for channel in channels for x in channel)
    power = sum(x*x for channel in channels for x in channel) / (size * len(channels))
    factor = min(0.90 / peak, rms / math.sqrt(power)) * 32767
    pcm = array("h", (round(x * factor) for frame in zip(*channels) for x in frame))
    with wave.open(str(wav), "wb") as writer:
        writer.setparams((len(channels), 2, HZ, size, "NONE", ""))
        writer.writeframes(pcm.tobytes())
    flac = folder / f"{name}.flac"
    subprocess.run(["afconvert", "-f", "flac", "-d", "flac", wav, flac], check=True)
    print(f"{flac.name}: {duration} s, {flac.stat().st_size} Bytes")
    return flac


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as folder:
        outputs = [build(Path(folder), name, *settings) for name, settings in CLIPS.items()]
        if sum(path.stat().st_size for path in outputs) > 4_000_000:
            raise ValueError("Audiobudget der PWA überschritten")
        TARGET.mkdir(parents=True, exist_ok=True)
        for path in outputs:
            shutil.copyfile(path, TARGET / path.name)
