#!/usr/bin/env python3
"""
One-time interactive helper to obtain a YouTube OAuth2 Refresh Token
for your Brand Channel (@BDChakriPortal2026).

Usage:
  1. Download OAuth Desktop client JSON from Google Cloud Console (YouTube Data API v3 enabled)
  2. Run: python scripts/youtube/get-refresh-token.py path/to/client_secret.json
  3. Sign in with braveprogr585@gmail.com and select "বিডি সরকারি চাকরি - BD Chakri Portal"
  4. Copy the printed YOUTUBE_CLIENT_ID, YOUTUBE_CLIENT_SECRET, YOUTUBE_REFRESH_TOKEN into GitHub Secrets!
"""
import sys
from google_auth_oauthlib.flow import InstalledAppFlow

SCOPES = ["https://www.googleapis.com/auth/youtube.upload"]


def main():
    if len(sys.argv) < 2:
        print("Usage: python scripts/youtube/get-refresh-token.py <client_secret.json>")
        sys.exit(1)

    flow = InstalledAppFlow.from_client_secrets_file(sys.argv[1], SCOPES)
    creds = flow.run_local_server(port=8765, prompt="consent", access_type="offline")
    print("\n=== Add these 3 secrets to GitHub Repository Settings -> Secrets -> Actions ===")
    print(f"YOUTUBE_CLIENT_ID     = {creds.client_id}")
    print(f"YOUTUBE_CLIENT_SECRET = {creds.client_secret}")
    print(f"YOUTUBE_REFRESH_TOKEN = {creds.refresh_token}")


if __name__ == "__main__":
    main()
