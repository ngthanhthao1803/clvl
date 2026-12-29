import type { Metadata } from "next";

const siteUrl = "https://danhcaulong.com";

type VenueLayoutProps = {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
};

async function fetchVenueForSeo(venueId: string) {
  const apiBase =
    process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:5002/api/v1";
  try {
    const res = await fetch(`${apiBase}/venues/${encodeURIComponent(venueId)}`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(3500),
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data?.venue ?? null;
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id: venueId } = await params;
  const venue = await fetchVenueForSeo(venueId);

  if (!venue) {
    return {
      title: "Chi tiết sân cầu lông",
      description:
        "Tra cứu địa chỉ, bản đồ chỉ đường, giá sân tham khảo và các kèo cầu lông đang mở tại danhcaulong.com.",
    };
  }

  const locationPart = [venue.district, venue.city].filter(Boolean).join(", ");
  const minPrice = (venue.priceRange?.min ?? 70000).toLocaleString("vi-VN");
  const maxPrice = (venue.priceRange?.max ?? 130000).toLocaleString("vi-VN");
  const open = venue.openingHours?.open || "06:00";
  const close = venue.openingHours?.close || "22:30";
  const courts = venue.courtCount || 4;

  const title = locationPart
    ? `${venue.name} - Sân cầu lông ${locationPart}`
    : `${venue.name} - Sân cầu lông`;

  const description = `${venue.name}${venue.address ? ` (${venue.address})` : ""}: ${courts} sân thảm, mở cửa ${open}–${close}, giá tham khảo ${minPrice}–${maxPrice}đ/giờ. Xem bản đồ chỉ đường và kèo cầu lông đang mở tại danhcaulong.com.`;

  const canonicalUrl = `${siteUrl}/venues/${encodeURIComponent(venueId)}`;

  return {
    title,
    description,
    keywords: [
      venue.name,
      venue.district ? `sân cầu lông ${venue.district}` : "sân cầu lông",
      venue.district ? `đánh cầu lông ${venue.district}` : "đánh cầu lông",
      venue.city ? `sân cầu lông ${venue.city}` : "sân cầu lông Việt Nam",
      "ghép kèo cầu lông",
      "danhcaulong.com",
    ],
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: `${title} | Đánh Cầu Lông`,
      description,
      url: canonicalUrl,
      siteName: "Đánh Cầu Lông - danhcaulong.com",
      images: [
        {
          url: `${siteUrl}/images/covers/badminton.jpg`,
          width: 1200,
          height: 630,
          alt: venue.name,
        },
      ],
      locale: "vi_VN",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | Đánh Cầu Lông`,
      description,
      images: [`${siteUrl}/images/covers/badminton.jpg`],
    },
  };
}

export default async function VenueDetailLayout({
  children,
  params,
}: VenueLayoutProps) {
  const { id: venueId } = await params;
  const venue = await fetchVenueForSeo(venueId);

  const canonicalUrl = `${siteUrl}/venues/${encodeURIComponent(venueId)}`;

  const jsonLdVenue = venue
    ? {
        "@context": "https://schema.org",
        "@type": "SportsActivityLocation",
        name: venue.name,
        url: canonicalUrl,
        sport: "Badminton",
        address: {
          "@type": "PostalAddress",
          streetAddress: venue.address || venue.name,
          addressLocality: venue.district || "",
          addressRegion: venue.city || "Hồ Chí Minh",
          addressCountry: "VN",
        },
        ...(typeof venue.latitude === "number" &&
        typeof venue.longitude === "number"
          ? {
              geo: {
                "@type": "GeoCoordinates",
                latitude: venue.latitude,
                longitude: venue.longitude,
              },
            }
          : {}),
        priceRange: `${(venue.priceRange?.min ?? 70000).toLocaleString("vi-VN")}–${(venue.priceRange?.max ?? 130000).toLocaleString("vi-VN")} VND`,
        openingHours: `Mo-Su ${venue.openingHours?.open || "06:00"}-${venue.openingHours?.close || "22:30"}`,
        ...(venue.rating
          ? {
              aggregateRating: {
                "@type": "AggregateRating",
                ratingValue: Number(venue.rating).toFixed(1),
                reviewCount: Math.max(1, Number(venue.reviewCount) || 10),
                bestRating: "5",
                worstRating: "1",
              },
            }
          : {}),
      }
    : null;

  const jsonLdBreadcrumb = venue
    ? {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Trang chủ",
            item: siteUrl,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Bản đồ sân cầu lông",
            item: `${siteUrl}/?tab=map`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: venue.name,
            item: canonicalUrl,
          },
        ],
      }
    : null;

  return (
    <>
      {jsonLdVenue && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdVenue) }}
        />
      )}
      {jsonLdBreadcrumb && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdBreadcrumb) }}
        />
      )}
      {children}
    </>
  );
}
