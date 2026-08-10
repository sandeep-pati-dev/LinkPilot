import connectionToDatabase from "@/lib/mongodb";
import Link from "@/models/Link";
import Click from "@/models/Click";
import { getUserFromSession } from "@/lib/auth";
import { NextResponse } from "next/server";

// GET: Fetch all links belonging to the currently authenticated user, with click counts attached
export async function GET() {
  try {
    await connectionToDatabase();

    const user = await getUserFromSession();
    if (!user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized." },
        { status: 401 }
      );
    }

    const links = await Link.find({ userId: user._id }).sort({ createdAt: -1 }).lean();
    const linkIds = links.map(l => l._id);

    // Fetch aggregate click counts for all of the user's links in a single DB query
    const clickCounts = await Click.aggregate([
      { $match: { linkId: { $in: linkIds }, isBot: false } },
      { $group: { _id: "$linkId", count: { $sum: 1 } } }
    ]);

    const linksWithCounts = links.map(l => {
      const match = clickCounts.find(c => c._id.toString() === l._id.toString());
      return {
        ...l,
        clicks: match ? match.count : 0
      };
    });

    return NextResponse.json(
      { success: true, links: linksWithCounts },
      { status: 200 }
    );

  } catch (err) {
    console.error("GET links API error:", err);
    return NextResponse.json(
      { success: false, message: err?.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}

// DELETE: Safely delete a link owned by the user
export async function DELETE(request) {
  try {
    await connectionToDatabase();

    const user = await getUserFromSession();
    if (!user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized." },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const shorturl = searchParams.get("shorturl")?.toLowerCase().trim();

    if (!shorturl) {
      return NextResponse.json(
        { success: false, message: "Short URL alias is required for deletion." },
        { status: 400 }
      );
    }

    // 1. Find the link mapping
    const link = await Link.findOne({ shorturl });
    if (!link) {
      return NextResponse.json(
        { success: false, message: "Short link not found." },
        { status: 404 }
      );
    }

    // 2. Validate Ownership (Server-side security gate)
    if (!link.userId || link.userId.toString() !== user._id.toString()) {
      return NextResponse.json(
        { success: false, message: "Forbidden: You do not own this link." },
        { status: 403 }
      );
    }

    // 3. Delete link and clean up associated click analytics
    await Link.deleteOne({ _id: link._id });
    await Click.deleteMany({ linkId: link._id });

    return NextResponse.json(
      { success: true, message: "Short URL and associated click data deleted successfully." },
      { status: 200 }
    );

  } catch (err) {
    console.error("DELETE link API error:", err);
    return NextResponse.json(
      { success: false, message: err?.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}
