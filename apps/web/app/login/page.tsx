"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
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
  ChevronDown,
  ChevronUp,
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

  // Register form state (Core 4 fields + optional collapsible extras)
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [regSkillLevel, setRegSkillLevel] = useState("TB");
  const [showOptionalReg, setShowOptionalReg] = useState(false);
  const [regPhone, setRegPhone] = useState("");
  const [regGender, setRegGender] = useState<"male" | "female" | "prefer_not_say">("prefer_not_say");
  const [regCity, setRegCity] = useState(DEFAULT_PROVINCE);
  const [regDistrict, setRegDistrict] = useState("");
  const [isCustomDistrict, setIsCustomDistrict] = useState(false);
  const [regCustomDistrict, setRegCustomDistrict] = useState("");
  const [agreedPolicies, setAgreedPolicies] = useState(true);

  const currentDistricts = getDistricts(regCity);

  const handleCityChange = (newCity: string) => {
    setRegCity(newCity);
    setRegDistrict("");
    setIsCustomDistrict(false);
    setRegCustomDistrict("");
  };

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // If already logged in
  if (user) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-5 rounded-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 text-center shadow-sm">
        <div className="flex h-12 w-12 items-center justify-center rounded-sm bg-emerald-100 dark:bg-emerald-950/75 text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
          Bạn đã đăng nhập rồi
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Xin chào <strong>{user.name}</strong> ({user.email}). Bạn có thể tiếp
          tục khám phá các buổi chơi cầu lông.
        </p>
        <div className="flex w-full flex-col gap-2">
          <button
            type="button"
            onClick={() => router.push(redirectPath as any)}
            className="w-full rounded-sm bg-emerald-500 py-3 text-xs font-bold text-white hover:bg-emerald-600 transition"
          >
            Tiếp tục đến trang yêu cầu
          </button>
          <Link
            href="/explore"
            className="w-full rounded-sm border border-slate-200 dark:border-slate-700 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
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
      const finalDistrict = showOptionalReg
        ? isCustomDistrict
          ? regCustomDistrict.trim()
          : regDistrict
        : "";

      const res = await authApi.register({
        name: regName.trim(),
        email: regEmail.trim(),
        password: regPassword,
        skillLevel: regSkillLevel,
        ...(showOptionalReg && regPhone.trim()
          ? { phone: regPhone.trim() }
          : {}),
        ...(showOptionalReg && regGender !== "prefer_not_say"
          ? { gender: regGender }
          : {}),
        ...(showOptionalReg && finalDistrict ? { district: finalDistrict } : {}),
        ...(showOptionalReg && regCity ? { city: regCity } : {}),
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
      <div className="text-center mb-5">
        <div className="flex justify-center mb-3">
          <BrandLogo size="lg" />
        </div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 sm:text-2xl">
          {tab === "login" ? "Đăng nhập tài khoản" : "Tạo tài khoản mới"}
        </h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {tab === "login"
            ? "Đăng nhập để tìm sân, tham gia ghép kèo và theo dõi lịch chơi"
            : "Tạo hồ sơ cầu lông nhanh để tham gia hoặc đăng kèo"}
        </p>
      </div>

      {/* Main Form Box */}
      <div className="rounded-sm border border-slate-300/90 dark:border-slate-700/90 bg-white dark:bg-slate-900 p-6 sm:p-7">
        {/* In-App Browser Helper Notice */}
        {isInAppBrowser && (
          <div className="mb-4 rounded-sm border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/60 p-3 text-xs text-emerald-900 dark:text-emerald-300 leading-relaxed">
            <span className="font-semibold">Đăng ký nhanh:</span> Bạn đang mở từ trình duyệt Zalo/Facebook. Hãy điền Tên và Mật khẩu bên dưới để tham gia ngay.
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
              <div className="w-full border-t border-slate-200 dark:border-slate-700" />
              <span className="absolute bg-white dark:bg-slate-900 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Hoặc dùng tài khoản CLVL
              </span>
            </div>
          </>
        )}

        {/* Tab switcher */}
        <div className="flex rounded-sm bg-slate-100 dark:bg-slate-800 p-1 mb-5">
          <button
            type="button"
            onClick={() => {
              setTab("login");
              setErrorMsg(null);
            }}
            className={`flex-1 rounded-sm py-2 text-xs font-bold transition ${tab === "login"
              ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm"
              : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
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
            className={`flex-1 rounded-sm py-2 text-xs font-bold transition ${tab === "register"
              ? "bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-sm"
              : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
              }`}
          >
            Tạo Tài Khoản Nhanh
          </button>
        </div>

        {/* Notifications */}
        {errorMsg && (
          <div className="mb-4 flex items-center gap-2 rounded-sm border border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/55 p-3 text-xs font-medium text-rose-800 dark:text-rose-300">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="mb-4 flex items-center gap-2 rounded-sm border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/60 p-3 text-xs font-medium text-emerald-800 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* TAB 1: LOGIN */}
        {tab === "login" && (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Email
              </label>
              <div className="relative mt-1">
                <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/60 py-2.5 pl-10 pr-4 text-xs font-medium text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-400 focus:bg-white dark:focus:bg-slate-800 transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Mật khẩu
              </label>
              <div className="relative mt-1">
                <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                <input
                  type={showLoginPassword ? "text" : "password"}
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/60 py-2.5 pl-10 pr-10 text-xs font-medium text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-400 focus:bg-white dark:focus:bg-slate-800 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPassword(!showLoginPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300"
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
              className="w-full flex items-center justify-center gap-2 rounded-sm bg-emerald-500 py-3 text-xs font-bold text-white shadow-md shadow-emerald-500/10 hover:bg-emerald-600 transition disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <span>Đăng Nhập Ngay</span>
              )}
            </button>
          </form>
        )}

        {/* TAB 2: REGISTER (Streamlined 4 Core Fields + Optional Collapsible Details) */}
        {tab === "register" && (
          <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
            {/* 1. Họ và tên */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Họ và tên <span className="text-rose-500">*</span>
              </label>
              <div className="relative mt-1">
                <User className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                <input
                  type="text"
                  required
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="Tên hiển thị khi lên sân (VD: Minh Quân)"
                  className="w-full rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/60 py-2.5 pl-10 pr-4 text-xs font-medium text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-400 focus:bg-white dark:focus:bg-slate-800 transition"
                />
              </div>
            </div>

            {/* 2. Email */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Email <span className="text-rose-500">*</span>
              </label>
              <div className="relative mt-1">
                <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                <input
                  type="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/60 py-2.5 pl-10 pr-4 text-xs font-medium text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-400 focus:bg-white dark:focus:bg-slate-800 transition"
                />
              </div>
            </div>

            {/* 3. Mật khẩu */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Mật khẩu (tối thiểu 6 ký tự) <span className="text-rose-500">*</span>
              </label>
              <div className="relative mt-1">
                <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                <input
                  type={showRegPassword ? "text" : "password"}
                  required
                  minLength={6}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/60 py-2.5 pl-10 pr-10 text-xs font-medium text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-400 focus:bg-white dark:focus:bg-slate-800 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowRegPassword(!showRegPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300"
                >
                  {showRegPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {/* 4. Trình độ chơi */}
            <div>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Trình độ chơi
                </label>
                <span className="text-[10.5px] font-medium text-emerald-600 dark:text-emerald-400 truncate max-w-[180px]">
                  {SKILL_OPTIONS.find((s) => s.value === regSkillLevel)?.desc || ""}
                </span>
              </div>
              <div className="relative mt-1">
                <Trophy className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                <select
                  value={regSkillLevel}
                  onChange={(e) => setRegSkillLevel(e.target.value)}
                  className="w-full appearance-none rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/60 py-2.5 pl-10 pr-8 text-xs font-semibold text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-400 focus:bg-white dark:focus:bg-slate-800 transition cursor-pointer"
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

            {/* Optional Extra Details (Collapsed by default for 10s signup) */}
            <div className="rounded-sm border border-slate-200 dark:border-slate-700 bg-slate-50/40 dark:bg-slate-800/30">
              <button
                type="button"
                onClick={() => setShowOptionalReg((v) => !v)}
                className="flex w-full items-center justify-between px-3 py-2 text-[11.5px] font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition-colors"
              >
                <span>Thông tin bổ sung (Giới tính, SĐT, Khu vực — không bắt buộc)</span>
                {showOptionalReg ? (
                  <ChevronUp className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5 shrink-0" />
                )}
              </button>

              {showOptionalReg && (
                <div className="space-y-3 border-t border-slate-200 dark:border-slate-700 p-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                        Giới tính
                      </label>
                      <div className="mt-1 flex items-center rounded-sm border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5">
                        <button
                          type="button"
                          onClick={() => setRegGender("male")}
                          className={`flex-1 rounded-sm py-1.5 text-xs font-semibold transition flex items-center justify-center ${
                            regGender === "male"
                              ? "bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950"
                              : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                          }`}
                        >
                          Nam
                        </button>
                        <button
                          type="button"
                          onClick={() => setRegGender("female")}
                          className={`flex-1 rounded-sm py-1.5 text-xs font-semibold transition flex items-center justify-center ${
                            regGender === "female"
                              ? "bg-rose-600 text-white"
                              : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                          }`}
                        >
                          Nữ
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                        Số điện thoại
                      </label>
                      <div className="relative mt-1">
                        <Phone className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                        <input
                          type="tel"
                          value={regPhone}
                          onChange={(e) => setRegPhone(e.target.value)}
                          placeholder="0901234567"
                          className="w-full rounded-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-2 pl-10 pr-3 text-xs font-medium text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-400 transition"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                        Tỉnh / Thành phố
                      </label>
                      <div className="relative mt-1">
                        <MapPin className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                        <select
                          value={regCity}
                          onChange={(e) => handleCityChange(e.target.value)}
                          className="w-full appearance-none rounded-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-2 pl-10 pr-8 text-xs font-medium text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-400 transition cursor-pointer"
                        >
                          <optgroup label="Thành phố lớn">
                            {VIETNAM_PROVINCES.filter((p) => p.isHot).map((p) => (
                              <option key={p.name} value={p.name}>
                                {p.name}
                              </option>
                            ))}
                          </optgroup>
                          <optgroup label="Tỉnh thành khác">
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
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                        Quận / Huyện
                      </label>
                      <div className="relative mt-1">
                        <MapPin className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                        {isCustomDistrict ? (
                          <div className="flex gap-1.5">
                            <input
                              type="text"
                              value={regCustomDistrict}
                              onChange={(e) => setRegCustomDistrict(e.target.value)}
                              placeholder="Nhập tên quận/huyện..."
                              className="w-full rounded-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-2 pl-10 pr-3 text-xs font-medium text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-400 transition"
                              autoFocus
                            />
                            <button
                              type="button"
                              onClick={() => setIsCustomDistrict(false)}
                              className="rounded-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 text-[11px] font-semibold text-slate-600 dark:text-slate-400 whitespace-nowrap"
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
                            className="w-full appearance-none rounded-sm border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-2 pl-10 pr-8 text-xs font-medium text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-400 transition cursor-pointer"
                          >
                            <option value="">Chọn sau</option>
                            {currentDistricts.map((d) => (
                              <option key={d} value={d}>
                                {d}
                              </option>
                            ))}
                            <option value="__custom__">Khác (Nhập tay...)</option>
                          </select>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <label className="flex items-start gap-2 rounded-sm border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/70 p-2.5 text-[11px] text-slate-600 dark:text-slate-400 cursor-pointer">
              <input
                type="checkbox"
                checked={agreedPolicies}
                onChange={(e) => setAgreedPolicies(e.target.checked)}
                className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 dark:border-slate-700 text-emerald-600 dark:text-emerald-400 focus:ring-emerald-500"
              />
              <span className="leading-relaxed">
                Tôi đồng ý với{" "}
                <Link
                  href="/terms"
                  target="_blank"
                  className="font-bold text-emerald-700 dark:text-emerald-400 hover:underline"
                >
                  Điều khoản sử dụng
                </Link>{" "}
                và{" "}
                <Link
                  href="/privacy"
                  target="_blank"
                  className="font-bold text-emerald-700 dark:text-emerald-400 hover:underline"
                >
                  Chính sách bảo mật dữ liệu cá nhân
                </Link>{" "}
                của CLVL.
              </span>
            </label>

            <button
              type="submit"
              disabled={loading || !agreedPolicies}
              className="w-full flex items-center justify-center gap-2 rounded-sm bg-emerald-500 py-3 text-xs font-bold text-white shadow-md shadow-emerald-500/10 hover:bg-emerald-600 transition disabled:opacity-50 mt-1"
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
              <div className="w-full border-t border-slate-200 dark:border-slate-700" />
              <span className="absolute bg-white dark:bg-slate-900 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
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
      <p className="mt-6 text-center text-[11px] text-slate-400 dark:text-slate-500 leading-relaxed">
        Bằng việc tiếp tục, bạn đồng ý với{" "}
        <Link href="/terms" className="font-semibold text-slate-600 dark:text-slate-400 hover:text-emerald-700 dark:hover:text-emerald-400 underline">
          Điều khoản sử dụng
        </Link>{" "}
        và{" "}
        <Link href="/privacy" className="font-semibold text-slate-600 dark:text-slate-400 hover:text-emerald-700 dark:hover:text-emerald-400 underline">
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
        <div className="flex min-h-[350px] items-center justify-center text-sm text-slate-500 dark:text-slate-400">
          Đang tải trang đăng nhập...
        </div>
      }
    >
      <AuthFormContent />
    </Suspense>
  );
}
