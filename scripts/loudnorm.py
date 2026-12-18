#!/usr/bin/env python3
"""
koubocut Standard Audio Mastering Script:
  ffmpeg loudnorm=I=-14:TP=-1.5:LRA=11

Preserves the rendered H.264 video stream losslessly (-c:v copy) while normalizing audio
loudness to mainstream short-video platform standards (-14 LUFS / -1.5 dBTP / LRA 11).

Usage:
  python scripts/loudnorm.py --input ./out/render_raw.mp4 --output ./out/final.mp4
"""
import argparse
import json
import re
import subprocess
import sys
from pathlib import Path


TARGET_I = -14.0
TARGET_TP = -1.5
TARGET_LRA = 11.0


def run_two_pass(in_path: Path, out_path: Path):
    # Pass 1: Measure loudness statistics
    pass1_cmd = [
        "ffmpeg", "-y", "-i", str(in_path),
        "-af", f"loudnorm=I={TARGET_I}:TP={TARGET_TP}:LRA={TARGET_LRA}:print_format=json",
        "-f", "null", "-",
    ]
    res = subprocess.run(pass1_cmd, capture_output=True, text=True)
    if res.returncode != 0:
        print(res.stderr, file=sys.stderr)
        sys.exit(res.returncode)

    matches = re.findall(r"\{[^{}]*\"input_i\"[^{}]*\}", res.stderr, flags=re.S)
    if not matches:
        print("WARN: Could not parse loudnorm JSON stats; falling back to single-pass.", file=sys.stderr)
        run_single_pass(in_path, out_path)
        return

    stats = json.loads(matches[-1])
    af = (
        f"loudnorm=I={TARGET_I}:TP={TARGET_TP}:LRA={TARGET_LRA}"
        f":measured_I={stats['input_i']}"
        f":measured_TP={stats['input_tp']}"
        f":measured_LRA={stats['input_lra']}"
        f":measured_thresh={stats['input_thresh']}"
        f":offset={stats['target_offset']}"
        f":linear=true:print_format=summary"
    )
    pass2_cmd = [
        "ffmpeg", "-y", "-i", str(in_path),
        "-c:v", "copy",
        "-af", af,
        "-c:a", "aac", "-b:a", "192k",
        "-movflags", "+faststart",
        str(out_path),
    ]
    subprocess.run(pass2_cmd, check=True)
    print(f"Mastered (two-pass -14 LUFS): {out_path}")


def run_single_pass(in_path: Path, out_path: Path):
    cmd = [
        "ffmpeg", "-y", "-i", str(in_path),
        "-c:v", "copy",
        "-af", f"loudnorm=I={TARGET_I}:TP={TARGET_TP}:LRA={TARGET_LRA}",
        "-c:a", "aac", "-b:a", "192k",
        "-movflags", "+faststart",
        str(out_path),
    ]
    subprocess.run(cmd, check=True)
    print(f"Mastered (single-pass -14 LUFS): {out_path}")


def main():
    parser = argparse.ArgumentParser(description="koubocut ffmpeg loudnorm (-14 LUFS) audio mastering")
    parser.add_argument("--input", required=True, help="Rendered MP4 input path")
    parser.add_argument("--output", required=True, help="Mastered MP4 output path")
    parser.add_argument("--single-pass", action="store_true", help="Use faster single-pass loudnorm")
    args = parser.parse_args()

    in_path = Path(args.input)
    out_path = Path(args.output)
    if not in_path.exists():
        print(f"ERROR: Input file not found: {in_path}", file=sys.stderr)
        sys.exit(1)
    out_path.parent.mkdir(parents=True, exist_ok=True)

    if args.single_pass:
        run_single_pass(in_path, out_path)
    else:
        run_two_pass(in_path, out_path)


if __name__ == "__main__":
    main()
