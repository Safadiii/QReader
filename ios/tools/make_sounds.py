#!/usr/bin/env python3
"""Writes Shared/Sounds/<name>.caf: the same four rings as web/lib/ringer.ts.

iOS plays a notification sound for at most 30 seconds, so each file repeats the
phrase for just under that. Run from anywhere: python3 ios/tools/make_sounds.py
"""
import array, math, pathlib, subprocess, tempfile, wave

RATE, PHRASE, REPEATS = 22050, 2.6, 11  # 28.6 s

def note(start, length, freqs, decay, tremolo=0):
    return (start, length, freqs, decay, tremolo)

SOUNDS = {
    "pager": [note(s, .42, [(1318.5, .5), (1760, .35), (2637, .15)], 5, 22) for s in (0, .5)],
    "marimba": [note(i * .19, .5, [(f, .75), (f * 4, .18), (f * 10, .05)], 9)
                for i, f in enumerate((523.25, 659.25, 783.99, 1046.5))],
    "crystal": [note(i * .26, 1.1, [(f, .55), (f * 1.003, .3), (f * 2.76, .12)], 3.2)
                for i, f in enumerate((2093, 2637, 3136))],
    "classic": [note(s, .5, [(440, .5), (480, .5)], .6, 20) for s in (0, .62)],
}

def phrase(notes):
    out = array.array("h")
    for i in range(int(RATE * PHRASE)):
        t, v = i / RATE, 0.0
        for start, length, freqs, decay, tremolo in notes:
            bt = t - start
            if bt < 0 or bt > length:
                continue
            attack, release = min(1, bt / .008), min(1, (length - bt) / .02)
            wobble = .75 + .25 * math.sin(2 * math.pi * tremolo * bt) if tremolo else 1
            tone = sum(g * math.sin(2 * math.pi * f * bt) for f, g in freqs)
            v += attack * release * math.exp(-bt * decay) * wobble * tone
        out.append(int(max(-1, min(1, v * .85)) * 32767))
    return out

target = pathlib.Path(__file__).resolve().parent.parent / "Shared" / "Sounds"
for name, notes in SOUNDS.items():
    with tempfile.TemporaryDirectory() as tmp:
        wav = pathlib.Path(tmp) / "ring.wav"
        with wave.open(str(wav), "wb") as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE)
            w.writeframes(phrase(notes).tobytes() * REPEATS)
        subprocess.run(["afconvert", "-f", "caff", "-d", "ima4", str(wav), str(target / f"{name}.caf")], check=True)
