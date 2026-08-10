import connectionToDatabase from "@/lib/mongodb";
import Link from "@/models/Link";
import Click from "@/models/Click";
import { getUserFromSession } from "@/lib/auth";
import { NextResponse } from "next/server";

// POST handler to fetch aggregate click counts for a list of short URLs in bulk
export async function POST(request) {
  try {
    await connectionToDatabase();

    // 1. Enforce Server-side session verification
    const user = await getUserFromSession();
    if (!user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized." },
        { status: 401 }
      );
    }
    
    const body = await request.json().catch(() => ({}));
    const { shorturls } = body;
    
    if (!Array.isArray(shorturls) || shorturls.length === 0) {
      return NextResponse.json({ success: true, counts: {} }, { status: 200 });
    }

    // Convert all requested aliases to lowercase
    const cleanedShorturls = shorturls.map(url => url.toLowerCase().trim());

    // 2. Fetch only links belonging to this authenticated user
    const links = await Link.find({ 
      shorturl: { $in: cleanedShorturls },
      userId: user._id
    });
    const linkIds = links.map(l => l._id);

    // Aggregate click counts (filtering out crawler bots)
    const clickCounts = await Click.aggregate([
      { $match: { linkId: { $in: linkIds }, isBot: false } },
      { $group: { _id: "$linkId", count: { $sum: 1 } } }
    ]);

    const countMap = {};
    // Pre-initialize map keys with 0 clicks
    links.forEach(l => {
      countMap[l.shorturl] = 0;
    });

    // Populate actual counts from DB aggregation results
    clickCounts.forEach(c => {
      const matchedLink = links.find(l => l._id.toString() === c._id.toString());
      if (matchedLink) {
        countMap[matchedLink.shorturl] = c.count;
      }
    });

    return NextResponse.json({ success: true, counts: countMap }, { status: 200 });

  } catch (err) {
    console.error("Bulk Analytics API Error:", err);
    return NextResponse.json(
      { success: false, message: err?.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}
