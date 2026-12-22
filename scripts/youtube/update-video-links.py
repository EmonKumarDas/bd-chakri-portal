#!/usr/bin/env python3
"""
Bulk-updates ALL uploaded YouTube videos on the authorized channel so that BOTH:
  1. Video description contains the main domain (https://bdgovtchakri.com)
     - Replaces any old domain (bd-chakri-portal.vercel.app, bd-chakri-portal.pages.dev)
     - Appends a clean Bangla link block if no main domain link is present
  2. Video comment box contains the main domain (https://bdgovtchakri.com)
     - Updates any existing channel-authored comment that has an old domain
     - Posts a new top-level comment with the direct apply link (extracted from
       description if present) if the channel has not commented the main domain yet

Usage:
  python3 scripts/youtube/update-video-links.py [--dry-run] [--old DOMAIN] [--new DOMAIN]
"""
import argparse
import os
import re
import sys
from google.oauth2.credentials import Credentials
from google.auth.transport.requests import Request
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError

SCOPES = [
    "https://www.googleapis.com/auth/youtube.upload",
    "https://www.googleapis.com/auth/youtube",
    "https://www.googleapis.com/auth/youtube.force-ssl",
]

DEFAULT_OLD_DOMAINS = [
    "bd-chakri-portal.vercel.app",
    "bd-chakri-portal.pages.dev",
]
DEFAULT_NEW_DOMAIN = "bdgovtchakri.com"


def get_youtube_client():
    client_id = os.environ.get("YOUTUBE_CLIENT_ID", "").strip()
    client_secret = os.environ.get("YOUTUBE_CLIENT_SECRET", "").strip()
    refresh_token = os.environ.get("YOUTUBE_REFRESH_TOKEN", "").strip()

    if not (client_id and client_secret and refresh_token):
        print(
            "Missing YOUTUBE_CLIENT_ID, YOUTUBE_CLIENT_SECRET, or YOUTUBE_REFRESH_TOKEN env vars.",
            file=sys.stderr,
        )
        sys.exit(1)

    creds = Credentials(
        token=None,
        refresh_token=refresh_token,
        token_uri="https://oauth2.googleapis.com/token",
        client_id=client_id,
        client_secret=client_secret,
        scopes=SCOPES,
    )
    creds.refresh(Request())
    return build("youtube", "v3", credentials=creds)


def replace_domains(text: str, old_domains: list[str], new_domain: str) -> str:
    updated = text or ""
    for old in old_domains:
        updated = updated.replace(f"https://{old}", f"https://{new_domain}")
        updated = updated.replace(f"http://{old}", f"https://{new_domain}")
        updated = updated.replace(old, new_domain)
    return updated


def extract_primary_url(description: str, new_domain: str) -> str:
    pattern = rf"https?://{re.escape(new_domain)}/jobs/[^\s\)\],]+"
    match = re.search(pattern, description or "")
    if match:
        return match.group(0).rstrip(".,;!")
    return f"https://{new_domain}"


def build_link_block(primary_url: str, new_domain: str) -> str:
    site_url = f"https://{new_domain}"
    return "\n".join([
        f"✅ সরাসরি অনলাইন আবেদন ও বিস্তারিত সার্কুলার:",
        f"👉 {primary_url}",
        "",
        f"📏 ফ্রি ৩০০×৩০০ ছবি রিসাইজার: {site_url}/photo-resizer",
        f"🧮 ফ্রি বয়স ক্যালকুলেটর: {site_url}/age-calculator",
    ])


def ensure_description_has_link(desc: str, old_domains: list[str], new_domain: str) -> tuple[str, str]:
    replaced = replace_domains(desc, old_domains, new_domain)
    if new_domain in replaced:
        if replaced != desc:
            return replaced, "replace"
        return desc, "ok"

    primary_url = extract_primary_url(replaced, new_domain)
    block = build_link_block(primary_url, new_domain)
    separator = "\n\n" if replaced.strip() else ""
    new_desc = f"{replaced.rstrip()}{separator}{block}"
    return new_desc[:5000], "append"


