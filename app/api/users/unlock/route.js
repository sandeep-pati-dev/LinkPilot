import connectionToDatabase from "@/lib/mongodb";
import Link from "@/models/Link";
import bcrypt from "bcryptjs";
import { checkRateLimit, recordFailedAttempt, resetRateLimit } from "@/lib/rateLimit";
import { recordClick } from "@/lib/clickLogger";
import { NextResponse } from "next/server";

export async function POST(request) {
  try {
    await connectionToDatabase();

    const body = await request.json().catch(() => ({}));
    const { alias, password } = body;

    if (!alias) {
      return NextResponse.json(
        { success: false, message: "Alias is required." },
        { status: 400 }
      );
    }

    // 1. Extract Client IP
    const clientIp = request.headers.get("x-forwarded-for")?.split(",")[0] || "127.0.0.1";

    // 2. Check Rate Limit (Requirement 11)
    const limitCheck = checkRateLimit(clientIp, alias);
    if (limitCheck.blocked) {
      return NextResponse.json(
        { 
          success: false, 
          message: `Too many failed attempts. You are temporarily blocked. Please try again in ${limitCheck.remainingMinutes} minutes.` 
        },
        { status: 429 } // 429 Too Many Requests
      );
    }

    const cleanedAlias = alias.toLowerCase().trim();

    // 3. Find Link
    const link = await Link.findOne({ shorturl: cleanedAlias });
    
    // To prevent exposing link existence, return generic error if link is not found
    if (!link || !link.isProtected || !link.password) {
      recordFailedAttempt(clientIp, alias);
      return NextResponse.json(
        { success: false, message: "Incorrect password. Please try again." },
        { status: 401 }
      );
    }

    // 4. Verify password hash using bcryptjs
    const isMatch = await bcrypt.compare(password || "", link.password);

    if (isMatch) {
      // Success: Reset rate limit counters
      resetRateLimit(clientIp, alias);
      
      // 5. Record click analytics event in the background (Requirement 3 of analytics flow)
      const userAgentStr = request.headers.get("user-agent") || "";
      const referrerStr = request.headers.get("referer") || "";
      const countryStr = request.headers.get("x-vercel-ip-country") || request.headers.get("cf-ipcountry") || "Localhost";

      recordClick(link._id, userAgentStr, referrerStr, countryStr).catch((err) => {
        console.error("Background click log failed on password unlock:", err);
      });

      let targetUrl = link.url.trim();
      if (!/^https?:\/\//i.test(targetUrl)) {
        targetUrl = `https://${targetUrl}`;
      }

      return NextResponse.json(
        { success: true, url: targetUrl },
        { status: 200 }
      );
    } else {
      // Failure: Log failed attempt
      const attemptResult = recordFailedAttempt(clientIp, alias);
      
      if (attemptResult.blocked) {
        return NextResponse.json(
          { 
            success: false, 
            message: `Too many failed attempts. You are blocked. Please try again in ${attemptResult.remainingMinutes} minutes.` 
          },
          { status: 429 }
        );
      }

      return NextResponse.json(
        { success: false, message: "Incorrect password. Please try again." },
        { status: 401 }
      );
    }

  } catch (err) {
    console.error("Unlock Link API error:", err);
    return NextResponse.json(
      { success: false, message: "Internal Server Error" },
      { status: 500 }
    );
  }
}
