import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import connectionToDatabase from "@/lib/mongodb";
import User from "@/models/User";

const JWT_SECRET = process.env.JWT_SECRET || "linkpulse-super-secret-key-12345";
const TOKEN_EXPIRY = "7d"; // 7 days session

// Sign JWT token
export function signToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: TOKEN_EXPIRY });
}

// Verify JWT token
export function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (err) {
    return null;
  }
}

// Retrieves the currently logged-in user profile from request cookies
export async function getUserFromSession() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;

    if (!token) return null;

    const decoded = verifyToken(token);
    if (!decoded || !decoded.userId) return null;

    await connectionToDatabase();
    
    // Return only name, email, and _id (exclude password hash)
    const user = await User.findById(decoded.userId).select("-password").lean();
    return user;
  } catch (err) {
    console.error("Authentication helper error:", err);
    return null;
  }
}
