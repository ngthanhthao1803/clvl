import admin from "firebase-admin";
import jwt from "jsonwebtoken";
import { env } from "./env.js";
import { AppError } from "../utils/AppError.js";

const GOOGLE_CERTS_URL =
  "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";
const DEFAULT_FIREBASE_PROJECT_ID = "clvl-b4bcf";

let firebaseApp = null;
let adminInitFailed = false;
let cachedGoogleCerts = null;
let cachedGoogleCertsExpiresAt = 0;

export function normalizePrivateKey(rawKey) {
  if (!rawKey || typeof rawKey !== "string") {
    return "";
  }

  let key = rawKey.trim();

  // Strip accidental trailing comma copied from service account JSON
  if (key.endsWith(",")) {
    key = key.slice(0, -1).trim();
  }

  // Strip wrapping matching quotes ("..." or '...')
  while (
    (key.startsWith('"') && key.endsWith('"')) ||
    (key.startsWith("'") && key.endsWith("'"))
  ) {
    key = key.slice(1, -1).trim();
    if (key.endsWith(",")) {
      key = key.slice(0, -1).trim();
    }
  }

  // Handle base64-encoded PEM if someone stored the whole PEM encoded in base64
  if (!key.includes("-----BEGIN")) {
    try {
      const decoded = Buffer.from(key, "base64").toString("utf8").trim();
      if (decoded.includes("-----BEGIN")) {
        key = decoded;
      }
    } catch {
      // Ignore invalid base64
    }
  }

  // Normalize escaped newlines (including double-escaped \\n) and CRLF
  key = key
    .replace(/\\\\n/g, "\n")
    .replace(/\\n/g, "\n")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .trim();

  // Extract clean PEM block if surrounded by extraneous characters
  const pemMatch = key.match(
    /-----BEGIN (?:RSA )?PRIVATE KEY-----[\s\S]*?-----END (?:RSA )?PRIVATE KEY-----/,
  );
  if (pemMatch) {
    key = pemMatch[0];
  }

  return key;
}

export function getFirebaseProjectId() {
  return env.firebaseProjectId || DEFAULT_FIREBASE_PROJECT_ID;
}

export function isFirebaseAdminReady() {
  return Boolean(
    !adminInitFailed &&
      env.firebaseProjectId &&
      env.firebaseClientEmail &&
      env.firebasePrivateKey,
  );
}

export function getFirebaseAdminAuth() {
  if (!isFirebaseAdminReady()) {
    return null;
  }

  if (!firebaseApp) {
    if (admin.apps.length > 0) {
      firebaseApp = admin.apps[0];
    } else {
      try {
        const privateKey = normalizePrivateKey(env.firebasePrivateKey);
        if (!privateKey) {
          adminInitFailed = true;
          return null;
        }

        firebaseApp = admin.initializeApp({
          credential: admin.credential.cert({
            projectId: env.firebaseProjectId,
            clientEmail: env.firebaseClientEmail,
            privateKey,
          }),
        });
      } catch (err) {
        adminInitFailed = true;
        console.warn(
          "[firebaseAdmin] Failed to initialize Firebase Admin SDK; falling back to Google public certificate verification:",
          err?.message || err,
        );
        return null;
      }
    }
  }

  return admin.auth(firebaseApp);
}

async function fetchGooglePublicCerts(forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && cachedGoogleCerts && now < cachedGoogleCertsExpiresAt) {
    return cachedGoogleCerts;
  }

  let response;
  try {
    response = await fetch(GOOGLE_CERTS_URL);
  } catch (err) {
    throw new AppError(
      "Không thể kết nối máy chủ xác thực Google. Vui lòng thử lại sau.",
      503,
    );
  }

  if (!response.ok) {
    throw new AppError(
      "Không thể tải khóa xác thực Google. Vui lòng thử lại sau.",
      503,
    );
  }

  const certs = await response.json();
  const cacheControl = response.headers.get("cache-control") || "";
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSeconds = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;

  cachedGoogleCerts = certs;
  cachedGoogleCertsExpiresAt =
    now + Math.max(60, Math.min(maxAgeSeconds, 86400)) * 1000;

  return certs;
}

export async function verifyFirebaseIdTokenWithPublicCerts(idToken) {
  const projectId = getFirebaseProjectId();
  const decodedComplete = jwt.decode(idToken, { complete: true });

  if (
    !decodedComplete ||
    typeof decodedComplete !== "object" ||
    !decodedComplete.header ||
    decodedComplete.header.alg !== "RS256" ||
    typeof decodedComplete.header.kid !== "string" ||
    !decodedComplete.header.kid
  ) {
    throw new AppError(
      "Phiên đăng nhập Google không hợp lệ. Vui lòng thử lại.",
      401,
    );
  }

  const kid = decodedComplete.header.kid;
  let certs = await fetchGooglePublicCerts(false);
  let publicKey = certs[kid];

  // Key may have rotated since cache fill; retry once with a fresh fetch
  if (!publicKey) {
    certs = await fetchGooglePublicCerts(true);
    publicKey = certs[kid];
  }

  if (!publicKey) {
    throw new AppError(
      "Không tìm thấy khóa xác thực cho phiên đăng nhập Google. Vui lòng thử lại.",
      401,
    );
  }

  let payload;
  try {
    payload = jwt.verify(idToken, publicKey, {
      algorithms: ["RS256"],
      audience: projectId,
      issuer: `https://securetoken.google.com/${projectId}`,
      clockTolerance: 60,
    });
  } catch (err) {
    throw new AppError(
      "Phiên đăng nhập Google không hợp lệ hoặc đã hết hạn. Vui lòng thử lại.",
      401,
    );
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  if (
    !payload ||
    typeof payload !== "object" ||
    typeof payload.sub !== "string" ||
    payload.sub.length === 0 ||
    payload.sub.length > 128 ||
    typeof payload.iat !== "number" ||
    payload.iat > nowSeconds + 300 ||
    (payload.auth_time !== undefined &&
      (typeof payload.auth_time !== "number" ||
        payload.auth_time > nowSeconds + 300))
  ) {
    throw new AppError(
      "Phiên đăng nhập Google không hợp lệ. Vui lòng thử lại.",
      401,
    );
  }

  return {
    ...payload,
    uid: payload.sub,
  };
}

export async function verifyFirebaseIdToken(idToken) {
  const firebaseAuth = getFirebaseAdminAuth();

  if (firebaseAuth) {
    try {
      return await firebaseAuth.verifyIdToken(idToken);
    } catch (err) {
      const code = String(err?.code || "");
      // Standard Firebase token validation errors should immediately return 401
      if (
        code.startsWith("auth/id-token-") ||
        code === "auth/argument-error" ||
        code === "auth/invalid-id-token" ||
        code === "auth/user-disabled"
      ) {
        throw new AppError(
          "Phiên đăng nhập Google không hợp lệ hoặc đã hết hạn. Vui lòng thử lại.",
          401,
        );
      }

      // Unexpected Admin SDK failure (e.g. credential/IAM issue): fall back to public certs
      console.warn(
        "[firebaseAdmin] firebaseAuth.verifyIdToken failed unexpectedly; falling back to Google public certificate verification:",
        err?.message || err,
      );
    }
  }

  return verifyFirebaseIdTokenWithPublicCerts(idToken);
}
