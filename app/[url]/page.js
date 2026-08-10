import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { headers } from "next/headers";
import connectionToDatabase from "@/lib/mongodb";
import LinkModel from "@/models/Link";
import { parseUserAgent } from "@/lib/uaParser";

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

// Background helper to record click events asynchronously
async function recordClick(linkId, userAgent, referrer, country) {
  try {
    // Dynamic import to keep static guard paths lightweight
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

// This is a dynamic route handler for short URLs and custom aliases
export default async function Page({ params }) {
  const { url } = await params;

  if (!url) {
    redirect("/");
  }

  const lowerUrl = url.toLowerCase().trim();

  // 1. Guard: Protect reserved system routes
  if (reservedKeywords.has(lowerUrl)) {
    return notFound();
  }

  // 2. Guard: Fast-404 for missing static asset requests (e.g., logo.png)
  const fileExtensionRegex = /\.(png|jpe?g|gif|svg|ico|webp|avif|json|css|js|map|txt|xml)$/i;
  if (fileExtensionRegex.test(lowerUrl)) {
    return notFound();
  }

  await connectionToDatabase();

  // Query by lowercase shorturl alias using LinkModel
  const link = await LinkModel.findOne({ shorturl: lowerUrl });

  if (link) {
    // 3. Expiration Check: Return a clean error page if the link has expired
    if (link.expiresAt && new Date(link.expiresAt) < new Date()) {
      return (
        <div className="min-h-screen bg-purple-200 flex flex-col justify-center items-center p-5">
          <div className="max-w-md w-full bg-purple-300 p-8 rounded-2xl shadow-xl text-center border-t-8 border-red-500">
            <h1 className="text-3xl font-extrabold text-red-700 mb-4 font-serif">This Link Has Expired</h1>
            <p className="text-gray-800 text-lg font-medium mb-6">This shortened URL is no longer active.</p>
            <Link href="/" className="inline-block bg-purple-700 hover:bg-purple-800 text-white font-bold py-3 px-6 rounded-xl transition duration-300">
              Go to LinkPulse Home
            </Link>
          </div>
        </div>
      );
    }

    // 4. Capture Client Metadata
    const headersList = await headers();
    const userAgentStr = headersList.get("user-agent") || "";
    const referrerStr = headersList.get("referer") || ""; // Note spelling: referer
    const countryStr = headersList.get("x-vercel-ip-country") || headersList.get("cf-ipcountry") || "Localhost";

    // 5. Fire and Forget Click Tracker: do not 'await' this write to keep redirects instant
    recordClick(link._id, userAgentStr, referrerStr, countryStr).catch((err) => {
      console.error("Background click log failed:", err);
    });

    let targetUrl = link.url.trim();
    // Enforce protocol prefix to prevent relative redirect issues (e.g. redirecting to /google.com)
    if (!/^https?:\/\//i.test(targetUrl)) {
      targetUrl = `https://${targetUrl}`;
    }
    redirect(targetUrl);
  } else {
    // Redirect to home if shorturl is not found in database
    redirect("/");
  }
}
