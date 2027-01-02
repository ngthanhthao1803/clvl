import type { MetadataRoute } from "next";

export const revalidate = 3600;

const siteUrl = "https://danhcaulong.com";

async function fetchJsonSafe(url: string) {
  try {
    const res = await fetch(url, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const apiBase =
    process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:5002/api/v1";

  const staticEntries: MetadataRoute.Sitemap = [
    {
      url: siteUrl,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${siteUrl}/my-sessions`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.6,
    },
    {
      url: `${siteUrl}/terms`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: `${siteUrl}/privacy`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.3,
    },
  ];

  const [venuesJson, sessionsJson] = await Promise.all([
    fetchJsonSafe(`${apiBase}/venues?limit=2500`),
    fetchJsonSafe(`${apiBase}/sessions?status=open`),
  ]);

  const seenUrls = new Set(staticEntries.map((e) => e.url));
  const dynamicEntries: MetadataRoute.Sitemap = [];

  const venues = Array.isArray(venuesJson?.data?.venues)
    ? venuesJson.data.venues
    : [];
  for (const venue of venues) {
    const id = String(venue.id ?? venue._id ?? "").trim();
    if (!id) continue;
    const url = `${siteUrl}/venues/${encodeURIComponent(id)}`;
    if (seenUrls.has(url)) continue;
    seenUrls.add(url);
    dynamicEntries.push({
      url,
      lastModified: venue.updatedAt ? new Date(venue.updatedAt) : now,
      changeFrequency: "weekly",
      priority: 0.8,
    });
  }

  const sessions = Array.isArray(sessionsJson?.data?.sessions)
    ? sessionsJson.data.sessions
    : [];
  const nowMs = now.getTime();
  for (const session of sessions) {
    const id = String(session.id ?? session._id ?? session.slug ?? "").trim();
    if (!id) continue;
    const startMs = new Date(session.datetime).getTime();
    const endMs = startMs + (Number(session.duration) || 120) * 60 * 1000;
    // Chỉ index các kèo đang mở chưa kết thúc để tránh trang kèo cũ loãng sitemap
    if (!Number.isNaN(endMs) && endMs < nowMs) continue;

    const url = `${siteUrl}/sessions/${encodeURIComponent(id)}`;
    if (seenUrls.has(url)) continue;
    seenUrls.add(url);
    dynamicEntries.push({
      url,
      lastModified: session.updatedAt ? new Date(session.updatedAt) : now,
      changeFrequency: "daily",
      priority: 0.7,
    });
  }

  return [...staticEntries, ...dynamicEntries];
}
