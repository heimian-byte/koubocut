#!/usr/bin/env python3
"""
koubocut 4-Stage Curly-Hair Anti-Flicker RVM + v2 Locked Thick Doodle Stroke Pipeline.

Features:
  1) Recurrent RVM (Robust Video Matting) ONNX inference ONLY on canvas-mode intervals (+0.6s buffer)
  2) 3-frame temporal alpha smoothing + stray-hair halo suppression + edge color decontamination
  3) Dual-layer independent masks:
     - fg_<id>.webm: fine curly-hair RGBA foreground
     - stroke_<id>.webm: v2 locked bold hand-drawn doodle contour (~23px @ 1080p) + orbiting sketchy
       chalk echo line with gentle 6-frame stop-motion boil (shape & thickness locked; color driven
       by --stroke-color from theme.json)
  4) --regen-strokes-only mode: re-color/regenerate stroke_<id>.webm from existing fg_<id>.webm in seconds.

Usage:
  python scripts/matte_rvm.py \
    --video ./work/public/media/source.mp4 \
    --out-dir ./work/public/media/mattes \
    --segments "seg1:198:366,seg2:540:790" \
    --stroke-color "#FAF6F0"
"""
import argparse
import os
import subprocess
import sys
from pathlib import Path
from typing import List, Tuple

import numpy as np
from scipy.ndimage import (
    binary_closing,
    binary_fill_holes,
    distance_transform_edt,
    gaussian_filter,
)

REPO_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_MODEL = REPO_ROOT / "models" / "rvm_mobilenetv3_fp32.onnx"


def parse_hex_rgb(hex_color: str) -> np.ndarray:
    s = hex_color.strip().lstrip("#")
    if len(s) != 6:
        raise ValueError(f"Expected 6-digit hex color (e.g. #FAF6F0), got: {hex_color}")
    return np.array([int(s[0:2], 16), int(s[2:4], 16), int(s[4:6], 16)], dtype=np.float32)


def parse_segments(spec: str, regen_only: bool) -> List[Tuple[str, int, int]]:
    result = []
    for item in [x.strip() for x in spec.split(",") if x.strip()]:
        parts = item.split(":")
        if regen_only and len(parts) == 1:
            result.append((parts[0], 0, 0))
        elif len(parts) == 3:
            result.append((parts[0], int(parts[1]), int(parts[2])))
        else:
            raise ValueError(
                f"Invalid segment spec '{item}'. Use 'id:startFrame:endFrame' "
                "(or 'id' when --regen-strokes-only is set)."
            )
    return result


def decode_segment_frames(
    src_video: str, start_frame: int, end_frame: int, fps: int, proc_w: int, proc_h: int
) -> np.ndarray:
    start_sec = start_frame / float(fps)
    num_frames = end_frame - start_frame
    cmd = [
        "ffmpeg", "-y", "-v", "error",
        "-ss", f"{start_sec:.4f}",
        "-i", src_video,
        "-frames:v", str(num_frames),
        "-vf", f"scale={proc_w}:{proc_h}:flags=lanczos",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "pipe:1",
    ]
    raw = subprocess.check_output(cmd)
    actual = len(raw) // (proc_w * proc_h * 3)
    frames = np.frombuffer(raw[: actual * proc_w * proc_h * 3], dtype=np.uint8)
    return frames.reshape((actual, proc_h, proc_w, 3))


def decode_fg_alpha(webm_path: str, proc_w: int, proc_h: int) -> np.ndarray:
    cmd = [
        "ffmpeg", "-y", "-v", "error",
        "-c:v", "libvpx-vp9",
        "-i", webm_path,
        "-vf", f"scale={proc_w}:{proc_h}:flags=bilinear",
        "-f", "rawvideo", "-pix_fmt", "rgba", "pipe:1",
    ]
    raw = subprocess.check_output(cmd)
    n = len(raw) // (proc_w * proc_h * 4)
    arr = np.frombuffer(raw[: n * proc_w * proc_h * 4], dtype=np.uint8)
    arr = arr.reshape((n, proc_h, proc_w, 4))
    return arr[..., 3].astype(np.float32) / 255.0


def run_rvm_sequence(sess, frames_rgb: np.ndarray):
    """Run recurrent RVM across consecutive frames, preserving r1..r4 memory."""
    rec = [np.zeros((1, 1, 1, 1), dtype=np.float32) for _ in range(4)]
    dsr = np.array([0.5], dtype=np.float32)

    alphas = []
    fgrs = []
    for i in range(len(frames_rgb)):
        src = frames_rgb[i].astype(np.float32) / 255.0
        src = np.transpose(src, (2, 0, 1))[None, ...]
        fgr, pha, rec[0], rec[1], rec[2], rec[3] = sess.run(
            ["fgr", "pha", "r1o", "r2o", "r3o", "r4o"],
            {
                "src": src,
                "r1i": rec[0],
                "r2i": rec[1],
                "r3i": rec[2],
                "r4i": rec[3],
                "downsample_ratio": dsr,
            },
        )
        alphas.append(pha[0, 0])
        fgr_img = np.clip(np.transpose(fgr[0], (1, 2, 0)) * 255.0, 0, 255).astype(np.uint8)
        fgrs.append(fgr_img)
    return np.stack(alphas, axis=0), np.stack(fgrs, axis=0)


