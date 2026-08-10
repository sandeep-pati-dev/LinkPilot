import connectionToDatabase from "@/lib/mongodb";
import Link from "@/models/Link";
import { getUserFromSession } from "@/lib/auth";
import { checkApiRateLimit } from "@/lib/rateLimit";
import { NextResponse } from "next/server";

const reservedKeywords = new Set([
  "login",
  "signup",
  "dashboard",
  "api",
  "admin",
  "about",
  "contact",
  "shorten",
  "favicon.ico",
  "robots.txt",
  "sitemap.xml"
]);

function generateRandomCode(length = 6) {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let result = "";
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export async function POST(request) {
  try {
    await connectionToDatabase();
    
    // 1. Extract Client IP and check API Rate Limit (20 links/min per IP) (Requirement 10 & 18)
    const clientIp = request.headers.get("x-forwarded-for")?.split(",")[0] || "127.0.0.1";
    const limitCheck = checkApiRateLimit(clientIp, "shorten", 20, 60 * 1000);
    if (!limitCheck.success) {
      return NextResponse.json(
        { success: false, message: `Too many shortening requests. Please try again in ${limitCheck.remainingSeconds} seconds.` },
        { status: 429 }
      );
    }

    const user = await getUserFromSession();

    const body = await request.json().catch(() => ({}));
    const { url, customAlias, shorturl, expiration, customExpiresAt, passwordEnabled, password, tags } = body;
    
    let aliasInput = customAlias || shorturl;

    // 2. Input Type Validations (NoSQL Injection & Input Hardening)
    if (!url || typeof url !== "string" || url.trim() === "") {
      return NextResponse.json(
        { success: false, message: "A valid destination URL is required." },
        { status: 400 }
      );
    }
    if (aliasInput !== undefined && typeof aliasInput !== "string") {
      return NextResponse.json(
        { success: false, message: "Invalid alias format." },
        { status: 400 }
      );
    }
    if (expiration !== undefined && typeof expiration !== "string") {
      return NextResponse.json(
        { success: false, message: "Invalid expiration format." },
        { status: 400 }
      );
    }
    if (customExpiresAt !== undefined && typeof customExpiresAt !== "string") {
      return NextResponse.json(
        { success: false, message: "Invalid custom expiration format." },
        { status: 400 }
      );
    }
    if (passwordEnabled !== undefined && typeof passwordEnabled !== "boolean") {
      return NextResponse.json(
        { success: false, message: "Invalid password toggle format." },
        { status: 400 }
      );
    }
    if (password !== undefined && typeof password !== "string") {
      return NextResponse.json(
        { success: false, message: "Invalid password format." },
        { status: 400 }
      );
    }
    if (tags !== undefined && !Array.isArray(tags)) {
      return NextResponse.json(
        { success: false, message: "Tags must be an array of strings." },
        { status: 400 }
      );
    }

    let destinationUrl = url.trim();

    // 3. Open Redirect & Malicious Protocol Checks (Requirement 3 & 11)
    if (/^(javascript|data|vbscript|file):/i.test(destinationUrl)) {
      return NextResponse.json(
        { success: false, message: "Malicious target URL protocol is blocked." },
        { status: 400 }
      );
    }

    // Validate format structure
    try {
      let testUrl = destinationUrl;
      if (!/^https?:\/\//i.test(testUrl)) {
        testUrl = "https://" + testUrl;
      }
      new URL(testUrl);
    } catch (e) {
      return NextResponse.json(
        { success: false, message: "Invalid destination URL format." },
        { status: 400 }
      );
    }

    // 4. Expiration Calculation
    let resolvedExpiresAt = null;
    const now = new Date();

    if (expiration === "1h") {
      resolvedExpiresAt = new Date(now.getTime() + 60 * 60 * 1000);
    } else if (expiration === "24h") {
      resolvedExpiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    } else if (expiration === "7d") {
      resolvedExpiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    } else if (expiration === "30d") {
      resolvedExpiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    } else if (expiration === "custom") {
      if (!customExpiresAt) {
        return NextResponse.json(
          { success: false, message: "Custom expiration date is required when custom duration is selected." },
          { status: 400 }
        );
      }
      const expDate = new Date(customExpiresAt);
      if (isNaN(expDate.getTime())) {
        return NextResponse.json(
          { success: false, message: "Invalid custom expiration date format." },
          { status: 400 }
        );
      }
      if (expDate <= now) {
        return NextResponse.json(
          { success: false, message: "Expiration date must be in the future." },
          { status: 400 }
        );
      }
      resolvedExpiresAt = expDate;
    }

    let resolvedAlias = "";

    if (aliasInput && aliasInput.trim() !== "") {
      // 5. Custom Alias Validation
      const cleanedAlias = aliasInput.toLowerCase().trim();

      if (cleanedAlias.length < 3 || cleanedAlias.length > 30) {
        return NextResponse.json(
          { success: false, message: "Alias must be between 3 and 30 characters long." },
          { status: 400 }
        );
      }

      const aliasRegex = /^[a-zA-Z0-9-_]+$/;
      if (!aliasRegex.test(cleanedAlias)) {
        return NextResponse.json(
          { success: false, message: "Alias can only contain letters, numbers, hyphens (-) and underscores (_)." },
          { status: 400 }
        );
      }

      if (reservedKeywords.has(cleanedAlias)) {
        return NextResponse.json(
          { success: false, message: "This alias is a reserved keyword and cannot be used." },
          { status: 400 }
        );
      }

      // Check unique index in DB
      const existing = await Link.findOne({ shorturl: cleanedAlias });
      if (existing) {
        return NextResponse.json(
          { success: false, message: "Short URL alias already exists." },
          { status: 409 }
        );
      }

      resolvedAlias = cleanedAlias;
    } else {
      // 6. Fallback Auto-Generation
      let isUnique = false;
      let attempts = 0;
      while (!isUnique && attempts < 10) {
        const tempCode = generateRandomCode(6);
        if (!reservedKeywords.has(tempCode)) {
          const clash = await Link.findOne({ shorturl: tempCode });
          if (!clash) {
            resolvedAlias = tempCode;
            isUnique = true;
          }
        }
        attempts++;
      }

      if (!isUnique) {
        return NextResponse.json(
          { success: false, message: "Failed to generate a unique short URL. Please try again." },
          { status: 500 }
        );
      }
    }

    // 7. Password Hashing
    let hashedPassword = null;
    if (passwordEnabled && password) {
      const bcrypt = (await import("bcryptjs")).default;
      hashedPassword = await bcrypt.hash(password, 10);
    }

    // 8. Tags selection mapping
    let resolvedTags = [];
    if (tags && Array.isArray(tags)) {
      resolvedTags = tags
        .filter(t => typeof t === "string" && t.trim() !== "")
        .map(t => t.trim());
    }

    // Save Link to DB, setting userId if user is logged in
    const newLink = new Link({
      url: destinationUrl,
      shorturl: resolvedAlias,
      customAlias: (aliasInput && aliasInput.trim() !== "") ? resolvedAlias : undefined,
      expiresAt: resolvedExpiresAt,
      userId: user ? user._id : null,
      password: hashedPassword,
      isProtected: !!hashedPassword,
      tags: resolvedTags
    });
    
    await newLink.save();

    return NextResponse.json(
      { 
        success: true, 
        message: "Short URL generated successfully", 
        shorturl: resolvedAlias,
        expiresAt: resolvedExpiresAt
      },
      { status: 200 }
    );

  } catch (err) {
    console.error("API Error in POST /api/users:", err);
    // Conceal database message leakage (Requirement 17)
    return NextResponse.json(
      { success: false, message: "Internal Server Error" },
      { status: 500 }
    );
  }
}
