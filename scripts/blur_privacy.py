#!/usr/bin/env python3
"""
koubocut Pixel-Level Two-Pass Gaussian Privacy Redaction Tool.

Enforces Hard Redline #2:
  Any real screenshot (chats, job apps, dashboards, filenames) MUST have company names/logos,
  personal/other real names, contact info, salaries, and sensitive filenames irreversibly blurred
  via two-pass Gaussian blur + subtle frosted tint before entering Remotion.

Single-image usage:
  python scripts/blur_privacy.py \
    --input ./raw/chat.png \
    --output ./work/public/media/shots/shot01_clean.png \
    --boxes "0.32,0.055,0.68,0.105;0.13,0.812,0.56,0.842"

Batch JSON config usage:
  python scripts/blur_privacy.py --config ./redact_plan.json
  # JSON format:
  # [
  #   {
  #     "input": "./raw/shot01.png",
  #     "output": "./work/public/media/shots/shot01_clean.png",
  #     "boxes": [[0.32, 0.055, 0.68, 0.105], [0.13, 0.812, 0.56, 0.842]]
  #   }
  # ]
"""
import argparse
import json
from pathlib import Path
from typing import Iterable, Sequence, Tuple

from PIL import Image, ImageDraw, ImageFilter


def blur_regions(
    img: Image.Image,
    norm_boxes: Iterable[Sequence[float]],
    radius1: float = 14.0,
    radius2: float = 10.0,
) -> Image.Image:
    """Apply irreversible two-pass Gaussian blur + subtle frosted veil to normalized [x1, y1, x2, y2] boxes."""
    w, h = img.size
    out = img.copy().convert("RGBA")
    for box in norm_boxes:
        x1, y1, x2, y2 = box
        px1 = max(0, int(round(x1 * w)))
        py1 = max(0, int(round(y1 * h)))
        px2 = min(w, int(round(x2 * w)))
        py2 = min(h, int(round(y2 * h)))
        if px2 <= px1 or py2 <= py1:
            continue
        crop = out.crop((px1, py1, px2, py2)).filter(ImageFilter.GaussianBlur(radius=radius1))
        crop = crop.filter(ImageFilter.GaussianBlur(radius=radius2))
        overlay = Image.new("RGBA", crop.size, (32, 34, 38, 120))
        blended = Image.alpha_composite(crop, overlay)

        mask = Image.new("L", crop.size, 0)
        draw = ImageDraw.Draw(mask)
        r = min(10, crop.size[0] // 4, crop.size[1] // 4)
        draw.rounded_rectangle([0, 0, crop.size[0] - 1, crop.size[1] - 1], radius=r, fill=255)
        out.paste(blended, (px1, py1), mask)
    return out.convert("RGB")


def parse_boxes_arg(spec: str) -> list[Tuple[float, float, float, float]]:
    boxes = []
    for item in [x.strip() for x in spec.split(";") if x.strip()]:
        vals = [float(v.strip()) for v in item.split(",")]
        if len(vals) != 4:
            raise ValueError(f"Expected 4 normalized coords x1,y1,x2,y2; got: {item}")
        boxes.append((vals[0], vals[1], vals[2], vals[3]))
    return boxes


def process_one(in_path: Path, out_path: Path, boxes: Sequence[Sequence[float]]):
    out_path.parent.mkdir(parents=True, exist_ok=True)
    img = Image.open(in_path)
    clean = blur_regions(img, boxes)
    clean.save(out_path, quality=95)
    print(f"Redacted {len(boxes)} region(s): {in_path} -> {out_path}")


def main():
    parser = argparse.ArgumentParser(description="koubocut two-pass Gaussian privacy redaction tool")
    parser.add_argument("--input", help="Input screenshot path")
    parser.add_argument("--output", help="Output redacted image path")
    parser.add_argument("--boxes", help="Semicolon-separated normalized boxes: 'x1,y1,x2,y2;x1,y1,x2,y2'")
    parser.add_argument("--config", help="Optional JSON batch config path")
    args = parser.parse_args()

    if args.config:
        items = json.loads(Path(args.config).read_text(encoding="utf-8"))
        for entry in items:
            process_one(Path(entry["input"]), Path(entry["output"]), entry["boxes"])
    elif args.input and args.output and args.boxes:
        process_one(Path(args.input), Path(args.output), parse_boxes_arg(args.boxes))
    else:
        parser.error("Provide either --config <json> OR (--input, --output, --boxes).")


if __name__ == "__main__":
    main()
