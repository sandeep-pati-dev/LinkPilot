import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function POST() {
  try {
    const cookieStore = await cookies();
    
    // Delete session token cookie
    cookieStore.delete("token");

    return NextResponse.json(
      { success: true, message: "Logged out successfully." },
      { status: 200 }
    );
  } catch (err) {
    console.error("Logout API error:", err);
    return NextResponse.json(
      { success: false, message: "Failed to log out." },
      { status: 550 }
    );
  }
}
