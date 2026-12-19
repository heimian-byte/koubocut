#!/usr/bin/env python3
"""
koubocut 本地词级语音转写脚本（基于 faster-whisper，支持纯 .mp4/.mov 零稿件输入）
输出精确到毫秒的 transcript.json（含分句与词级时间戳）及标准 .srt 字幕文件。

Usage:
  python scripts/transcribe_words.py \
    --video ./work/public/media/source.mp4 \
    --out ./work/src/config/transcript.json \
    --model small
"""
import argparse
import json
import os
import subprocess
import tempfile
import wave
import numpy as np
from faster_whisper import WhisperModel

DEFAULT_PROMPT = "以下是简体中文口播短视频内容，包含AI、Skill、Agent、Remotion等常见词汇。"


def fmt_srt_time(sec: float) -> str:
    ms = int(round(sec * 1000))
    h, rem = divmod(ms, 3600000)
    m, rem = divmod(rem, 60000)
    s, ms = divmod(rem, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def load_wav_float32(wav_path: str) -> np.ndarray:
    with wave.open(wav_path, "rb") as wf:
        raw = wf.readframes(wf.getnframes())
    return np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0


def transcribe(
    video_path: str,
    out_json: str,
    model_size: str = "small",
    language: str = "zh",
    device: str = "cpu",
    compute_type: str = "int8",
    initial_prompt: str = DEFAULT_PROMPT,
):
    with tempfile.TemporaryDirectory() as td:
        wav_path = os.path.join(td, "audio.wav")
        subprocess.run(
            ["ffmpeg", "-y", "-v", "error", "-i", video_path, "-vn", "-ac", "1", "-ar", "16000", wav_path],
            check=True,
        )
        audio_np = load_wav_float32(wav_path)
        model = WhisperModel(model_size, device=device, compute_type=compute_type)
        segments_iter, info = model.transcribe(
            audio_np,
            language=language,
            word_timestamps=True,
            vad_filter=True,
            initial_prompt=initial_prompt,
        )

        segments = []
        srt_lines = []
        for idx, seg in enumerate(segments_iter, start=1):
            words = [
                {"word": w.word.strip(), "start": round(w.start, 3), "end": round(w.end, 3)}
                for w in (seg.words or [])
                if w.word.strip()
            ]
            text = seg.text.strip()
            segments.append({
                "id": idx,
                "start": round(seg.start, 3),
                "end": round(seg.end, 3),
                "text": text,
                "words": words,
            })
            srt_lines.append(f"{idx}\n{fmt_srt_time(seg.start)} --> {fmt_srt_time(seg.end)}\n{text}\n")

        os.makedirs(os.path.dirname(os.path.abspath(out_json)), exist_ok=True)
        with open(out_json, "w", encoding="utf-8") as f:
            json.dump(
                {"duration": round(info.duration, 3), "language": info.language, "segments": segments},
                f,
                ensure_ascii=False,
                indent=2,
            )

        srt_path = os.path.splitext(out_json)[0] + ".srt"
        with open(srt_path, "w", encoding="utf-8") as f:
            f.write("\n".join(srt_lines))

        print(f"Transcribed {len(segments)} segments ({info.duration:.1f}s) -> {out_json} & {srt_path}")


if __name__ == "__main__":
    p = argparse.ArgumentParser(description="koubocut word-level speech transcription via faster-whisper")
    p.add_argument("--video", required=True, help="Input video or audio file path")
    p.add_argument("--out", required=True, help="Output transcript.json path (also writes .srt alongside)")
    p.add_argument("--model", default="small", help="Whisper model size (default: small)")
    p.add_argument("--language", default="zh", help="Language code (default: zh)")
    p.add_argument("--device", default="cpu", help="Inference device: cpu / cuda / auto (default: cpu)")
    p.add_argument("--compute-type", default="int8", help="CTranslate2 compute type (default: int8)")
    p.add_argument("--prompt", default=DEFAULT_PROMPT, help="Optional initial_prompt for domain terms")
    args = p.parse_args()
    transcribe(
        args.video,
        args.out,
        model_size=args.model,
        language=args.language,
        device=args.device,
        compute_type=args.compute_type,
        initial_prompt=args.prompt,
    )
