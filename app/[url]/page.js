import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { headers } from "next/headers";
import connectionToDatabase from "@/lib/mongodb";
import LinkModel from "@/models/Link";
import { recordClick } from "@/lib/clickLogger";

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

export default async function Page({ params }) {
  const { url } = await params;

  // 1. Parameter Type Validation (MongoDB Query Safety)
  if (!url || typeof url !== "string") {
    return notFound();
  }

  const lowerUrl = url.toLowerCase().trim();

  // 2. Guard: Protect reserved system routes
  if (reservedKeywords.has(lowerUrl)) {
    return notFound();
  }

  // 3. Guard: Fast-404 for missing static asset requests
  const fileExtensionRegex = /\.(png|jpe?g|gif|svg|ico|webp|avif|json|css|js|map|txt|xml)$/i;
  if (fileExtensionRegex.test(lowerUrl)) {
    return notFound();
  }

  await connectionToDatabase();

  const link = await LinkModel.findOne({ shorturl: lowerUrl });

  if (link) {
    // 4. Expiration Check
    if (link.expiresAt && new Date(link.expiresAt) < new Date()) {
      return (
        <div className="min-h-screen bg-zinc-50 flex flex-col justify-center items-center p-5">
          <div className="max-w-md w-full bg-white border border-slate-200 p-8 rounded-3xl shadow-sm text-center">
            <h1 className="text-2xl font-extrabold text-red-650 mb-3 font-serif">This Link Has Expired</h1>
            <p className="text-slate-650 text-sm font-medium mb-6">This shortened URL is no longer active.</p>
            <Link href="/" className="inline-block bg-slate-900 hover:bg-slate-800 text-white font-bold py-2.5 px-6 rounded-xl transition duration-150 text-xs focus-ring">
              Go to LinkPulse Home
            </Link>
          </div>
        </div>
      );
    }

    // 5. Password Protection Check
    if (link.isProtected) {
      const PasswordPrompt = (await import("@/components/PasswordPrompt")).default;
      return <PasswordPrompt alias={link.shorturl} />;
    }

    // 6. Capture Client Metadata
    const headersList = await headers();
    const userAgentStr = headersList.get("user-agent") || "";
    const referrerStr = headersList.get("referer") || ""; 
    const countryStr = headersList.get("x-vercel-ip-country") || headersList.get("cf-ipcountry") || "Localhost";

    // 7. Fire and Forget Click Tracker
    recordClick(link._id, userAgentStr, referrerStr, countryStr).catch((err) => {
      console.error("Background click log failed:", err);
    });

    let targetUrl = link.url.trim();

    // 8. Open Redirect Abuse & XSS Mitigation (Requirement 3 & 11)
    if (/^(javascript|data|vbscript|file):/i.test(targetUrl)) {
      return notFound();
    }

    // Enforce protocol prefix to prevent relative redirect issues
    if (!/^https?:\/\//i.test(targetUrl)) {
      targetUrl = `https://${targetUrl}`;
    }
    
    redirect(targetUrl);
  } else {
    redirect("/");
  }
}
