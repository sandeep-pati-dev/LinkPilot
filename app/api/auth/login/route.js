import connectionToDatabase from "@/lib/mongodb";
import User from "@/models/User";
import bcrypt from "bcryptjs";
import { signToken } from "@/lib/auth";
import { cookies } from "next/headers";
import { checkApiRateLimit } from "@/lib/rateLimit";
import { NextResponse } from "next/server";

export async function POST(request) {
  try {
    await connectionToDatabase();

    // 1. Extract Client IP and check API Rate Limit (10 logins/min)
    const clientIp = request.headers.get("x-forwarded-for")?.split(",")[0] || "127.0.0.1";
    const limitCheck = checkApiRateLimit(clientIp, "login", 10, 60 * 1000);
    if (!limitCheck.success) {
      return NextResponse.json(
        { success: false, message: `Too many login attempts. Please try again in ${limitCheck.remainingSeconds} seconds.` },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const { email, password } = body;

    // 2. Strict Input Type Validation (NoSQL Injection & Input Hardening)
    if (!email || typeof email !== "string" || !password || typeof password !== "string") {
      return NextResponse.json(
        { success: false, message: "Email and password are required and must be strings." },
        { status: 400 }
      );
    }

    const cleanedEmail = email.toLowerCase().trim();

    // 3. Find User
    const user = await User.findOne({ email: cleanedEmail });
    if (!user) {
      return NextResponse.json(
        { success: false, message: "Invalid email or password." },
        { status: 401 }
      );
    }

    // 4. Compare Password
    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) {
      return NextResponse.json(
        { success: false, message: "Invalid email or password." },
        { status: 401 }
      );
    }

    // 5. Sign JWT session token
    const token = signToken({ userId: user._id, email: user.email });

    // 6. Save cookie
    const cookieStore = await cookies();
    cookieStore.set("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60, // 7 days
      path: "/"
    });

    return NextResponse.json(
      { 
        success: true, 
        message: "Login successful.",
        user: {
          _id: user._id,
          name: user.name,
          email: user.email
        }
      },
      { status: 200 }
    );

  } catch (err) {
    console.error("Login API error:", err);
    // Conceal raw database message leakage (Requirement 17)
    return NextResponse.json(
      { success: false, message: "Internal Server Error" },
      { status: 500 }
    );
  }
}
