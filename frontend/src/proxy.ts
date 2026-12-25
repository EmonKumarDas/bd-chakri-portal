import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const TOOL_TAB_ROUTES: Record<string, string> = {
  age: "/age-calculator",
  photo: "/photo-resizer",
  salary: "/salary-calculator",
  sms: "/teletalk-sms",
  gpa: "/gpa-calculator",
  taka: "/taka-in-words",
};

export function proxy(request: NextRequest) {
  const url = request.nextUrl.clone();
  const hostname = (
    request.headers.get("host") || url.hostname
  )
    .split(":")[0]
    .toLowerCase();
  const isWww = hostname === "www.bdgovtchakri.com";
  const isProdHost = hostname === "bdgovtchakri.com" || isWww;
  const forwardedProto = request.headers.get("x-forwarded-proto");
  const isHttp = url.protocol === "http:" || forwardedProto === "http";

  let changed = false;

  if (url.pathname === "/tools" || url.pathname === "/tools/") {
    const tab = (url.searchParams.get("tab") || "").toLowerCase();
    const mapped = TOOL_TAB_ROUTES[tab];
    if (mapped) {
      url.pathname = mapped;
      url.searchParams.delete("tab");
      changed = true;
    }
  }

  if (url.pathname.length > 1 && url.pathname.endsWith("/")) {
    url.pathname = url.pathname.replace(/\/+$/, "");
    changed = true;
  }

  if ((isProdHost && (isHttp || isWww)) || changed) {
    if (isProdHost) {
      url.protocol = "https:";
      url.hostname = "bdgovtchakri.com";
      url.port = "";
    }
    return NextResponse.redirect(url, 301);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon\\.ico|icon.*\\.png|apple-icon\\.png|og-image\\.png|manifest\\.webmanifest|sw\\.js|robots\\.txt|sitemap\\.xml|rss\\.xml|api/).*)",
  ],
};
