#!/usr/bin/env python3
"""
Applies YouTube Channel Banner (2560x1440), Video Watermark, Country (BD), and Channel Keywords
automatically via official YouTube Data API v3.
"""
import json
import os
import sys
from google.oauth2.credentials import Credentials
from google.auth.transport.requests import Request
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload

SCOPES = ["https://www.googleapis.com/auth/youtube"]


def main():
    tok_path = sys.argv[1] if len(sys.argv) > 1 else r"C:\Users\emond\Downloads\yt-oauth-token.json"
    with open(tok_path, "r", encoding="utf-8") as f:
        t = json.load(f)

    creds = Credentials(
        token=None,
        refresh_token=t["refresh_token"],
        token_uri="https://oauth2.googleapis.com/token",
        client_id=t["client_id"],
        client_secret=t["client_secret"],
        scopes=SCOPES,
    )
    creds.refresh(Request())
    yt = build("youtube", "v3", credentials=creds)

    ch_resp = yt.channels().list(part="id,brandingSettings,snippet", mine=True).execute()
    items = ch_resp.get("items", [])
    if not items:
        raise RuntimeError("No YouTube channel found for authorized credentials.")
    ch = items[0]
    channel_id = ch["id"]
    print(f"📺 Connected to channel: {ch['snippet']['title']} ({channel_id})")

    # 1. Upload 2560x1440 Cover Banner
    banner_path = os.path.abspath("assets/youtube/channel-banner-2560x1440.png")
    if os.path.exists(banner_path):
        banner_res = yt.channelBanners().insert(
            media_body=MediaFileUpload(banner_path, mimetype="image/png")
        ).execute()
        banner_url = banner_res.get("url")
        print(f"🖼️ Uploaded banner image: {banner_url}")

        branding = ch.get("brandingSettings", {})
        branding.setdefault("image", {})["bannerExternalUrl"] = banner_url
        branding.setdefault("channel", {}).update({
            "country": "BD",
            "keywords": '"সরকারি চাকরি ২০২৬" "bd govt job circular" "চাকরির খবর" "bank job bd" "police job circular" "bd chakri portal"',
            "defaultLanguage": "bn",
        })
        yt.channels().update(
            part="brandingSettings",
            body={"id": channel_id, "brandingSettings": branding},
        ).execute()
        print("✅ Applied Channel Banner, Country (BD), and SEO Keywords!")

    # 2. Set Video Watermark (Bangladesh Government Seal)
    logo_path = os.path.abspath("frontend/public/icon-192.png")
    if os.path.exists(logo_path):
        try:
            yt.watermarks().set(
                channelId=channel_id,
                body={
                    "timing": {"type": "offsetFromStart", "offsetMs": 3000},
                    "position": {"type": "corner", "cornerPosition": "bottomRight"},
                },
                media_body=MediaFileUpload(logo_path, mimetype="image/png"),
            ).execute()
            print("✅ Applied Channel Video Watermark!")
        except Exception as exc:
            print(f"⚠️ Watermark note: {exc}")


if __name__ == "__main__":
    main()
