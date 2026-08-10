import connectionToDatabase from "@/lib/mongodb";
import { parseUserAgent } from "@/lib/uaParser";

// Centralized helper to record click events asynchronously
export async function recordClick(linkId, userAgent, referrer, country) {
  try {
    await connectionToDatabase();
    
    // Dynamic import to keep routing processes lightweight
    const Click = (await import("@/models/Click")).default;
    const { device, browser, os, isBot } = parseUserAgent(userAgent);

    const clickEvent = new Click({
      linkId,
      userAgent,
      deviceType: device,
      browser,
      os,
      referrer: referrer || "",
      country: country || "Unknown",
      isBot
    });

    await clickEvent.save();
    console.log(`📊 Click event recorded for link ${linkId} (${device}/${browser})`);
  } catch (err) {
    console.error("❌ Failed to save click event:", err);
  }
}
