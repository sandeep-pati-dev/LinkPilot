import Image from "next/image";
import Link from "next/link";

export default function Home() {
  return (
    <div className="bg-zinc-50 min-h-screen text-slate-800">
      
      {/* 1. Hero Section */}
      <section className="relative overflow-hidden py-20 px-6 md:px-12 max-w-6xl mx-auto flex flex-col items-center text-center">
        <span className="bg-violet-100 text-violet-800 text-xs font-bold px-3 py-1.5 rounded-full mb-5 uppercase tracking-wide">
          Introducing LinkPulse
        </span>
        <h1 className="text-4xl md:text-6xl font-extrabold text-slate-900 tracking-tight leading-none max-w-3xl font-serif">
          Smart links. <span className="text-violet-600">Powerful insights.</span>
        </h1>
        <p className="text-slate-600 text-base md:text-xl font-medium mt-6 max-w-2xl leading-relaxed">
          Say goodbye to long, cumbersome URLs. Transform messy links into clean, customized, trackable short URLs. Protect with passwords, schedule expirations, and generate instant QR codes.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center mt-10 w-full sm:w-auto">
          <Link href="/shorten" className="bg-violet-600 hover:bg-violet-700 text-white font-bold px-8 py-3.5 rounded-xl transition duration-150 shadow-md text-sm cursor-pointer focus-ring text-center">
            Get Started For Free
          </Link>
          <Link href="https://github.com/Abad-Ali/ZipLinks---Shorten-your-URLs-in-a-flash" target="_blank" className="bg-slate-900 hover:bg-slate-800 text-white font-bold px-8 py-3.5 rounded-xl transition duration-150 shadow-md text-sm cursor-pointer focus-ring text-center">
            GitHub Source
          </Link>
        </div>
      </section>

      {/* 2. Analytics Preview Component (Requirement 4) */}
      <section className="max-w-4xl mx-auto px-6 mb-24">
        <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-8 shadow-md">
          <div className="flex justify-between items-center mb-6 pb-3 border-b border-slate-100">
            <div>
              <span className="text-slate-500 text-[10px] font-extrabold uppercase tracking-wide block">Performance Preview</span>
              <h3 className="text-lg font-bold text-slate-950 font-serif">Link Pulse Dashboard</h3>
            </div>
            <span className="bg-green-100 text-green-800 font-bold text-[10px] px-2 py-0.5 rounded-full uppercase">Live Demo</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
              <span className="text-[10px] uppercase font-bold text-slate-500">Total Clicks</span>
              <span className="text-2xl font-extrabold text-slate-900 block mt-1">1,284</span>
            </div>
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
              <span className="text-[10px] uppercase font-bold text-slate-500">Mobile Visitors</span>
              <span className="text-2xl font-extrabold text-slate-900 block mt-1">60.2%</span>
            </div>
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
              <span className="text-[10px] uppercase font-bold text-slate-500">Active Status</span>
              <span className="text-2xl font-extrabold text-green-700 block mt-1">100% Verified</span>
            </div>
          </div>

          <div className="h-40 flex items-end justify-between gap-1.5 pt-4 border-b border-slate-150 px-2 bg-slate-50 rounded-xl p-4">
            <div className="h-1/5 bg-violet-500 rounded-t w-full"></div>
            <div className="h-2/5 bg-violet-500 rounded-t w-full"></div>
            <div className="h-3/5 bg-violet-600 rounded-t w-full"></div>
            <div className="h-1/2 bg-violet-500 rounded-t w-full"></div>
            <div className="h-4/5 bg-violet-600 rounded-t w-full"></div>
            <div className="h-5/6 bg-violet-700 rounded-t w-full"></div>
            <div className="h-3/4 bg-violet-600 rounded-t w-full"></div>
          </div>
        </div>
      </section>

      {/* 3. Features Section */}
      <section className="bg-white border-y border-slate-200 py-24 px-6 md:px-12">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold font-serif text-slate-900 tracking-tight">
              Powerful link management tool built to scale
            </h2>
            <p className="text-slate-600 mt-3 max-w-xl mx-auto">
              LinkPulse handles redirect performance, privacy concerns, and device classification automatically on the server.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { icon: "⚡", title: "Custom Aliases", desc: "Choose short names (e.g. /my-resume) for your campaign urls to enhance brand visibility." },
              { icon: "⏳", title: "Link Expirations", desc: "Schedule links to automatically self-expire after preset durations or custom times." },
              { icon: "📱", title: "Dynamic QR Codes", desc: "Generate, preview, and download custom QR codes in high-resolution PNG format instantly." },
              { icon: "🔒", title: "Password Protection", desc: "Lock access redirects behind secure bcrypt passwords with integrated rate-limiting." },
              { icon: "📊", title: "Deep Analytics", desc: "Log visitor device categories, browser configurations, referrers, and country origins." },
              { icon: "👤", title: "User Accounts", desc: "Synchronize local shortening history, manage link dashboard list states, and edit settings." }
            ].map((f, i) => (
              <div key={i} className="bg-zinc-50 border border-slate-200 p-6 rounded-2xl shadow-xs">
                <span className="text-3xl mb-4 block">{f.icon}</span>
                <h3 className="text-lg font-bold text-slate-900 font-serif mb-2">{f.title}</h3>
                <p className="text-slate-600 text-sm leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. How It Works Section */}
      <section className="py-24 px-6 md:px-12 max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold font-serif text-slate-900 tracking-tight">How it works</h2>
          <p className="text-slate-600 mt-2">Get up and running in three simple steps.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-12 text-center">
          {[
            { step: "1", title: "Shorten Link", desc: "Paste your target URL, set customized tag attributes, define passwords, or set expiration dates." },
            { step: "2", title: "Share Anywhere", desc: "Copy the short link or download the generated QR code vector to place on cards or emails." },
            { step: "3", title: "Track Analytics", desc: "Monitor total visits, click trends, referral sources, and countries from your dashboard." }
          ].map((s, i) => (
            <div key={i} className="relative flex flex-col items-center">
              <span className="w-12 h-12 rounded-full bg-violet-100 text-violet-800 border border-violet-200 font-bold text-lg flex items-center justify-center mb-4">
                {s.step}
              </span>
              <h3 className="text-lg font-bold text-slate-900 font-serif mb-2">{s.title}</h3>
              <p className="text-slate-600 text-sm leading-relaxed max-w-xs">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Security & Privacy Section (Requirement 9 of security checks) */}
      <section id="security" className="bg-slate-950 text-slate-400 py-24 px-6 md:px-12 border-t border-slate-900">
        <div className="max-w-4xl mx-auto text-center space-y-6">
          <span className="bg-slate-800 text-slate-350 text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider">
            SaaS Security Gates
          </span>
          <h2 className="text-3xl md:text-4xl font-bold text-white font-serif tracking-tight">
            Designed for privacy, engineered for speed
          </h2>
          <p className="text-slate-400 leading-relaxed text-base max-w-2xl mx-auto">
            LinkPulse enforces secure data practices: we never log raw visitor IP addresses. Approximate geolocation is resolved at the proxy layer using country mapping, and password attempts are rate-limited in memory to block malicious actors.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left max-w-md mx-auto pt-6 text-sm text-slate-300">
            <div className="flex items-center gap-2">
              <span className="text-green-500">✔</span> Zero raw IP logs (GDPR Compliant)
            </div>
            <div className="flex items-center gap-2">
              <span className="text-green-500">✔</span> In-memory rate limiting blocks brute force
            </div>
            <div className="flex items-center gap-2">
              <span className="text-green-500">✔</span> Secure Bcrypt password hashes
            </div>
            <div className="flex items-center gap-2">
              <span className="text-green-500">✔</span> Fire-and-forget background redirects
            </div>
          </div>
        </div>
      </section>

      {/* 6. Call To Action Section */}
      <section className="bg-white border-t border-slate-200 py-20 px-6 text-center">
        <div className="max-w-xl mx-auto space-y-6">
          <h2 className="text-3xl font-bold text-slate-900 font-serif tracking-tight">
            Start shortening links today
          </h2>
          <p className="text-slate-600 text-sm md:text-base leading-relaxed">
            Create an account to gain analytics access, save link configurations, tag folders, customize redirects, and manage all your campaigns.
          </p>
          <Link href="/register" className="inline-block bg-violet-600 hover:bg-violet-700 text-white font-bold px-8 py-3.5 rounded-xl transition duration-150 shadow-md text-sm cursor-pointer focus-ring">
            Create Free Account
          </Link>
        </div>
      </section>

    </div>
  );
}
