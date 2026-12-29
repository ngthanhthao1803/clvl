"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Sparkles,
  Lock,
  Mail,
  User,
  Phone,
  Eye,
  EyeOff,
  MapPin,
  Trophy,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { authApi } from "@/lib/api";
import { useAuthStore } from "@/stores/auth-store";
import { GoogleLoginButton } from "@/components/auth/GoogleLoginButton";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { VIETNAM_PROVINCES, getDistricts, DEFAULT_PROVINCE } from "@/lib/vietnam-locations";
import { SKILL_OPTIONS } from "@/lib/skills";

function AuthFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectPath = searchParams.get("redirect") || "/";

  const { user, setSession } = useAuthStore();
  const [tab, setTab] = useState<"login" | "register">("login");
  const [isInAppBrowser, setIsInAppBrowser] = useState(false);

  useEffect(() => {
    if (typeof navigator !== "undefined") {
      const ua = navigator.userAgent || "";
      const inApp = /FBAN|FBAV|Messenger|Zalo|TikTok|BytedanceWebview|Instagram|Line/i.test(
        ua,
      );
      if (inApp) {
        setIsInAppBrowser(true);
        setTab("register");
      }
    }
  }, []);

  // Login form state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Register form state
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [regPhone, setRegPhone] = useState("");
  const [regGender, setRegGender] = useState<"male" | "female" | "prefer_not_say">("male");
  const [regSkillLevel, setRegSkillLevel] = useState("TB");
  const [regCity, setRegCity] = useState(DEFAULT_PROVINCE);
  const [regDistrict, setRegDistrict] = useState("Quận 10");
  const [isCustomDistrict, setIsCustomDistrict] = useState(false);
  const [regCustomDistrict, setRegCustomDistrict] = useState("");
  const [agreedPolicies, setAgreedPolicies] = useState(true);

  const currentDistricts = getDistricts(regCity);

  const handleCityChange = (newCity: string) => {
    setRegCity(newCity);
    const districts = getDistricts(newCity);
    setRegDistrict(districts[0] || "");
    setIsCustomDistrict(false);
    setRegCustomDistrict("");
  };

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // If already logged in
  if (user) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-5 rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h2 className="text-xl font-bold text-slate-900">
          Bạn đã đăng nhập rồi
        </h2>
        <p className="text-xs text-slate-500">
          Xin chào <strong>{user.name}</strong> ({user.email}). Bạn có thể tiếp
          tục khám phá các buổi chơi cầu lông.
        </p>
        <div className="flex w-full flex-col gap-2">
          <button
            type="button"
            onClick={() => router.push(redirectPath as any)}
            className="w-full rounded-2xl bg-emerald-500 py-3 text-xs font-bold text-white hover:bg-emerald-600 transition"
          >
            Tiếp tục đến trang yêu cầu
          </button>
          <Link
            href="/explore"
            className="w-full rounded-2xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            Khám phá sân đấu
          </Link>
        </div>
      </div>
    );
  }

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!loginEmail.trim() || !loginPassword) {
      setErrorMsg("Vui lòng nhập đầy đủ email và mật khẩu.");
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.login({
        email: loginEmail.trim(),
        password: loginPassword,
      });

      const { user, token } = res.data.data;
      setSession({ user, token });
      setSuccessMsg("Đăng nhập thành công! Đang chuyển hướng...");
      setTimeout(() => {
        router.replace(redirectPath as any);
      }, 500);
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        "Đăng nhập không thành công. Vui lòng kiểm tra lại email hoặc mật khẩu.";
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!regName.trim() || !regEmail.trim() || !regPassword) {
      setErrorMsg("Vui lòng nhập đầy đủ họ tên, email và mật khẩu.");
      return;
    }

    if (regPassword.length < 6) {
      setErrorMsg("Mật khẩu phải có ít nhất 6 ký tự.");
      return;
    }

    if (!agreedPolicies) {
      setErrorMsg(
        "Vui lòng đồng ý với Điều khoản sử dụng và Chính sách bảo mật trước khi tạo tài khoản.",
      );
      return;
    }

    setLoading(true);
    try {
      const finalDistrict = isCustomDistrict
        ? regCustomDistrict.trim() || "Chung"
        : regDistrict;

      const res = await authApi.register({
        name: regName.trim(),
        email: regEmail.trim(),
        password: regPassword,
        phone: regPhone.trim(),
        gender: regGender,
        skillLevel: regSkillLevel,
        district: finalDistrict,
        city: regCity,
      });

      const { user, token } = res.data.data;
      setSession({ user, token });
      setSuccessMsg("Tạo tài khoản thành công! Đang chuyển hướng...");
      setTimeout(() => {
        router.replace(redirectPath as any);
      }, 500);
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        "Tạo tài khoản không thành công. Email này có thể đã được sử dụng.";
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md animate-fadeUp">
      {/* Brand Logo & Header Info */}
      <div className="text-center mb-6">
        <div className="flex justify-center mb-4">
          <BrandLogo size="lg" />
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-emerald-700">
          <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
          <span>Cộng Đồng Cầu Lông CLVL</span>
        </div>
        <h1 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
          {tab === "login" ? "Chào Mừng Trở Lại" : "Tạo Tài Khoản Người Chơi"}
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          {tab === "login"
            ? "Đăng nhập để đặt sân, tham gia ghép kèo và tích lũy uy tín"
            : "Chỉ mất 30 giây để tạo hồ sơ và sẵn sàng lên sân thi đấu"}
        </p>
      </div>

      {/* Main Form Box */}
      <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8">
        {/* In-App Browser Helper Notice (Zalo / Facebook / TikTok Ads) */}
        {isInAppBrowser && (
          <div className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-3 text-xs text-emerald-900 leading-relaxed">
            <span className="font-bold">⚡ Đăng ký nhanh 10 giây:</span> Bạn đang mở từ trình duyệt Zalo/Facebook. Hãy điền nhanh Tên + Mật khẩu bên dưới để vào kèo ngay (không cần xác minh phức tạp)!
          </div>
        )}

        {/* 1-Tap Google Login at Top for Fast Conversion */}
        {!isInAppBrowser && (
          <>
            <GoogleLoginButton
              onSuccess={() => {
                router.replace(redirectPath as any);
              }}
            />

            <div className="relative my-5 flex items-center justify-center">
              <div className="w-full border-t border-slate-200" />
              <span className="absolute bg-white px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Hoặc dùng tài khoản CLVL
              </span>
            </div>
          </>
        )}

        {/* Tab switcher */}
        <div className="flex rounded-2xl bg-slate-100 p-1 mb-5">
          <button
            type="button"
            onClick={() => {
              setTab("login");
              setErrorMsg(null);
            }}
            className={`flex-1 rounded-xl py-2 text-xs font-bold transition ${tab === "login"
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-500 hover:text-slate-900"
              }`}
          >
            Đăng Nhập
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("register");
              setErrorMsg(null);
            }}
            className={`flex-1 rounded-xl py-2 text-xs font-bold transition ${tab === "register"
              ? "bg-white text-emerald-700 shadow-sm"
              : "text-slate-500 hover:text-slate-900"
              }`}
          >
            Tạo Tài Khoản Nhanh
          </button>
        </div>

        {/* Notifications */}
        {errorMsg && (
          <div className="mb-4 flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-800">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="mb-4 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* TAB 1: LOGIN */}
        {tab === "login" && (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700">
                Email
              </label>
              <div className="relative mt-1">
                <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-4 text-xs font-medium text-slate-900 outline-none focus:border-emerald-400 focus:bg-white transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">
                Mật khẩu
              </label>
              <div className="relative mt-1">
                <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type={showLoginPassword ? "text" : "password"}
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-10 text-xs font-medium text-slate-900 outline-none focus:border-emerald-400 focus:bg-white transition"
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPassword(!showLoginPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showLoginPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 py-3 text-xs font-bold text-white shadow-md shadow-emerald-500/10 hover:bg-emerald-600 transition disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <span>Đăng Nhập Ngay</span>
              )}
            </button>
          </form>
        )}

        {/* TAB 2: REGISTER */}
        {tab === "register" && (
          <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
            {/* Tên & Số điện thoại */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Họ và tên <span className="text-rose-500">*</span>
                </label>
                <div className="relative mt-1">
                  <User className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Nguyễn Văn A"
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-4 text-xs font-medium text-slate-900 outline-none focus:border-emerald-400 focus:bg-white transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Số điện thoại
                </label>
                <div className="relative mt-1">
                  <Phone className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="tel"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="0901234567"
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-4 text-xs font-medium text-slate-900 outline-none focus:border-emerald-400 focus:bg-white transition"
                  />
                </div>
              </div>
            </div>

            {/* Khu vực thường chơi: Tỉnh/Thành phố & Quận/Huyện khắp Việt Nam */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Tỉnh / Thành phố
                </label>
                <div className="relative mt-1">
                  <MapPin className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <select
                    value={regCity}
                    onChange={(e) => handleCityChange(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-4 text-xs font-medium text-slate-900 outline-none focus:border-emerald-400 focus:bg-white transition cursor-pointer"
                  >
                    <optgroup label="">
                      {VIETNAM_PROVINCES.filter((p) => p.isHot).map((p) => (
                        <option key={p.name} value={p.name}>
                          {p.name}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="">
                      {VIETNAM_PROVINCES.filter((p) => !p.isHot).map((p) => (
                        <option key={p.name} value={p.name}>
                          {p.name}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Quận / Huyện thường chơi
                </label>
                <div className="relative mt-1">
                  <MapPin className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  {isCustomDistrict ? (
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={regCustomDistrict}
                        onChange={(e) => setRegCustomDistrict(e.target.value)}
                        placeholder="Nhập tên quận/huyện..."
                        className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-3 text-xs font-medium text-slate-900 outline-none focus:border-emerald-400 focus:bg-white transition"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => setIsCustomDistrict(false)}
                        className="rounded-2xl border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 whitespace-nowrap"
                        title="Chọn lại từ danh sách"
                      >
                        Chọn lại
                      </button>
                    </div>
                  ) : (
                    <select
                      value={regDistrict}
                      onChange={(e) => {
                        if (e.target.value === "__custom__") {
                          setIsCustomDistrict(true);
                          setRegCustomDistrict("");
                        } else {
                          setRegDistrict(e.target.value);
                        }
                      }}
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-4 text-xs font-medium text-slate-900 outline-none focus:border-emerald-400 focus:bg-white transition cursor-pointer"
                    >
                      {currentDistricts.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                      <option value="__custom__">➕ Khác (Nhập tay...)</option>
                    </select>
                  )}
                </div>
              </div>
            </div>

            {/* Giới tính & Trình độ người chơi */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Giới tính <span className="text-rose-500">*</span>
                </label>
                <div className="mt-1 flex items-center rounded-2xl border border-slate-200 bg-slate-50/50 p-1">
                  <button
                    type="button"
                    onClick={() => setRegGender("male")}
                    className={`flex-1 rounded-xl py-2 text-xs font-bold transition flex items-center justify-center gap-1 ${
                      regGender === "male"
                        ? "bg-white text-blue-700 shadow-xs ring-1 ring-slate-200"
                        : "text-slate-500 hover:text-slate-900"
                    }`}
                  >
                    <span>♂</span> Nam
                  </button>
                  <button
                    type="button"
                    onClick={() => setRegGender("female")}
                    className={`flex-1 rounded-xl py-2 text-xs font-bold transition flex items-center justify-center gap-1 ${
                      regGender === "female"
                        ? "bg-white text-rose-600 shadow-xs ring-1 ring-slate-200"
                        : "text-slate-500 hover:text-slate-900"
                    }`}
                  >
                    <span>♀</span> Nữ
                  </button>
                </div>
              </div>

              <div className="sm:col-span-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-slate-700">
                    Trình độ chơi
                  </label>
                  <span className="hidden sm:inline text-[10.5px] font-medium text-emerald-600 truncate max-w-[140px]">
                    {SKILL_OPTIONS.find((s) => s.value === regSkillLevel)?.desc || ""}
                  </span>
                </div>
                <div className="relative mt-1">
                  <Trophy className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <select
                    value={regSkillLevel}
                    onChange={(e) => setRegSkillLevel(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-4 text-xs font-semibold text-slate-900 outline-none focus:border-emerald-400 focus:bg-white transition cursor-pointer"
                  >
                    {Array.from(new Set(SKILL_OPTIONS.map((s) => s.group))).map((group) => (
                      <optgroup key={group} label={group}>
                        {SKILL_OPTIONS.filter((s) => s.group === group).map((s) => (
                          <option key={s.value} value={s.value}>
                            {s.value} · {s.desc}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">
                Email
              </label>
              <div className="relative mt-1">
                <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-4 text-xs font-medium text-slate-900 outline-none focus:border-emerald-400 focus:bg-white transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">
                Mật khẩu (tối thiểu 6 ký tự)
              </label>
              <div className="relative mt-1">
                <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type={showRegPassword ? "text" : "password"}
                  required
                  minLength={6}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-10 text-xs font-medium text-slate-900 outline-none focus:border-emerald-400 focus:bg-white transition"
                />
                <button
                  type="button"
                  onClick={() => setShowRegPassword(!showRegPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showRegPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <label className="flex items-start gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5 text-[11px] text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={agreedPolicies}
                onChange={(e) => setAgreedPolicies(e.target.checked)}
                className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span className="leading-relaxed">
                Tôi đồng ý với{" "}
                <Link
                  href="/terms"
                  target="_blank"
                  className="font-bold text-emerald-700 hover:underline"
                >
                  Điều khoản sử dụng
                </Link>{" "}
                và{" "}
                <Link
                  href="/privacy"
                  target="_blank"
                  className="font-bold text-emerald-700 hover:underline"
                >
                  Chính sách bảo mật dữ liệu cá nhân
                </Link>{" "}
                của CLVL.
              </span>
            </label>

            <button
              type="submit"
              disabled={loading || !agreedPolicies}
              className="w-full flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 py-3 text-xs font-bold text-white shadow-md shadow-emerald-500/10 hover:bg-emerald-600 transition disabled:opacity-50 mt-1"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <span>Tạo Tài Khoản & Lên Sân</span>
              )}
            </button>
          </form>
        )}

        {isInAppBrowser && (
          <>
            <div className="relative my-5 flex items-center justify-center">
              <div className="w-full border-t border-slate-200" />
              <span className="absolute bg-white px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Hoặc thử với Google
              </span>
            </div>

            <GoogleLoginButton
              onSuccess={() => {
                router.replace(redirectPath as any);
              }}
            />
          </>
        )}
      </div>

      {/* Footer Disclaimer */}
      <p className="mt-6 text-center text-[11px] text-slate-400 leading-relaxed">
        Bằng việc tiếp tục, bạn đồng ý với{" "}
        <Link href="/terms" className="font-semibold text-slate-600 hover:text-emerald-700 underline">
          Điều khoản sử dụng
        </Link>{" "}
        và{" "}
        <Link href="/privacy" className="font-semibold text-slate-600 hover:text-emerald-700 underline">
          Chính sách bảo mật
        </Link>{" "}
        của cộng đồng CLVL.
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[350px] items-center justify-center text-sm text-slate-500">
          Đang tải trang đăng nhập...
        </div>
      }
    >
      <AuthFormContent />
    </Suspense>
  );
}