def smooth_alpha_temporal(alphas: np.ndarray) -> np.ndarray:
    """3-frame temporal smoothing + stray-hair halo suppression."""
    n = len(alphas)
    out = np.empty_like(alphas)
    for i in range(n):
        prev_a = alphas[max(0, i - 1)]
        curr_a = alphas[i]
        next_a = alphas[min(n - 1, i + 1)]
        blended = 0.20 * prev_a + 0.60 * curr_a + 0.20 * next_a
        blended = np.clip((blended - 0.06) / 0.88, 0.0, 1.0)
        out[i] = blended
    return out


def build_v2_doodle_stroke_frames(
    alphas: np.ndarray, stroke_rgb: np.ndarray, echo_rgb: np.ndarray
) -> np.ndarray:
    """
    v2 Locked Thick Hand-Drawn Doodle Contour Generator:
      - 5-frame temporal average for rock-steady outer contour
      - Bold organic hand-cut border (~11.2px @ 540p = ~22-23px @ 1080p)
      - Secondary sketchy hand-drawn doodle pen echo line orbiting outside (r_echo = 16.4px @ 540p)
      - Gentle 6-frame stop-motion hand-drawn boil (zero jitter)
    """
    n, proc_h, proc_w = alphas.shape
    yy, xx = np.mgrid[0:proc_h, 0:proc_w]
    ang = np.arctan2(yy - proc_h * 0.45, xx - proc_w * 0.50)

    struct = np.ones((11, 11), dtype=bool)
    out = np.zeros((n, proc_h, proc_w, 4), dtype=np.uint8)

    for i in range(n):
        idx = [max(0, min(n - 1, i + k)) for k in (-2, -1, 0, 1, 2)]
        weights = [0.12, 0.22, 0.32, 0.22, 0.12]
        a_temp = sum(w * alphas[j] for w, j in zip(weights, idx))

        blurred = gaussian_filter(a_temp, sigma=7.0)
        closed = binary_closing(blurred > 0.36, structure=struct)
        closed = binary_fill_holes(closed)
        soft_sil = gaussian_filter(closed.astype(np.float32), sigma=5.0) > 0.48
        dist = distance_transform_edt(~soft_sil)

        boil_step = i // 6
        phase1 = (boil_step * 1.15) % (2 * np.pi)
        phase2 = (boil_step * 0.73) % (2 * np.pi)

        wobble_main = (
            1.45 * np.sin(ang * 5.0 + phase1)
            + 0.95 * np.cos(ang * 9.0 - phase2)
            + 0.55 * np.sin(ang * 15.0 + phase1 * 0.5)
        )
        r_main = 11.2 + wobble_main
        feather = 1.5
        main_plate = np.clip((r_main + feather - dist) / (2.0 * feather), 0.0, 1.0)

        wobble_echo = (
            2.1 * np.sin(ang * 4.0 - phase2)
            + 1.3 * np.cos(ang * 7.0 + phase1)
        )
        r_echo = 16.4 + wobble_echo
        echo_band = np.clip(1.0 - np.abs(dist - r_echo) / 1.65, 0.0, 1.0)
        pressure = np.clip(0.55 + 0.55 * np.sin(ang * 6.0 + 0.8 + phase2 * 0.4), 0.0, 1.0)
        echo_alpha = echo_band * pressure * 0.72

        total_alpha = np.clip(np.maximum(main_plate, echo_alpha), 0.0, 1.0)
        rgb = np.where((main_plate >= echo_alpha)[..., None], stroke_rgb, echo_rgb)
        out[i, ..., :3] = np.clip(rgb, 0, 255).astype(np.uint8)
        out[i, ..., 3] = np.clip(total_alpha * 255.0, 0, 255).astype(np.uint8)

    return out


def encode_rgba_webm(
    rgba_frames: np.ndarray, out_path: str, fps: int, proc_w: int, proc_h: int, out_w: int, out_h: int
):
    cmd = [
        "ffmpeg", "-y", "-v", "error",
        "-f", "rawvideo", "-pix_fmt", "rgba",
        "-s", f"{proc_w}x{proc_h}", "-r", str(fps),
        "-i", "pipe:0",
        "-vf", f"scale={out_w}:{out_h}:flags=lanczos",
        "-c:v", "libvpx-vp9", "-pix_fmt", "yuva420p",
        "-b:v", "0", "-crf", "24", "-deadline", "realtime", "-cpu-used", "5",
        "-auto-alt-ref", "0",
        out_path,
    ]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    assert proc.stdin is not None
    for i in range(len(rgba_frames)):
        proc.stdin.write(rgba_frames[i].tobytes())
    proc.stdin.close()
    ret = proc.wait()
    if ret != 0:
        raise RuntimeError(f"ffmpeg VP9 encode failed (code {ret}) for {out_path}")


