#!/usr/bin/env python3
"""
Official YouTube Data API v3 Auto-Uploader for Bangla Job Shorts.

Uses OAuth2 refresh token (YOUTUBE_CLIENT_ID, YOUTUBE_CLIENT_SECRET, YOUTUBE_REFRESH_TOKEN)
to upload public YouTube Shorts with SEO title, Bengali description, apply link, and tags.
"""
import json
import os
import sys
from google.oauth2.credentials import Credentials
from google.auth.transport.requests import Request
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload

SCOPES = ["https://www.googleapis.com/auth/youtube.upload"]


def mark_posted_in_firestore(slug: str, video_id: str):
    raw_sa = os.environ.get("FIREBASE_SERVICE_ACCOUNT", "").strip()
    if not raw_sa:
        return
    try:
        import subprocess
        js = f"""
        import {{ initializeApp, cert }} from 'firebase-admin/app';
        import {{ getFirestore }} from 'firebase-admin/firestore';
        initializeApp({{ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) }});
        const db = getFirestore();
        const ref = db.collection('meta').doc('youtube_posted');
        const snap = await ref.get();
        const slugs = snap.exists ? (snap.data()?.slugs || []) : [];
        if (!slugs.includes({json.dumps(slug)})) slugs.unshift({json.dumps(slug)});
        await ref.set({{ slugs: slugs.slice(0, 300), last_video_id: {json.dumps(video_id)}, updated_at: new Date().toISOString() }}, {{ merge: true }});
        """
        subprocess.run(["node", "--input-type=module", "-e", js], check=True)
        print(f"🔥 Recorded posted slug in Firestore: {slug}")
    except Exception as exc:
        print(f"⚠️ Could not record slug in Firestore: {exc}")


def main():
    if len(sys.argv) < 2:
        print("Usage: upload-youtube.py <metadata.json>", file=sys.stderr)
        sys.exit(1)

    with open(sys.argv[1], "r", encoding="utf-8") as f:
        meta = json.load(f)

    client_id = os.environ.get("YOUTUBE_CLIENT_ID", "").strip()
    client_secret = os.environ.get("YOUTUBE_CLIENT_SECRET", "").strip()
    refresh_token = os.environ.get("YOUTUBE_REFRESH_TOKEN", "").strip()

    if not (client_id and client_secret and refresh_token):
        print("⏭️ YouTube OAuth secrets not configured yet.")
        print("Set YOUTUBE_CLIENT_ID, YOUTUBE_CLIENT_SECRET, YOUTUBE_REFRESH_TOKEN in GitHub Secrets to enable live uploads.")
        print(f"Video generated & saved as artifact: {meta.get('video_path')}")
        return

    creds = Credentials(
        token=None,
        refresh_token=refresh_token,
        token_uri="https://oauth2.googleapis.com/token",
        client_id=client_id,
        client_secret=client_secret,
        scopes=SCOPES,
    )
    creds.refresh(Request())

    youtube = build("youtube", "v3", credentials=creds)

    body = {
        "snippet": {
            "title": meta["yt_title"][:100],
            "description": meta["yt_description"][:4900],
            "tags": meta.get("yt_tags", [])[:18],
            "categoryId": "27",  # Education
            "defaultLanguage": "bn",
            "defaultAudioLanguage": "bn",
        },
        "status": {
            "privacyStatus": os.environ.get("YOUTUBE_PRIVACY", "public"),
            "selfDeclaredMadeForKids": False,
        },
    }

    media = MediaFileUpload(meta["video_path"], mimetype="video/mp4", resumable=True)
    request = youtube.videos().insert(part="snippet,status", body=body, media_body=media)

    response = None
    while response is None:
        status, response = request.next_chunk()
        if status:
            print(f"⬆️ Uploading... {int(status.progress() * 100)}%")

    video_id = response.get("id", "")
    print(f"✅ Uploaded YouTube Short: https://youtube.com/shorts/{video_id}")
    mark_posted_in_firestore(meta["slug"], video_id)

    # Auto-post engaging first comment with direct apply link (Shorts viewers check comments!)
    comment_text = meta.get("pinned_comment", "").strip()
    if video_id and comment_text:
        try:
            youtube.commentThreads().insert(
                part="snippet",
                body={
                    "snippet": {
                        "videoId": video_id,
                        "topLevelComment": {
                            "snippet": {
                                "textOriginal": comment_text
                            }
                        }
                    }
                },
            ).execute()
            print(f"💬 Posted first comment with apply link on {video_id}")
        except Exception as exc:
            print(f"⚠️ Comment post skipped (non-fatal): {exc}")


if __name__ == "__main__":
    main()
