const SHORT_LINK_BASE_URL = "https://link-pulse-ten.vercel.app";

export const getShortUrl = (shorturl) => `${SHORT_LINK_BASE_URL}/${shorturl}`;
