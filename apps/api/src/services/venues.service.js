import mongoose from "mongoose";
import { Venue } from "../models/Venue.js";
import { AppError } from "../utils/AppError.js";
import { readFile } from "node:fs/promises";

function normalizeText(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .trim();
}

const VIETNAMESE_MAP = {
  a: "[aàáảãạăằắẳẵặâầấẩẫậ]",
  e: "[eèéẻẽẹêềếểễệ]",
  i: "[iìíỉĩị]",
  o: "[oòóỏõọôồốổỗộơờớởỡợ]",
  u: "[uùúủũụưừứửữự]",
  y: "[yỳýỷỹỵ]",
  d: "[dđ]",
};

function toVietnameseRegexPattern(str) {
  const norm = normalizeText(str);
  return norm
    .split("")
    .map((char) => {
      if (VIETNAMESE_MAP[char]) return VIETNAMESE_MAP[char];
      if (/[.*+?^${}()|[\]\\]/.test(char)) return "\\" + char;
      return char;
    })
    .join("");
}

function extractDistrict(entry) {
  const text = [
    entry.neighborhood,
    entry.address,
    entry.searchString,
    entry.state,
  ]
    .filter(Boolean)
    .join(" ");

  const match = text.match(
    /(Quận\s+\d+|Quận\s+[A-Za-zÀ-ỹ]+|Huyện\s+[A-Za-zÀ-ỹ\s]+|Thành phố\s+[A-Za-zÀ-ỹ\s]+|TP\.\s*Thủ Đức|Thủ Đức|Bình Thạnh|Tân Bình|Tân Phú|Gò Vấp|Phú Nhuận|Bình Tân|Hóc Môn|Bình Chánh|Củ Chi|Nhà Bè|Cầu Giấy|Đống Đa|Ba Đình|Hai Bà Trưng|Hoàn Kiếm|Thanh Xuân|Tây Hồ|Long Biên|Nam Từ Liêm|Bắc Từ Liêm|Hà Đông|Hoàng Mai)/i,
  );

  if (match) {
    const d = match[0].trim();
    if (d.toLowerCase() === "thủ đức") return "TP. Thủ Đức";
    return d;
  }

  return entry.neighborhood || entry.state || "Quận 10";
}

function sanitizeVenueOutput(v) {
  if (!v) return v;
  const cleanImages = Array.isArray(v.images)
    ? v.images.filter(
        (img) =>
          typeof img === "string" &&
          !img.includes("googleusercontent.com") &&
          !img.includes("ggpht.com"),
      )
    : [];
  return {
    ...v,
    images: cleanImages,
  };
}

let cachedCourts = null;

export async function getFallbackCourts() {
  if (cachedCourts) return cachedCourts;
  try {
    const COURTS_INFO_PATH = new URL("../../../courts_info.json", import.meta.url);
    const raw = JSON.parse(await readFile(COURTS_INFO_PATH, "utf8"));
    const seen = new Set();
    cachedCourts = [];
    for (const d of raw) {
      if (!d.title) continue;
      const text = normalizeText(
        [d.title, d.categoryName, ...(d.categories ?? [])].join(" "),
      );
      if (!text.includes("cau long") && !text.includes("badminton")) continue;
      const normName = normalizeText(d.title);
      if (seen.has(normName)) continue;
      seen.add(normName);

      const lat = d.location?.lat ? Number(d.location.lat) : undefined;
      const lng = d.location?.lng ? Number(d.location.lng) : undefined;
      const hasGeo =
        typeof lat === "number" &&
        !Number.isNaN(lat) &&
        typeof lng === "number" &&
        !Number.isNaN(lng);

      const address = (d.address || d.street || d.title).trim();
      const district = extractDistrict(d);
      let city = d.city || "Hồ Chí Minh";
      if (
        city.includes("Hồ Chí Minh") ||
        city.includes("HCM") ||
        city.includes("SG")
      ) {
        city = "Hồ Chí Minh";
      }

      cachedCourts.push({
        _id: d.placeId || normName.replace(/\s+/g, "-"),
        id: d.placeId || normName.replace(/\s+/g, "-"),
        name: d.title.trim(),
        address,
        district,
        city,
        rating: Number(d.totalScore) || 4.6,
        reviewCount: Number(d.reviewsCount) || 12,
        courtCount: Number(d.courtCount) || 4,
        openingHours: { open: "06:00", close: "22:30" },
        priceRange: { min: 70000, max: 130000 },
        // Không hotlink ảnh và số điện thoại cào tự động từ bên thứ ba chưa xác minh
        images: [],
        phone: "",
        isCommunityUnverified: true,
        latitude: hasGeo ? lat : undefined,
        longitude: hasGeo ? lng : undefined,
        location: hasGeo
          ? { type: "Point", coordinates: [lng, lat] }
          : undefined,
        googleMapsUrl:
          d.url ||
          `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            d.title + " " + address,
          )}`,
        isActive: true,
      });
    }
    return cachedCourts;
  } catch {
    return [];
  }
}

export async function createVenue(ownerId, payload) {
  const doc = { ...payload, owner: ownerId };
  if (
    typeof doc.latitude === "number" &&
    typeof doc.longitude === "number" &&
    !Number.isNaN(doc.latitude) &&
    !Number.isNaN(doc.longitude)
  ) {
    doc.location = {
      type: "Point",
      coordinates: [doc.longitude, doc.latitude],
    };
  }
  return Venue.create(doc);
}

