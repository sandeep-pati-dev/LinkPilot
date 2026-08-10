import connectionToDatabase from "@/lib/mongodb";
import User from "@/models/User";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";

export async function POST(request) {
  try {
    await connectionToDatabase();

    const body = await request.json().catch(() => ({}));
    const { name, email, password } = body;

    // 1. Basic Validations
    if (!email || typeof email !== "string" || !email.includes("@")) {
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

    const cleanedEmail = email.toLowerCase().trim();
    const cleanedName = name ? name.trim() : "";

    // 2. Check duplicate email accounts
    const existingUser = await User.findOne({ email: cleanedEmail });
    if (existingUser) {
      return NextResponse.json(
        { success: false, message: "An account with this email already exists." },
        { status: 409 } // 409 Conflict
      );
    }

    // 3. Hash password securely
    const hashedPassword = await bcrypt.hash(password, 10);

    // 4. Create and save new User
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
    return NextResponse.json(
      { success: false, message: err?.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}
