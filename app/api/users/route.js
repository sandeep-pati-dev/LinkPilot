import connectionToDatabase from "@/lib/mongodb";
import Link from "@/models/Link";
import { getUserFromSession } from "@/lib/auth";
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
    
    // Check if the user is authenticated to claim ownership of the new link
    const user = await getUserFromSession();

    const body = await request.json().catch(() => ({}));
    const { url, customAlias, shorturl, expiration, customExpiresAt, passwordEnabled, password, tags } = body;
    
    // Accept either customAlias or shorturl for backward compatibility
    let aliasInput = customAlias || shorturl;

    // 1. Destination URL Validation
    if (!url || typeof url !== "string" || url.trim() === "") {
      return NextResponse.json(
        { success: false, message: "A valid destination URL is required." },
        { status: 400 }
      );
    }

    let destinationUrl = url.trim();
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

    // 2. Expiration Date Validation and Calculation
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

    if (aliasInput && typeof aliasInput === "string" && aliasInput.trim() !== "") {
      // 3. Custom Alias Validation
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
          { status: 409 } // 409 Conflict
        );
      }

      resolvedAlias = cleanedAlias;
    } else {
      // 4. Fallback Auto-Generation (looping until unique)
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

    // 5. Password Hashing (if enabled)
    let hashedPassword = null;
    if (passwordEnabled && password) {
      const bcrypt = (await import("bcryptjs")).default;
      hashedPassword = await bcrypt.hash(password, 10);
    }

    // 6. Tags selection mapping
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
      customAlias: (aliasInput && typeof aliasInput === "string" && aliasInput.trim() !== "") ? resolvedAlias : undefined,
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
    return NextResponse.json(
      { success: false, message: err?.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}
