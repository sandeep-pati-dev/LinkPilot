import connectionToDatabase from "@/lib/mongodb";
import Link from "@/models/Link";
import Click from "@/models/Click";
import { getUserFromSession } from "@/lib/auth";
import { NextResponse } from "next/server";

// GET: Fetch all links belonging to the currently authenticated user with query filters and pagination
export async function GET(request) {
  try {
    await connectionToDatabase();

    // 1. Enforce Server-side session verification
    const user = await getUserFromSession();
    if (!user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized." },
        { status: 401 }
      );
    }

    // 2. Parse query parameters
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const tag = searchParams.get("tag") || "";
    const status = searchParams.get("status") || "all";
    const sortBy = searchParams.get("sortBy") || "newest";
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "10", 10);

    const skip = (page - 1) * limit;

    // 3. Build Match query structure
    const matchStage = { userId: user._id };

    // Search query match (against destination URL or shorturl alias)
    if (search.trim() !== "") {
      const escapedSearch = search.replace(/[-\/\\^$*+?.()|[\]{}]/g, "\\$&"); // Escape regex chars
      matchStage.$or = [
        { url: { $regex: escapedSearch, $options: "i" } },
        { shorturl: { $regex: escapedSearch, $options: "i" } }
      ];
    }

    // Tag category match
    if (tag.trim() !== "") {
      matchStage.tags = tag.trim();
    }

    // Status expiration match
    const now = new Date();
    if (status === "active") {
      matchStage.$and = matchStage.$and || [];
      matchStage.$and.push({
        $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }]
      });
    } else if (status === "expired") {
      matchStage.expiresAt = { $ne: null, $lte: now };
    } else if (status === "expiring_soon") {
      const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000); // Expiry within 24h
      matchStage.expiresAt = { $gt: now, $lte: tomorrow };
    }

    // 4. Formulate Aggregation Pipeline
    const pipeline = [
      { $match: matchStage }
    ];

    // Join Click logs to resolve click totals
    pipeline.push(
      {
        $lookup: {
          from: "clicks",
          let: { linkId: "$_id" },
          pipeline: [
            { $match: { $expr: { $eq: ["$linkId", "$$linkId"] }, isBot: false } }
          ],
          as: "clickDocs"
        }
      },
      {
        $addFields: {
          clicks: { $size: "$clickDocs" }
        }
      },
      {
        $project: {
          clickDocs: 0, // Exclude heavy click details to minimize size
          password: 0   // Exclude password hashes for security (Requirement 9 of password checks)
        }
      }
    );

    // Sort preferences
    if (sortBy === "clicks") {
      pipeline.push({ $sort: { clicks: -1, createdAt: -1 } });
    } else if (sortBy === "expiration") {
      // Sort links expiring soonest to the top (and never-expire links to the bottom)
      pipeline.push({
        $addFields: {
          hasExpiry: { $cond: [{ $eq: ["$expiresAt", null] }, 1, 0] }
        }
      });
      pipeline.push({ $sort: { hasExpiry: 1, expiresAt: 1, createdAt: -1 } });
    } else {
      // Default: newest links first
      pipeline.push({ $sort: { createdAt: -1 } });
    }

    // Facet execution: Skip/Limit pagination and count total matches in one command (Requirement 8 & 9)
    pipeline.push({
      $facet: {
        metadata: [{ $count: "total" }],
        data: [{ $skip: skip }, { $limit: limit }]
      }
    });

    const result = await Link.aggregate(pipeline);

    const facetData = result[0] || { metadata: [], data: [] };
    const totalRecords = facetData.metadata[0]?.total || 0;
    const linksList = facetData.data;

    const totalPages = Math.ceil(totalRecords / limit);

    return NextResponse.json(
      {
        success: true,
        links: linksList,
        pagination: {
          total: totalRecords,
          pages: totalPages,
          currentPage: page,
          limit: limit
        }
      },
      { status: 200 }
    );

  } catch (err) {
    console.error("GET links aggregate error:", err);
    return NextResponse.json(
      { success: false, message: err?.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}

// PUT: Update a shortened link owned by the user (allows changing destination, expiration, tags, or passwords)
export async function PUT(request) {
  try {
    await connectionToDatabase();

    const user = await getUserFromSession();
    if (!user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized." },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const { shorturl, url, expiresAt, passwordEnabled, password, tags } = body;

    if (!shorturl) {
      return NextResponse.json(
        { success: false, message: "Short URL alias is required for updates." },
        { status: 400 }
      );
    }

    // 1. Locate short URL
    const link = await Link.findOne({ shorturl: shorturl.toLowerCase().trim() });
    if (!link) {
      return NextResponse.json(
        { success: false, message: "Short link not found." },
        { status: 404 }
      );
    }

    // 2. Validate Ownership
    if (!link.userId || link.userId.toString() !== user._id.toString()) {
      return NextResponse.json(
        { success: false, message: "Forbidden: You do not own this link." },
        { status: 403 }
      );
    }

    // 3. Update Target Destination URL
    if (url && typeof url === "string" && url.trim() !== "") {
      let destinationUrl = url.trim();
      try {
        let testUrl = destinationUrl;
        if (!/^https?:\/\//i.test(testUrl)) {
          testUrl = "https://" + testUrl;
        }
        new URL(testUrl);
        link.url = destinationUrl;
      } catch (e) {
        return NextResponse.json(
          { success: false, message: "Invalid destination URL format." },
          { status: 400 }
        );
      }
    }

    // 4. Update Expiration settings
    if (expiresAt === null) {
      link.expiresAt = null;
    } else if (expiresAt) {
      const expDate = new Date(expiresAt);
      if (isNaN(expDate.getTime())) {
        return NextResponse.json(
          { success: false, message: "Invalid expiration date format." },
          { status: 400 }
        );
      }
      if (expDate <= new Date()) {
        return NextResponse.json(
          { success: false, message: "Expiration date must be in the future." },
          { status: 400 }
        );
      }
      link.expiresAt = expDate;
    }

    // 5. Update Password configurations
    if (passwordEnabled === false) {
      link.password = null;
      link.isProtected = false;
    } else if (passwordEnabled === true) {
      if (password && password.trim() !== "") {
        const bcrypt = (await import("bcryptjs")).default;
        link.password = await bcrypt.hash(password.trim(), 10);
        link.isProtected = true;
      } else {
        if (!link.isProtected) {
          return NextResponse.json(
            { success: false, message: "A password is required when enabling protection." },
            { status: 400 }
          );
        }
      }
    }

    // 6. Update Tags list
    if (tags !== undefined) {
      if (Array.isArray(tags)) {
        // Sanitize tags
        link.tags = tags
          .filter(t => typeof t === "string" && t.trim() !== "")
          .map(t => t.trim());
      } else {
        return NextResponse.json(
          { success: false, message: "Tags must be an array of strings." },
          { status: 400 }
        );
      }
    }

    await link.save();

    return NextResponse.json(
      { success: true, message: "Short link updated successfully." },
      { status: 200 }
    );

  } catch (err) {
    console.error("PUT links API error:", err);
    return NextResponse.json(
      { success: false, message: err?.message || "Internal Server Error" },
      { status: 550 }
    );
  }
}

// DELETE: Safely delete a link owned by the user
export async function DELETE(request) {
  try {
    await connectionToDatabase();

    const user = await getUserFromSession();
    if (!user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized." },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const shorturl = searchParams.get("shorturl")?.toLowerCase().trim();

    if (!shorturl) {
      return NextResponse.json(
        { success: false, message: "Short URL alias is required for deletion." },
        { status: 400 }
      );
    }

    // 1. Find the link mapping
    const link = await Link.findOne({ shorturl });
    if (!link) {
      return NextResponse.json(
        { success: false, message: "Short link not found." },
        { status: 404 }
      );
    }

    // 2. Validate Ownership
    if (!link.userId || link.userId.toString() !== user._id.toString()) {
      return NextResponse.json(
        { success: false, message: "Forbidden: You do not own this link." },
        { status: 403 }
      );
    }

    // 3. Delete link and clean up click analytics
    await Link.deleteOne({ _id: link._id });
    await Click.deleteMany({ linkId: link._id });

    return NextResponse.json(
      { success: true, message: "Short URL and associated click data deleted successfully." },
      { status: 200 }
    );

  } catch (err) {
    console.error("DELETE link API error:", err);
    return NextResponse.json(
      { success: false, message: err?.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}
