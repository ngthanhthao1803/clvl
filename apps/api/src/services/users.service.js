import { User } from "../models/User.js";
import { AppError } from "../utils/AppError.js";

export function toUserDto(user) {
  if (!user) {
    return null;
  }

  let avatar = user.avatar;
  if (!avatar) {
    if (user.gender === "female") {
      avatar = "/images/avatars/warrior-female.jpg";
    } else if (user.gender === "male") {
      avatar = "/images/avatars/warrior-male.jpg";
    }
  }

  return {
    id: user._id.toString(),
    firebaseUid: user.firebaseUid,
    name: user.name,
    email: user.email,
    phone: user.phone || "",
    avatar,
    bio: user.bio,
    gender: user.gender,
    skillLevel: user.skillLevel,
    dominantHand: user.dominantHand,
    preferredPosition: user.preferredPosition,
    city: user.city,
    district: user.district,
    playSchedule: user.playSchedule,
    rating: user.rating,
    reputation: user.reputation,
    totalMatches: user.totalMatches,
    role: user.role,
    bankAccount: user.bankAccount ?? {
      bankId: "",
      bankName: "",
      accountNumber: "",
      accountHolder: "",
    },
    isVerifiedHost: Boolean(user.isVerifiedHost),
    hostedMatchesCount: user.hostedMatchesCount ?? 0,
    lastActiveAt: user.lastActiveAt,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export async function upsertFirebaseUser(firebaseProfile) {
  const payload = {
    firebaseUid: firebaseProfile.uid,
    name:
      firebaseProfile.name ?? firebaseProfile.email?.split("@")[0] ?? "Player",
    email: firebaseProfile.email,
    avatar: firebaseProfile.picture ?? undefined,
    lastActiveAt: new Date(),
    isActive: true,
    deletedAt: null,
  };

  if (!payload.avatar) {
    delete payload.avatar;
  }

  const user = await User.findOneAndUpdate(
    { firebaseUid: firebaseProfile.uid },
    { $set: payload, $setOnInsert: { totalMatches: 0, reputation: 100 } },
    { new: true, upsert: true },
  );

  return user;
}

export async function getUserById(userId) {
  const user = await User.findOne({ _id: userId, isActive: true });
  if (!user) {
    throw new AppError("User not found", 404);
  }
  return user;
}

export async function updateMe(userId, updates) {
  if (updates.gender) {
    const existing = await User.findById(userId);
    if (existing && (!existing.avatar || existing.avatar.includes("/images/avatars/warrior-"))) {
      if (updates.gender === "female") {
        updates.avatar = "/images/avatars/warrior-female.jpg";
      } else if (updates.gender === "male") {
        updates.avatar = "/images/avatars/warrior-male.jpg";
      }
    }
  }

  const user = await User.findOneAndUpdate(
    { _id: userId, isActive: true },
    { $set: updates },
    { new: true, runValidators: true },
  );

  if (!user) {
    throw new AppError("User not found", 404);
  }

  return user;
}

export async function listPlayers(filters = {}) {
  const query = { isActive: true };

  if (filters.city) query.city = filters.city;
  if (filters.district) query.district = filters.district;
  if (filters.skillLevel) query.skillLevel = filters.skillLevel;

  return User.find(query)
    .sort({ reputation: -1, rating: -1, createdAt: -1 })
    .limit(50);
}

export async function deactivateMe(userId) {
  const existing = await User.findOne({ _id: userId, isActive: true });
  if (!existing) {
    throw new AppError("User not found", 404);
  }

  // Ẩn danh hóa và xóa sạch dữ liệu cá nhân theo quyền xóa dữ liệu (Luật 91/2025/QH15)
  const anonymizedEmail = `deleted_${existing._id.toString()}_${Date.now()}@deleted.local`;

  const user = await User.findByIdAndUpdate(
    existing._id,
    {
      $set: {
        isActive: false,
        deletedAt: new Date(),
        name: "Người dùng đã xóa tài khoản",
        email: anonymizedEmail,
        phone: "",
        avatar: "",
        bio: "",
        district: "",
        playSchedule: [],
        bankAccount: {
          bankId: "",
          bankName: "",
          accountNumber: "",
          accountHolder: "",
        },
      },
      $unset: {
        firebaseUid: 1,
        password: 1,
      },
    },
    { new: true },
  );

  return user;
}
