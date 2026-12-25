import { NextRequest, NextResponse } from "next/server";

const ALLOWED_IMAGE_HOSTS = [
  "i0.wp.com",
  "i1.wp.com",
  "i2.wp.com",
  "i3.wp.com",
  "bdgovtjob.net",
  "bdgovtjobnet6.wordpress.com",
];

function isAllowedImageUrl(raw: string): URL | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    const host = parsed.hostname.toLowerCase();
    const allowed = ALLOWED_IMAGE_HOSTS.some(
      (h) => host === h || host.endsWith(`.${h}`)
    );
    if (!allowed) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const rawUrl = req.nextUrl.searchParams.get("u");
  if (!rawUrl) {
    return new NextResponse("Missing image URL", {
      status: 400,
      headers: { "X-Robots-Tag": "noindex" },
    });
  }

  const target = isAllowedImageUrl(rawUrl);
  if (!target) {
    return new NextResponse("Disallowed image host", {
      status: 403,
      headers: { "X-Robots-Tag": "noindex" },
    });
  }

  try {
    const upstream = await fetch(target.toString(), {
      headers: {
        Accept: "image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8",
        "User-Agent": "Mozilla/5.0 (compatible; BDChakriBot/1.0)",
      },
      next: { revalidate: 86400 },
    });

    if (!upstream.ok) {
      return new NextResponse("Upstream image error", {
        status: upstream.status,
        headers: { "X-Robots-Tag": "noindex" },
      });
    }

    const contentType = upstream.headers.get("content-type") || "image/jpeg";
    if (!contentType.startsWith("image/")) {
      return new NextResponse("Not an image", {
        status: 415,
        headers: { "X-Robots-Tag": "noindex" },
      });
    }

    const bytes = await upstream.arrayBuffer();
    return new NextResponse(bytes, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=86400, s-maxage=604800, immutable",
        "X-Content-Type-Options": "nosniff",
        "X-Robots-Tag": "noindex",
      },
    });
  } catch {
    return new NextResponse("Failed to load image", {
      status: 502,
      headers: { "X-Robots-Tag": "noindex" },
    });
  }
}
