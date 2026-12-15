import { NextRequest, NextResponse } from "next/server";
import { fetchJobsFromFirestore } from "../../../lib/firestore";

export const revalidate = 120;

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const type = sp.get("type") || undefined;
    const q = sp.get("q") || undefined;
    const edu = sp.get("edu") || undefined;
    const deadline = sp.get("deadline") || undefined;
    const hot = sp.get("hot") === "true";
    const online = sp.get("online") === "true";
    const page = Math.max(1, Number(sp.get("page") || "1") || 1);
    const limit = Math.min(100, Math.max(1, Number(sp.get("limit") || "15") || 15));

    const result = await fetchJobsFromFirestore({
      type,
      q,
      edu,
      deadline,
      hot,
      online,
      page,
      limit,
    });

    return NextResponse.json(result, {
      headers: {
        "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300",
      },
    });
  } catch (err) {
    console.error("/api/jobs error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to load jobs", data: [], meta: { total: 0, page: 1, limit: 15, total_pages: 1 } },
      { status: 500 }
    );
  }
}
