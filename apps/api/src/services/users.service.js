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
    isActive: user.isActive !== false,
    deletedAt: user.deletedAt ?? null,
    lastActiveAt: user.lastActiveAt,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export async function upsertFirebaseUser(firebaseProfile) {
  const uid = String(firebaseProfile.uid || "").trim();
  if (!uid) {
    throw new AppError("Thông tin tài khoản Google không hợp lệ", 401);
  }

  const normalizedEmail = firebaseProfile.email
    ? String(firebaseProfile.email).trim().toLowerCase()
    : "";
  const fallbackName =
    (firebaseProfile.name && String(firebaseProfile.name).trim()) ||
    (normalizedEmail ? normalizedEmail.split("@")[0] : "") ||
    "Player";
  const avatar = firebaseProfile.picture
    ? String(firebaseProfile.picture).trim()
    : "";

  // 1. Find existing user by firebaseUid
  let user = await User.findOne({ firebaseUid: uid });

  // 2. If not found by firebaseUid, link an existing account with the same verified email
  //    (avoids Mongo E11000 duplicate key 500 when an email/password user logs in with Google)
  if (!user && normalizedEmail) {
    const existingByEmail = await User.findOne({ email: normalizedEmail });
    if (existingByEmail) {
      if (existingByEmail.isActive === false) {
        throw new AppError("Tài khoản của bạn đã bị vô hiệu hóa", 403);
      }

      if (firebaseProfile.emailVerified === false) {
        throw new AppError(
          "Email này đã được đăng ký trước đó. Vui lòng đăng nhập bằng Email và mật khẩu.",
          409,
        );
      }

      const updates = {
        firebaseUid: uid,
        lastActiveAt: new Date(),
      };
      if (!existingByEmail.avatar && avatar) {
        updates.avatar = avatar;
      }

      user = await User.findByIdAndUpdate(
        existingByEmail._id,
        { $set: updates },
        { new: true },
      );
      return user;
    }
  }

  // 3. Existing Firebase user: enforce active status and preserve custom profile edits
  if (user) {
    if (user.isActive === false) {
      throw new AppError("Tài khoản của bạn đã bị vô hiệu hóa", 403);
    }

    const updates = {
      lastActiveAt: new Date(),
    };
    if (!user.email && normalizedEmail) {
      const emailOwner = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: user._id },
      }).select("_id");
      if (!emailOwner) {
        updates.email = normalizedEmail;
      }
    }
    if (!user.avatar && avatar) {
      updates.avatar = avatar;
    }
    if (!user.name && fallbackName) {
      updates.name = fallbackName.slice(0, 80);
    }

    user = await User.findByIdAndUpdate(
      user._id,
      { $set: updates },
      { new: true },
    );
    return user;
  }

  // 4. First-time user via Google/Firebase
  const createPayload = {
    firebaseUid: uid,
    name: fallbackName.slice(0, 80),
    lastActiveAt: new Date(),
    isActive: true,
    deletedAt: null,
    totalMatches: 0,
    reputation: 100,
  };
  if (normalizedEmail) {
    createPayload.email = normalizedEmail;
  }
  if (avatar) {
    createPayload.avatar = avatar;
  }

  try {
    user = await User.create(createPayload);
    return user;
  } catch (err) {
    if (err?.code === 11000) {
      const racedUser = await User.findOne(
        normalizedEmail
          ? { $or: [{ firebaseUid: uid }, { email: normalizedEmail }] }
          : { firebaseUid: uid },
      );
      if (racedUser) {
        if (racedUser.isActive === false) {
          throw new AppError("Tài khoản của bạn đã bị vô hiệu hóa", 403);
        }
        return racedUser;
      }
    }
    throw err;
  }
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
