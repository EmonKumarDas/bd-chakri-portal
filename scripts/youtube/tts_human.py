#!/usr/bin/env python3
"""
Humanized Bangladeshi Bengali Voiceover Generator.

Primary Engine: Google Gemini 2.5 Flash Native Audio TTS (gemini-2.5-flash-preview-tts)
  - Produces genuinely expressive, warm, human-like Bangladeshi news-anchor speech
    with natural breathing, conversational pacing, and emotional emphasis (NOT robotic).
Fallback Engine: Microsoft Edge Neural TTS (bn-BD-NabanitaNeural / bn-BD-PradeepNeural)
  - Used only if GEMINI_API_KEY is missing or Gemini TTS quota is temporarily exceeded.
"""
import asyncio
import base64
import json
import os
import subprocess
import sys
import urllib.request
import urllib.error


def synthesize_gemini_tts(text: str, out_mp3: str, voice_name: str = "Kore") -> bool:
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        return False

    styled_prompt = (
        "Speak the following Bangladeshi Bengali job news Short in a crisp, energetic, "
        "engaging, completely natural human Dhaka presenter voice—like a top viral Bangladeshi "
        "tech/career YouTuber. Keep the pace lively and confident with natural emphasis on "
        "numbers and deadlines, no slow dragging, and never sound robotic:\n\n"
        f"{text}"
    )

    payload = {
        "contents": [{"parts": [{"text": styled_prompt}]}],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {
                "voiceConfig": {
                    "prebuiltVoiceConfig": {
                        "voiceName": voice_name
                    }
                }
            }
        }
    }

    url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent"
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "x-goog-api-key": api_key,
        },
        method="POST",
    )

    try:
        with urllib.request.urlopen(req, timeout=45) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        parts = data.get("candidates", [{}])[0].get("content", {}).get("parts", [])
        inline = None
        for p in parts:
            if "inlineData" in p and p["inlineData"].get("data"):
                inline = p["inlineData"]
                break
        if not inline:
            print("⚠️ Gemini TTS returned no audio payload; falling back.", file=sys.stderr)
            return False

        raw_audio = base64.b64decode(inline["data"])
        mime = (inline.get("mimeType") or "audio/L16;rate=24000").lower()
        pcm_path = out_mp3 + ".pcm"
        with open(pcm_path, "wb") as f:
            f.write(raw_audio)

        if "pcm" in mime or "l16" in mime:
            # Convert 24kHz signed 16-bit little-endian mono PCM -> clean 192k MP3 with subtle warmth
            subprocess.run(
                [
                    "ffmpeg", "-y",
                    "-f", "s16le", "-ar", "24000", "-ac", "1",
                    "-i", pcm_path,
                    "-af", "highpass=f=75,acompressor=threshold=-18dB:ratio=2.5:attack=10:release=120,loudnorm=I=-16:TP=-1.5:LRA=11",
                    "-c:a", "libmp3lame", "-b:a", "192k",
                    out_mp3,
                ],
                check=True,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
        else:
            subprocess.run(
                ["ffmpeg", "-y", "-i", pcm_path, "-c:a", "libmp3lame", "-b:a", "192k", out_mp3],
                check=True,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
        os.remove(pcm_path)
        print(f"OK_GEMINI:{voice_name}:{out_mp3}")
        return True
    except urllib.error.HTTPError as e:
        err_body = e.read().decode("utf-8", errors="ignore")[:300]
        print(f"⚠️ Gemini TTS HTTP {e.code}: {err_body}", file=sys.stderr)
        return False
    except Exception as e:
        print(f"⚠️ Gemini TTS error: {e}", file=sys.stderr)
        return False


async def synthesize_edge_fallback(text: str, out_mp3: str, voice: str = "bn-BD-NabanitaNeural"):
    import edge_tts
    communicate = edge_tts.Communicate(text=text, voice=voice, rate="+3%", pitch="+0Hz")
    await communicate.save(out_mp3)
    print(f"OK_EDGE:{voice}:{out_mp3}")


def main():
    if len(sys.argv) < 3:
        print("Usage: tts_human.py <text_file> <output_mp3> [gemini_voice]", file=sys.stderr)
        sys.exit(1)

    text_file = sys.argv[1]
    out_mp3 = sys.argv[2]
    gemini_voice = sys.argv[3] if len(sys.argv) > 3 else "Kore"

    with open(text_file, "r", encoding="utf-8") as f:
        text = f.read().strip()

    if synthesize_gemini_tts(text, out_mp3, voice_name=gemini_voice):
        return

    edge_voice = "bn-BD-NabanitaNeural" if gemini_voice in ("Kore", "Aoede") else "bn-BD-PradeepNeural"
    asyncio.run(synthesize_edge_fallback(text, out_mp3, voice=edge_voice))


if __name__ == "__main__":
    main()
