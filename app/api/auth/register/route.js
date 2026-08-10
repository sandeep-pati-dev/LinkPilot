import connectionToDatabase from "@/lib/mongodb";
import User from "@/models/User";
import bcrypt from "bcryptjs";
import { checkApiRateLimit } from "@/lib/rateLimit";
import { NextResponse } from "next/server";

export async function POST(request) {
  try {
    await connectionToDatabase();

    // 1. Extract Client IP and Check API Rate Limit (5 accounts/min)
    const clientIp = request.headers.get("x-forwarded-for")?.split(",")[0] || "127.0.0.1";
    const limitCheck = checkApiRateLimit(clientIp, "register", 5, 60 * 1000);
    if (!limitCheck.success) {
      return NextResponse.json(
        { success: false, message: `Too many account registrations. Please try again in ${limitCheck.remainingSeconds} seconds.` },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const { name, email, password } = body;

    // 2. Strict Input Type Validation (NoSQL Injection & Input Hardening)
    if (!email || typeof email !== "string") {
      return NextResponse.json(
        { success: false, message: "A valid email address is required." },
        { status: 400 }
      );
    }
    if (!password || typeof password !== "string" || password.length < 6) {
      return NextResponse.json(
        { success: false, message: "Password must be at least 6 characters long." },
        { status: 400 }
      );
    }
    if (name !== undefined && typeof name !== "string") {
      return NextResponse.json(
        { success: false, message: "Invalid parameters format." },
        { status: 400 }
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { success: false, message: "Invalid email format." },
        { status: 400 }
      );
    }

    const cleanedEmail = email.toLowerCase().trim();
    const cleanedName = name ? name.trim() : "";

    // 3. Duplicate checks
    const existingUser = await User.findOne({ email: cleanedEmail });
    if (existingUser) {
      return NextResponse.json(
        { success: false, message: "An account with this email already exists." },
        { status: 409 }
      );
    }

    // 4. Hash password securely
    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = new User({
      name: cleanedName,
      email: cleanedEmail,
      password: hashedPassword
    });

    await newUser.save();

    return NextResponse.json(
      { success: true, message: "User registered successfully." },
      { status: 201 }
    );

  } catch (err) {
    console.error("Registration API error:", err);
    // Conceal raw database message leakage (Requirement 17)
    return NextResponse.json(
      { success: false, message: "Internal Server Error" },
      { status: 500 }
    );
  }
}
