#!/usr/bin/env python3
"""Generate 3-tier restrained koubocut micro-SFX (16-bit 44.1kHz mono WAV)."""
import argparse
import wave
from pathlib import Path

import numpy as np
from scipy.signal import butter, sosfilt

REPO_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_OUT_DIR = REPO_ROOT / "resources" / "sfx"
SR = 44100


def save_wav(path: Path, samples: np.ndarray):
    peak = np.max(np.abs(samples)) + 1e-9
    norm = np.clip(samples / peak * 0.82, -1.0, 1.0)
    pcm = (norm * 32767.0).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def make_soft_whoosh(out_dir: Path):
    """Tier 1: Ultra-soft low-frequency air transition (0.36s) for portrait <-> canvas shrink-drop."""
    dur = 0.36
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    rng = np.random.default_rng(42)
    noise = rng.normal(0, 1.0, n)

    env = np.sin(np.pi * np.power(t / dur, 0.72)) ** 1.6
    sos_low = butter(3, [120, 420], btype="bandpass", fs=SR, output="sos")
    sos_mid = butter(3, [380, 950], btype="bandpass", fs=SR, output="sos")
    low_band = sosfilt(sos_low, noise)
    mid_band = sosfilt(sos_mid, noise)
    mid_env = np.exp(-((t - 0.14) / 0.075) ** 2)

    freq = 105.0 - 45.0 * (t / dur)
    phase = 2 * np.pi * np.cumsum(freq) / SR
    sub = np.sin(phase) * np.exp(-t * 9.5) * 0.22

    sig = (low_band * 0.85 + mid_band * 0.38 * mid_env) * env + sub
    save_wav(out_dir / "whoosh_transition.wav", sig)


def make_paper_click(out_dir: Path):
    """Tier 2: Crisp, organic paper-brush / light click (0.14s) for cards, doodle box, shoulder chip."""
    dur = 0.14
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    rng = np.random.default_rng(108)
    noise = rng.normal(0, 1.0, n)

    click_env = np.exp(-t * 58.0)
    tone = (
        np.sin(2 * np.pi * 1150 * t * np.exp(-t * 6.0)) * 0.55
        + np.sin(2 * np.pi * 520 * t) * 0.45
    ) * click_env

    sos_brush = butter(3, [1400, 4200], btype="bandpass", fs=SR, output="sos")
    brush = sosfilt(sos_brush, noise) * np.exp(-((t - 0.018) / 0.022) ** 2) * 0.35

    sig = tone + brush
    save_wav(out_dir / "click_card.wav", sig)


def make_accent_tone(out_dir: Path):
    """Tier 3: Warm restrained marimba/felt-piano micro-ping (0.28s) for chapter/punchline anchor."""
    dur = 0.28
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    env = (1.0 - np.exp(-t * 220.0)) * np.exp(-t * 14.5)
    sig = (
        np.sin(2 * np.pi * 587.33 * t) * 0.72
        + np.sin(2 * np.pi * 880.0 * t) * 0.22 * np.exp(-t * 10.0)
        + np.sin(2 * np.pi * 293.66 * t) * 0.18
    ) * env
    save_wav(out_dir / "tone_accent.wav", sig)


def main():
    parser = argparse.ArgumentParser(description="Generate koubocut 3-tier restrained micro-SFX")
    parser.add_argument("--out-dir", default=str(DEFAULT_OUT_DIR), help="Output directory for .wav files")
    args = parser.parse_args()

    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    make_soft_whoosh(out_dir)
    make_paper_click(out_dir)
    make_accent_tone(out_dir)
    print(f"Generated 3 koubocut micro-SFX files in {out_dir}")


if __name__ == "__main__":
    main()
