export function parseUserAgent(uaString) {
  if (!uaString) {
    return { device: "Desktop", browser: "Unknown", os: "Unknown", isBot: false };
  }

  const ua = uaString.toLowerCase();

  // 1. Detect bots and crawlers
  const botKeywords = [
    "bot", "spider", "crawler", "lighthouse", "semrush", "ahrefs", 
    "googlebot", "bingbot", "yandexbot", "baiduspider", "pingdom", "uptime"
  ];
  const isBot = botKeywords.some(keyword => ua.includes(keyword));

  // 2. Detect Operating System
  let os = "Other";
  if (ua.includes("windows")) os = "Windows";
  else if (ua.includes("macintosh") || ua.includes("mac os x")) os = "macOS";
  else if (ua.includes("iphone") || ua.includes("ipad") || ua.includes("ipod")) os = "iOS";
  else if (ua.includes("android")) os = "Android";
  else if (ua.includes("linux")) os = "Linux";

  // 3. Detect Browser
  let browser = "Other";
  if (ua.includes("firefox")) browser = "Firefox";
  else if (ua.includes("chrome") && !ua.includes("chromium") && !ua.includes("edg")) browser = "Chrome";
  else if (ua.includes("safari") && !ua.includes("chrome") && !ua.includes("chromium")) browser = "Safari";
  else if (ua.includes("edg")) browser = "Edge";
  else if (ua.includes("opr") || ua.includes("opera")) browser = "Opera";
  else if (ua.includes("msie") || ua.includes("trident")) browser = "Internet Explorer";

  // 4. Detect Device Type
  let device = "Desktop";
  if (ua.includes("ipad") || (ua.includes("android") && !ua.includes("mobile"))) {
    device = "Tablet";
  } else if (ua.includes("mobile") || ua.includes("iphone") || ua.includes("ipod")) {
    device = "Mobile";
  }

  return { device, browser, os, isBot };
}
