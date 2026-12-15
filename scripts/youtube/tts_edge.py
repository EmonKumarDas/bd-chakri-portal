#!/usr/bin/env python3
"""
Generates realistic Bangladeshi Bengali neural voiceover MP3 using Microsoft Edge Neural TTS
(bn-BD-NabanitaNeural / bn-BD-PradeepNeural) — natural intonation, zero robotic cadence.
"""
import asyncio
import sys
import edge_tts

async def synthesize(text: str, out_mp3: str, voice: str = "bn-BD-NabanitaNeural", rate: str = "+6%", pitch: str = "+2Hz"):
    communicate = edge_tts.Communicate(text=text, voice=voice, rate=rate, pitch=pitch)
    await communicate.save(out_mp3)

def main():
    if len(sys.argv) < 3:
        print("Usage: tts_edge.py <text_file> <output_mp3> [voice]", file=sys.stderr)
        sys.exit(1)
    text_file = sys.argv[1]
    out_mp3 = sys.argv[2]
    voice = sys.argv[3] if len(sys.argv) > 3 else "bn-BD-NabanitaNeural"
    with open(text_file, "r", encoding="utf-8") as f:
        text = f.read().strip()
    asyncio.run(synthesize(text, out_mp3, voice=voice))
    print(f"OK:{out_mp3}")

if __name__ == "__main__":
    main()
