import connectionToDatabase from "@/lib/mongodb";
import Link from "@/models/Link";
import { getUserFromSession } from "@/lib/auth";
import { NextResponse } from "next/server";

export async function POST(request) {
  try {
    await connectionToDatabase();
    
    // 1. Verify user session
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
      return NextResponse.json(
        { success: true, message: "No links to sync." },
        { status: 200 }
      );
    }

    const cleanedShorturls = shorturls.map(url => url.toLowerCase().trim());

    // 2. Claim link ownership for legacy links that currently have no user association
    const result = await Link.updateMany(
      { shorturl: { $in: cleanedShorturls }, userId: null },
      { $set: { userId: user._id } }
    );

    return NextResponse.json(
      { 
        success: true, 
        message: "Link history synced successfully.", 
        modifiedCount: result.modifiedCount 
      },
      { status: 200 }
    );

  } catch (err) {
    console.error("Link Sync API error:", err);
    return NextResponse.json(
      { success: false, message: err?.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}
