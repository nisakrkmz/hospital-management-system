"""
Generate a narrated Cypress video using ElevenLabs streaming TTS and ffmpeg muxing.

Usage example:
    ELEVENLABS_API_KEY=... python voiceover_elevenlabs.py ^
        --video ../cypress/videos/frontend_endurance.cy.js.mp4 ^
        --text "Login oldu, dashboard yüklendi ve hasta/doktor akışları tamamlandı." ^
        --out narrated_run.mp4
"""

import argparse
import os
import subprocess
import sys
import tempfile
from pathlib import Path

import requests

DEFAULT_VOICE_ID = "krLzmW3By9JzaVy294Ux"


def synthesize_to_mp3(text: str, voice_id: str, api_key: str, target: Path) -> None:
    url = f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}/stream"
    headers = {
        "xi-api-key": api_key,
        "Accept": "audio/mpeg",
    }
    payload = {
        "text": text,
        "model_id": "eleven_turbo_v2",
        "voice_settings": {
            "stability": 0.5,
            "similarity_boost": 0.75,
        },
    }

    with requests.post(url, json=payload, headers=headers, stream=True, timeout=60) as resp:
        resp.raise_for_status()
        with open(target, "wb") as fh:
            for chunk in resp.iter_content(chunk_size=4096):
                if chunk:
                    fh.write(chunk)


def find_ffmpeg() -> str:
    """Return an ffmpeg executable path, preferring system PATH then bundled ffmpeg-static."""
    from shutil import which

    exe = which("ffmpeg")
    if exe:
        return exe

    bundled = (Path(__file__).resolve().parent.parent / "node_modules" / "ffmpeg-static" / "ffmpeg.exe")
    if bundled.exists():
        return str(bundled)

    raise FileNotFoundError("ffmpeg not found in PATH and bundled ffmpeg-static was missing.")


def mux_audio(video: Path, audio: Path, out: Path) -> None:
    # Pad audio if it is shorter than the video; cut if longer.
    ffmpeg_bin = find_ffmpeg()
    cmd = [
        ffmpeg_bin,
        "-y",
        "-i",
        str(video),
        "-i",
        str(audio),
        "-filter_complex",
        "[1:a]apad=pad_dur=2[aud]",
        "-map",
        "0:v",
        "-map",
        "[aud]",
        "-c:v",
        "copy",
        "-c:a",
        "aac",
        "-shortest",
        str(out),
    ]
    subprocess.run(cmd, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)


def main() -> int:
    parser = argparse.ArgumentParser(description="Add ElevenLabs voiceover to a Cypress video.")
    parser.add_argument("--video", required=True, help="Path to Cypress video (e.g. cypress/videos/...mp4)")
    parser.add_argument("--text", required=True, help="Narration text to synthesize")
    parser.add_argument("--out", default="narrated.mp4", help="Output video path (default: narrated.mp4)")
    parser.add_argument("--voice-id", default=DEFAULT_VOICE_ID, help="ElevenLabs voice ID to use")
    args = parser.parse_args()

    api_key = os.environ.get("ELEVENLABS_API_KEY")
    if not api_key:
        print("ELEVENLABS_API_KEY env var is required", file=sys.stderr)
        return 1

    video_path = Path(args.video).expanduser().resolve()
    if not video_path.exists():
        print(f"Video not found: {video_path}", file=sys.stderr)
        return 1

    out_path = Path(args.out).expanduser().resolve()

    with tempfile.TemporaryDirectory() as tmpdir:
        audio_path = Path(tmpdir) / "voice.mp3"
        print("Synthesizing narration via ElevenLabs streaming...")
        synthesize_to_mp3(args.text, args.voice_id, api_key, audio_path)

        print("Muxing audio with video via ffmpeg...")
        mux_audio(video_path, audio_path, out_path)

    print(f"Done. Output: {out_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
