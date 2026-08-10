import connectionToDatabase from "@/lib/mongodb";
import Link from "@/models/Link";
import Click from "@/models/Click";
import { getUserFromSession } from "@/lib/auth";
import { NextResponse } from "next/server";

// GET handler to fetch detailed analytics for a single short URL alias
export async function GET(request, { params }) {
  try {
    await connectionToDatabase();
    
    const { alias } = await params;
    
    if (!alias) {
      return NextResponse.json(
        { success: false, message: "Short link alias is required." },
        { status: 400 }
      );
    }

    const cleanedAlias = alias.toLowerCase().trim();

    // 1. Find the link by shorturl key
    const link = await Link.findOne({ shorturl: cleanedAlias });
    if (!link) {
      return NextResponse.json(
        { success: false, message: "Short URL alias not found." },
        { status: 404 }
      );
    }

    // 2. Validate Ownership if the link belongs to a registered user
    if (link.userId) {
      const user = await getUserFromSession();
      if (!user || link.userId.toString() !== user._id.toString()) {
        return NextResponse.json(
          { success: false, message: "Forbidden: You do not have permission to view these analytics." },
          { status: 403 } // 403 Forbidden
        );
      }
    }

    // 3. Parse range filters
    const { searchParams } = new URL(request.url);
    const range = searchParams.get("range") || "all";

    const now = new Date();
    let startDate = new Date(0); // Default: All time
    
    if (range === "24h") {
      startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    } else if (range === "7d") {
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (range === "30d") {
      startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }

    const todayStart = new Date(new Date().setHours(0, 0, 0, 0));
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    // 4. Run parallel aggregation pipelines
    const [
      totalClicks,
      clicksToday,
      clicks7Days,
      clicks30Days,
      trendData,
      devices,
      browsers,
      os,
      referrers,
      countries,
      recentClicks
    ] = await Promise.all([
      // Counters (All-time metrics)
      Click.countDocuments({ linkId: link._id, isBot: false }),
      Click.countDocuments({ linkId: link._id, timestamp: { $gte: todayStart }, isBot: false }),
      Click.countDocuments({ linkId: link._id, timestamp: { $gte: sevenDaysAgo }, isBot: false }),
      Click.countDocuments({ linkId: link._id, timestamp: { $gte: thirtyDaysAgo }, isBot: false }),

      // Clicks Trend over time (Filtered by range)
      Click.aggregate([
        { $match: { linkId: link._id, timestamp: { $gte: startDate }, isBot: false } },
        {
          $group: {
            _id: {
              $dateToString: {
                format: range === "24h" ? "%Y-%m-%d %H:00" : "%Y-%m-%d",
                date: "$timestamp"
              }
            },
            count: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } }
      ]),

      // Devices (Filtered by range)
      Click.aggregate([
        { $match: { linkId: link._id, timestamp: { $gte: startDate }, isBot: false } },
        { $group: { _id: "$deviceType", count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ]),

      // Browsers (Filtered by range)
      Click.aggregate([
        { $match: { linkId: link._id, timestamp: { $gte: startDate }, isBot: false } },
        { $group: { _id: "$browser", count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ]),

      // Operating Systems (Filtered by range)
      Click.aggregate([
        { $match: { linkId: link._id, timestamp: { $gte: startDate }, isBot: false } },
        { $group: { _id: "$os", count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ]),

      // Referrers (Filtered by range)
      Click.aggregate([
        { $match: { linkId: link._id, timestamp: { $gte: startDate }, isBot: false } },
        {
          $group: {
            _id: { $cond: [{ $eq: ["$referrer", ""] }, "Direct / Email", "$referrer"] },
            count: { $sum: 1 }
          }
        },
        { $sort: { count: -1 } },
        { $limit: 10 }
      ]),

      // Countries (Filtered by range)
      Click.aggregate([
        { $match: { linkId: link._id, timestamp: { $gte: startDate }, isBot: false } },
        { $group: { _id: "$country", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 }
      ]),

      // Recent Activity Logs (Filtered by range)
      Click.find({ linkId: link._id, timestamp: { $gte: startDate }, isBot: false })
        .sort({ timestamp: -1 })
        .limit(10)
    ]);

    // Format response structure
    return NextResponse.json({
      success: true,
      link: {
        shorturl: link.shorturl,
        url: link.url,
        expiresAt: link.expiresAt,
        createdAt: link.createdAt
      },
      stats: {
        totalClicks,
        clicksToday,
        clicks7Days,
        clicks30Days
      },
      rangeStats: {
        trend: trendData.map(item => ({ date: item._id, count: item.count })),
        devices: devices.map(item => ({ name: item._id || "Other", count: item.count })),
        browsers: browsers.map(item => ({ name: item._id || "Other", count: item.count })),
        os: os.map(item => ({ name: item._id || "Other", count: item.count })),
        referrers: referrers.map(item => ({ name: item._id || "Direct / Email", count: item.count })),
        countries: countries.map(item => ({ name: item._id || "Unknown", count: item.count })),
        recentClicks: recentClicks.map(item => ({
          timestamp: item.timestamp,
          device: item.deviceType,
          browser: item.browser,
          os: item.os,
          referrer: item.referrer || "Direct / Email",
          country: item.country
        }))
      }
    }, { status: 200 });

  } catch (err) {
    console.error("Individual Analytics API Error:", err);
    return NextResponse.json(
      { success: false, message: err?.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}