export async function listVenues(filters = {}) {
  const query = { isActive: true };
  const limit = Math.min(Number(filters.limit) || 20, 2500);

  if (filters.city) query.city = new RegExp(filters.city, "i");
  if (filters.district) query.district = new RegExp(filters.district, "i");

  const rawSearch = String(filters.q ?? "").trim();
  const search = normalizeText(rawSearch);

  try {
    let venues;

    if (rawSearch) {
      // 1. Regex with Vietnamese accent-insensitivity
      const vnPattern = toVietnameseRegexPattern(rawSearch);
      const regex = new RegExp(vnPattern, "i");
      venues = await Venue.find({
        ...query,
        $or: [{ name: regex }, { address: regex }, { district: regex }],
      })
        .sort({ rating: -1, reviewCount: -1 })
        .limit(limit)
        .lean();

      // 2. Normalized text matching fallback for diacritic-free typing (e.g. "ky hoa" -> "Kỳ Hòa")
      if (venues.length < limit) {
        const candidates = await Venue.find(query)
          .sort({ rating: -1, reviewCount: -1 })
          .limit(2500)
          .lean();

        const existingIds = new Set(venues.map((v) => v._id.toString()));
        for (const candidate of candidates) {
          if (venues.length >= limit) break;
          if (existingIds.has(candidate._id.toString())) continue;

          const haystack = [
            candidate.name,
            candidate.address,
            candidate.district,
            candidate.city,
          ]
            .map(normalizeText)
            .join(" ");

          if (haystack.includes(search)) {
            venues.push(candidate);
            existingIds.add(candidate._id.toString());
          }
        }
      }
    } else {
      venues = await Venue.find(query)
        .sort({ rating: -1, reviewCount: -1, createdAt: -1 })
        .limit(limit)
        .lean();
    }

    // 3. Resilient fallback if DB was empty
    if (!venues || venues.length === 0) {
      const fallbackList = await getFallbackCourts();
      const filteredFallback = fallbackList.filter((v) => {
        if (
          filters.district &&
          !normalizeText(v.district).includes(normalizeText(filters.district))
        ) {
          return false;
        }
        if (
          filters.city &&
          !normalizeText(v.city).includes(normalizeText(filters.city))
        ) {
          return false;
        }
        if (search) {
          const haystack = [v.name, v.address, v.district, v.city]
            .map(normalizeText)
            .join(" ");
          return haystack.includes(search);
        }
        return true;
      });
      return filteredFallback.slice(0, limit);
    }

    // Enrich any DB venue missing coordinates with fallback court coordinates
    const needsGeoEnrich = venues.some((v) => !v.latitude || !v.longitude);
    let fallbackByName = null;
    if (needsGeoEnrich) {
      const fallbackList = await getFallbackCourts();
      fallbackByName = new Map(
        fallbackList.map((f) => [normalizeText(f.name), f]),
      );
    }

    return venues.map((v) => {
      let enriched = v;
      if (fallbackByName && (!v.latitude || !v.longitude)) {
        const match = fallbackByName.get(normalizeText(v.name));
        if (match?.latitude && match?.longitude) {
          enriched = {
            ...v,
            latitude: match.latitude,
            longitude: match.longitude,
            googleMapsUrl: v.googleMapsUrl || match.googleMapsUrl,
          };
        }
      }
      return sanitizeVenueOutput(enriched);
    });
  } catch (error) {
    console.warn(
      "MongoDB query failed, falling back to JSON venues:",
      error.message,
    );
    const fallbackList = await getFallbackCourts();
    const filteredFallback = fallbackList.filter((v) => {
      if (
        filters.district &&
        !normalizeText(v.district).includes(normalizeText(filters.district))
      ) {
        return false;
      }
      if (search) {
        const haystack = [v.name, v.address, v.district, v.city]
          .map(normalizeText)
          .join(" ");
        return haystack.includes(search);
      }
      return true;
    });
    return filteredFallback.slice(0, limit);
  }
}

export async function getVenueById(venueId) {
  try {
    if (mongoose.Types.ObjectId.isValid(venueId)) {
      const venue = await Venue.findOne({
        _id: venueId,
        isActive: true,
      })
        .populate("owner")
        .lean();
      if (venue) {
        return sanitizeVenueOutput(venue);
      }
    }
  } catch {}

  const fallbackList = await getFallbackCourts();
  const found = fallbackList.find(
    (v) =>
      String(v.id) === String(venueId) ||
      String(v._id) === String(venueId) ||
      normalizeText(v.name) === normalizeText(venueId),
  );
  if (found) {
    return found;
  }

  throw new AppError("Venue not found", 404);
}

export async function updateVenue(ownerId, venueId, updates) {
  const payload = { ...updates };
  if (
    typeof payload.latitude === "number" &&
    typeof payload.longitude === "number" &&
    !Number.isNaN(payload.latitude) &&
    !Number.isNaN(payload.longitude)
  ) {
    payload.location = {
      type: "Point",
      coordinates: [payload.longitude, payload.latitude],
    };
  }
  const venue = await Venue.findOneAndUpdate(
    { _id: venueId, owner: ownerId, isActive: true },
    { $set: payload },
    { new: true, runValidators: true },
  );
  if (!venue) {
    throw new AppError("Venue not found or not owned by this user", 404);
  }
  return venue;
}

export async function deleteVenue(ownerId, venueId) {
  const venue = await Venue.findOneAndUpdate(
    { _id: venueId, owner: ownerId, isActive: true },
    { $set: { isActive: false } },
    { new: true },
  );

  if (!venue) {
    throw new AppError("Venue not found or not owned by this user", 404);
  }

  return venue;
}