def main():
    parser = argparse.ArgumentParser(description="koubocut RVM curly-hair matting + v2 doodle stroke pipeline")
    parser.add_argument("--video", help="Source talking-head MP4 (required unless --regen-strokes-only)")
    parser.add_argument("--out-dir", required=True, help="Output directory for fg_<id>.webm and stroke_<id>.webm")
    parser.add_argument(
        "--segments",
        required=True,
        help="Comma-separated segments: 'seg1:198:366,seg2:540:790' (or 'seg1,seg2' with --regen-strokes-only)",
    )
    parser.add_argument("--model", default=str(DEFAULT_MODEL), help="Path to rvm_mobilenetv3_fp32.onnx")
    parser.add_argument("--stroke-color", default="#FAF6F0", help="Main doodle stroke hex color (from theme.json)")
    parser.add_argument("--echo-color", default=None, help="Optional outer chalk echo hex color (defaults to --stroke-color)")
    parser.add_argument("--fps", type=int, default=30)
    parser.add_argument("--width", type=int, default=1080)
    parser.add_argument("--height", type=int, default=1920)
    parser.add_argument("--proc-width", type=int, default=540)
    parser.add_argument("--proc-height", type=int, default=960)
    parser.add_argument(
        "--regen-strokes-only",
        action="store_true",
        help="Skip RVM inference and regenerate stroke_<id>.webm directly from existing fg_<id>.webm",
    )
    args = parser.parse_args()

    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    stroke_rgb = parse_hex_rgb(args.stroke_color)
    echo_rgb = parse_hex_rgb(args.echo_color) if args.echo_color else np.clip(stroke_rgb * 0.99, 0, 255)
    segments = parse_segments(args.segments, args.regen_strokes_only)

    sess = None
    if not args.regen_strokes_only:
        if not args.video or not os.path.exists(args.video):
            print(f"ERROR: --video not found: {args.video}", file=sys.stderr)
            sys.exit(1)
        if not os.path.exists(args.model):
            print(
                f"ERROR: RVM model missing at {args.model}. Run scripts/setup.ps1 or scripts/setup.sh first.",
                file=sys.stderr,
            )
            sys.exit(1)
        import onnxruntime as ort

        avail = ort.get_available_providers()
        providers = [p for p in ("CUDAExecutionProvider", "CoreMLExecutionProvider", "CPUExecutionProvider") if p in avail]
        sess = ort.InferenceSession(args.model, providers=providers or ["CPUExecutionProvider"])
        print(f"Loaded RVM ONNX model ({providers}): {args.model}")

    for seg_id, sf, ef in segments:
        fg_out = str(out_dir / f"fg_{seg_id}.webm")
        stroke_out = str(out_dir / f"stroke_{seg_id}.webm")

        if args.regen_strokes_only:
            if not os.path.exists(fg_out):
                print(f"ERROR: Missing existing foreground matte: {fg_out}", file=sys.stderr)
                sys.exit(1)
            print(f"[{seg_id}] Decoding existing alpha from {fg_out}...")
            alphas = decode_fg_alpha(fg_out, args.proc_width, args.proc_height)
        else:
            print(f"[{seg_id}] Decoding frames {sf}..{ef} ({ef - sf} frames)...")
            frames = decode_segment_frames(args.video, sf, ef, args.fps, args.proc_width, args.proc_height)
            print(f"[{seg_id}] Running recurrent RVM inference...")
            raw_alphas, fgrs = run_rvm_sequence(sess, frames)
            print(f"[{seg_id}] Temporal smoothing & edge color decontamination...")
            alphas = smooth_alpha_temporal(raw_alphas)

            edge_weight = (4.0 * alphas * (1.0 - alphas))[..., None]
            clean_rgb = np.clip(
                frames.astype(np.float32) * (1.0 - 0.65 * edge_weight)
                + fgrs.astype(np.float32) * (0.65 * edge_weight),
                0,
                255,
            ).astype(np.uint8)

            fg_rgba = np.concatenate([clean_rgb, (alphas * 255.0).astype(np.uint8)[..., None]], axis=-1)
            print(f"[{seg_id}] Encoding {fg_out}...")
            encode_rgba_webm(fg_rgba, fg_out, args.fps, args.proc_width, args.proc_height, args.width, args.height)

        print(f"[{seg_id}] Generating v2 thick doodle contour ({len(alphas)} frames, color={args.stroke_color})...")
        stroke_rgba = build_v2_doodle_stroke_frames(alphas, stroke_rgb, echo_rgb)
        print(f"[{seg_id}] Encoding {stroke_out}...")
        encode_rgba_webm(stroke_rgba, stroke_out, args.fps, args.proc_width, args.proc_height, args.width, args.height)
        print(f"[{seg_id}] Done!")


if __name__ == "__main__":
    main()