def fetch_all_upload_ids(yt, uploads_playlist_id: str) -> list[str]:
    video_ids: list[str] = []
    page_token = None
    while True:
        resp = (
            yt.playlistItems()
            .list(
                part="contentDetails",
                playlistId=uploads_playlist_id,
                maxResults=50,
                pageToken=page_token,
            )
            .execute()
        )
        for item in resp.get("items", []):
            vid = item.get("contentDetails", {}).get("videoId")
            if vid:
                video_ids.append(vid)
        page_token = resp.get("nextPageToken")
        if not page_token:
            break
    return video_ids


def fetch_videos(yt, video_ids: list[str]) -> list[dict]:
    videos: list[dict] = []
    for i in range(0, len(video_ids), 50):
        batch = video_ids[i : i + 50]
        resp = yt.videos().list(part="snippet", id=",".join(batch)).execute()
        videos.extend(resp.get("items", []))
    return videos


def fetch_channel_comments(yt, video_id: str, channel_id: str) -> tuple[list[dict], bool]:
    """Returns (channel-authored top-level comments, comments_enabled)."""
    comments: list[dict] = []
    page_token = None
    while True:
        try:
            resp = (
                yt.commentThreads()
                .list(
                    part="snippet",
                    videoId=video_id,
                    maxResults=100,
                    pageToken=page_token,
                )
                .execute()
            )
        except HttpError as exc:
            msg = str(exc)
            if "commentsDisabled" in msg:
                return [], False
            raise
        for thread in resp.get("items", []):
            top = thread.get("snippet", {}).get("topLevelComment", {})
            snip = top.get("snippet", {})
            author_id = snip.get("authorChannelId", {}).get("value")
            if author_id == channel_id:
                comments.append({
                    "id": top.get("id"),
                    "text": snip.get("textOriginal") or snip.get("textDisplay") or "",
                })
        page_token = resp.get("nextPageToken")
        if not page_token:
            break
    return comments, True


