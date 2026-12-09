// Latest Instagram posts for the homepage "Follow Along" section.
//
// Fetches the Behold JSON feed (https://behold.so/docs/json-feeds) and trims it
// to what the page needs. Vercel's CDN keeps the response for 12 hours, so
// Behold sees a handful of requests a day however many people visit. That
// keeps us inside Behold's free plan (1,200 feed requests a month).

const FEED_URL = 'https://feeds.behold.so/WSfuM8vA4KaYPXlu5TdL';

// Instagram timestamps look like 2026-12-09T15:04:05+0000; add the colon
// so every browser can parse them.
const isoTime = (t) => String(t || '').replace(/([+-]\d{2})(\d{2})$/, '$1:$2');

const pickImage = (sizes, order) => {
  for (const key of order) {
    if (sizes && sizes[key] && sizes[key].mediaUrl) return sizes[key].mediaUrl;
  }
  return null;
};

export async function GET() {
  try {
    const res = await fetch(FEED_URL);
    if (!res.ok) throw new Error(`Behold responded ${res.status}`);
    const feed = await res.json();

    const posts = (feed.posts || [])
      .map((p) => ({
        url: p.permalink,
        time: isoTime(p.timestamp),
        // Collapse blank lines so more of the caption fits the clamped box.
        caption: (p.prunedCaption || p.caption || '').replace(/\n\s*\n+/g, '\n').trim(),
        alt: p.altText || '',
        // Behold leaves isReel unset on this account's videos, so badge any video.
        isReel: Boolean(p.isReel) || p.mediaType === 'VIDEO',
        image: pickImage(p.sizes, ['large', 'medium', 'full']) || p.thumbnailUrl || p.mediaUrl,
        thumb: pickImage(p.sizes, ['small', 'medium', 'large']) || p.thumbnailUrl || p.mediaUrl,
      }))
      .filter((p) => p.url && p.image)
      .slice(0, 6);

    return Response.json(
      { posts },
      { headers: { 'Cache-Control': 'public, s-maxage=43200, stale-while-revalidate=86400' } }
    );
  } catch (err) {
    console.error('instagram feed:', err.message);
    // Short cache so a Behold hiccup doesn't hide the section for long.
    return Response.json(
      { posts: [] },
      { status: 502, headers: { 'Cache-Control': 'public, s-maxage=300' } }
    );
  }
}
