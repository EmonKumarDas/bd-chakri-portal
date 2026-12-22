#!/usr/bin/env python3
"""
One-time OAuth2 helper to obtain a YouTube Refresh Token for @BDChakriPortal2026.
Starts a local callback server on http://localhost:8765 and saves credentials to
a local gitignored file (or prints them for GitHub Secrets).
"""
import json
import os
import sys
from google_auth_oauthlib.flow import InstalledAppFlow

SCOPES = [
    "https://www.googleapis.com/auth/youtube.upload",
    "https://www.googleapis.com/auth/youtube",
    "https://www.googleapis.com/auth/youtube.force-ssl",
]


def main():
    if len(sys.argv) < 2:
        print("Usage: python scripts/youtube/get-refresh-token.py <client_secret.json> [--no-browser] [out_json]")
        sys.exit(1)

    secret_path = sys.argv[1]
    open_browser = "--no-browser" not in sys.argv
    out_json = None
    for arg in sys.argv[2:]:
        if arg != "--no-browser":
            out_json = arg

    flow = InstalledAppFlow.from_client_secrets_file(secret_path, SCOPES)
    creds = flow.run_local_server(
        port=8765,
        prompt="select_account consent",
        access_type="offline",
        open_browser=open_browser,
    )
    data = {
        "client_id": creds.client_id,
        "client_secret": creds.client_secret,
        "refresh_token": creds.refresh_token,
    }
    if out_json:
        with open(out_json, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2)
        print(f"SAVED_TOKEN_FILE:{os.path.abspath(out_json)}", flush=True)
    else:
        print("OAUTH_COMPLETE", flush=True)


if __name__ == "__main__":
    main()