def main():
    parser = argparse.ArgumentParser(
        description="Ensure every uploaded YouTube video has the main domain link in both description and comments."
    )
    parser.add_argument("--dry-run", action="store_true", help="Report changes without editing YouTube.")
    parser.add_argument(
        "--skip-comments",
        action="store_true",
        help="Only update titles and descriptions, skip comment checks/posts.",
    )
    parser.add_argument(
        "--old",
        action="append",
        dest="old_domains",
        help="Old domain(s) to replace (defaults to bd-chakri-portal.vercel.app & bd-chakri-portal.pages.dev).",
    )
    parser.add_argument("--new", dest="new_domain", default=DEFAULT_NEW_DOMAIN, help="New main domain.")
    args = parser.parse_args()

    old_domains = args.old_domains or DEFAULT_OLD_DOMAINS
    new_domain = args.new_domain.replace("https://", "").replace("http://", "").rstrip("/")

    yt = get_youtube_client()

    try:
        ch_resp = yt.channels().list(part="id,snippet,contentDetails", mine=True).execute()
    except HttpError as exc:
        print(
            "ERROR: Could not read channel. Your YOUTUBE_REFRESH_TOKEN needs the "
            "'https://www.googleapis.com/auth/youtube' scope (regenerate with "
            f"scripts/youtube/get-refresh-token.py).\nDetails: {exc}",
            file=sys.stderr,
        )
        sys.exit(2)

    items = ch_resp.get("items", [])
    if not items:
        print("ERROR: No YouTube channel found for these credentials.", file=sys.stderr)
        sys.exit(1)

    channel = items[0]
    channel_id = channel["id"]
    title = channel.get("snippet", {}).get("title", "Unknown")
    uploads_id = channel.get("contentDetails", {}).get("relatedPlaylists", {}).get("uploads")
    print(f"Connected to channel: {title} ({channel_id})")
    if not uploads_id:
        print("ERROR: Channel has no uploads playlist.", file=sys.stderr)
        sys.exit(1)

    video_ids = fetch_all_upload_ids(yt, uploads_id)
    print(f"Found {len(video_ids)} uploaded video(s). Ensuring '{new_domain}' in descriptions & comments.")

    videos = fetch_videos(yt, video_ids)
    desc_updated = 0
    comments_updated = 0
    comments_posted = 0
    comment_errors = 0

    for video in videos:
        vid = video["id"]
        snippet = video.get("snippet", {})
        old_title = snippet.get("title", "")
        old_desc = snippet.get("description", "")

        new_title = replace_domains(old_title, old_domains, new_domain)
        new_desc, desc_action = ensure_description_has_link(old_desc, old_domains, new_domain)

        if new_title != old_title or desc_action != "ok":
            print(f"[DESC:{desc_action}] {vid}: {old_title[:68]}")
            if not args.dry_run:
                body_snippet = {
                    "title": new_title[:100],
                    "description": new_desc[:5000],
                    "categoryId": snippet.get("categoryId", "27"),
                }
                if "tags" in snippet:
                    body_snippet["tags"] = snippet["tags"]
                if "defaultLanguage" in snippet:
                    body_snippet["defaultLanguage"] = snippet["defaultLanguage"]
                if "defaultAudioLanguage" in snippet:
                    body_snippet["defaultAudioLanguage"] = snippet["defaultAudioLanguage"]
                try:
                    yt.videos().update(
                        part="snippet",
                        body={"id": vid, "snippet": body_snippet},
                    ).execute()
                    desc_updated += 1
                    print(f"  -> DESC UPDATED https://youtube.com/shorts/{vid}")
                except HttpError as exc:
                    print(f"  -> DESC FAILED {vid}: {exc}", file=sys.stderr)

        if args.skip_comments:
            continue

        try:
            ch_comments, enabled = fetch_channel_comments(yt, vid, channel_id)
        except HttpError as exc:
            comment_errors += 1
            print(f"  -> COMMENT LIST FAILED {vid}: {exc}", file=sys.stderr)
            continue

        if not enabled:
            print(f"[COMMENT:disabled] {vid}")
            continue

        has_new_domain_comment = False
        for c in ch_comments:
            old_c_text = c["text"]
            new_c_text = replace_domains(old_c_text, old_domains, new_domain)
            if new_c_text != old_c_text:
                print(f"[COMMENT:replace] {vid} ({c['id']})")
                if not args.dry_run:
                    try:
                        yt.comments().update(
                            part="snippet",
                            body={
                                "id": c["id"],
                                "snippet": {"textOriginal": new_c_text},
                            },
                        ).execute()
                        comments_updated += 1
                        print(f"  -> COMMENT UPDATED {c['id']}")
                    except HttpError as exc:
                        comment_errors += 1
                        print(f"  -> COMMENT UPDATE FAILED {c['id']}: {exc}", file=sys.stderr)
            if new_domain in new_c_text:
                has_new_domain_comment = True

        if not has_new_domain_comment:
            primary_url = extract_primary_url(new_desc, new_domain)
            comment_text = (
                f"{build_link_block(primary_url, new_domain)}\n\n"
                "💬 আপনি কোন জেলা থেকে ও কোন পদে আবেদন করছেন? কমেন্টে লিখুন!"
            )
            print(f"[COMMENT:post] {vid} -> {primary_url}")
            if not args.dry_run:
                try:
                    yt.commentThreads().insert(
                        part="snippet",
                        body={
                            "snippet": {
                                "videoId": vid,
                                "topLevelComment": {
                                    "snippet": {"textOriginal": comment_text}
                                },
                            }
                        },
                    ).execute()
                    comments_posted += 1
                    print(f"  -> COMMENT POSTED on {vid}")
                except HttpError as exc:
                    comment_errors += 1
                    print(f"  -> COMMENT POST FAILED {vid}: {exc}", file=sys.stderr)

    print(
        f"Done. Videos: {len(videos)}, Desc updated: {desc_updated}, "
        f"Comments updated: {comments_updated}, Comments posted: {comments_posted}, "
        f"Comment errors: {comment_errors}, Dry-run: {args.dry_run}"
    )


if __name__ == "__main__":
    main()
