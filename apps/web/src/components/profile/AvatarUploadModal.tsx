"use client";

import { useEffect, useRef, useState } from "react";
import {
  Camera,
  Check,
  Image as ImageIcon,
  Minus,
  Move,
  Plus,
  RotateCw,
  Upload,
  User,
  X,
  Zap,
} from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { usersApi } from "@/lib/api";
import {
  BADMINTON_AVATAR_PRESETS,
  getDefaultAvatar,
} from "@/lib/badminton-avatars";

interface AvatarUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentAvatar?: string;
  userName: string;
  onSuccess: (newAvatarUrl: string) => void;
}

export function AvatarUploadModal({
  isOpen,
  onClose,
  currentAvatar,
  userName,
  onSuccess,
}: AvatarUploadModalProps) {
  const [activeTab, setActiveTab] = useState<"upload" | "presets">("upload");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [selectedPresetUrl, setSelectedPresetUrl] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  // Reset state on open
  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      setZoom(1);
      setRotation(0);
      setOffset({ x: 0, y: 0 });
      setSelectedFile(null);
      setImageSrc(null);
      setSelectedPresetUrl(null);
    }
  }, [isOpen]);

  const [isLoadingFile, setIsLoadingFile] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isLikelyImage =
      !file.type ||
      file.type.startsWith("image/") ||
      file.type === "application/octet-stream" ||
      /\.(jpe?g|png|webp|gif|heic|heif|bmp|avif)$/i.test(file.name || "");

    if (!isLikelyImage) {
      setErrorMsg("Vui lòng chọn tệp hình ảnh hợp lệ (PNG, JPG, WebP).");
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      setErrorMsg("Ảnh gốc quá lớn (vượt quá 20MB). Vui lòng chọn ảnh khác.");
      return;
    }

    setErrorMsg(null);
    setSelectedFile(file);
    setZoom(1);
    setRotation(0);
    setOffset({ x: 0, y: 0 });
    setIsLoadingFile(true);

    // Pre-downscale high-MP mobile camera photos (e.g. 24MP/48MP iPhone/Android)
    // to max 1080px so iOS Safari doesn't hit its 16.7MP canvas limit when cropping
    const normalizeMobileImage = async (rawFile: File): Promise<string> => {
      const maxDim = 1080;
      const drawDownscaled = (
        source: CanvasImageSource,
        w: number,
        h: number,
      ): string => {
        let width = w || 720;
        let height = h || 720;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.max(1, Math.round(width * ratio));
          height = Math.max(1, Math.round(height * ratio));
        }
        const c = document.createElement("canvas");
        c.width = width;
        c.height = height;
        const context = c.getContext("2d");
        if (!context) {
          throw new Error("Không thể khởi tạo bộ xử lý ảnh.");
        }
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, width, height);
        context.drawImage(source, 0, 0, width, height);
        return c.toDataURL("image/jpeg", 0.88);
      };

      if (typeof window !== "undefined" && "createImageBitmap" in window) {
        try {
          const bmp = await createImageBitmap(rawFile);
          try {
            return drawDownscaled(bmp, bmp.width, bmp.height);
          } finally {
            bmp.close?.();
          }
        } catch {
          // Fall through to URL.createObjectURL
        }
      }

      return new Promise((resolve, reject) => {
        const objUrl = URL.createObjectURL(rawFile);
        const tempImg = new Image();
        tempImg.onload = () => {
          try {
            const dataUrl = drawDownscaled(
              tempImg,
              tempImg.naturalWidth || tempImg.width,
              tempImg.naturalHeight || tempImg.height,
            );
            URL.revokeObjectURL(objUrl);
            resolve(dataUrl);
          } catch (err) {
            URL.revokeObjectURL(objUrl);
            reject(err);
          }
        };
        tempImg.onerror = () => {
          URL.revokeObjectURL(objUrl);
          reject(
            new Error(
              "Không thể đọc định dạng ảnh này trên điện thoại. Vui lòng chọn ảnh JPG hoặc PNG.",
            ),
          );
        };
        tempImg.src = objUrl;
      });
    };

    try {
      const normalizedDataUrl = await normalizeMobileImage(file);
      setImageSrc(normalizedDataUrl);
    } catch (err: any) {
      setErrorMsg(
        err?.message || "Không thể xử lý hình ảnh đã chọn. Vui lòng thử ảnh khác.",
      );
    } finally {
      setIsLoadingFile(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  // Dragging logic for panning the image inside crop box
  const handleMouseDown = (e: React.MouseEvent) => {
    if (!imageSrc) return;
    setIsDragging(true);
    setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setOffset({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Touch handlers for mobile
  const handleTouchStart = (e: React.TouchEvent) => {
    if (!imageSrc || e.touches.length === 0) return;
    setIsDragging(true);
    setDragStart({
      x: e.touches[0].clientX - offset.x,
      y: e.touches[0].clientY - offset.y,
    });
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging || e.touches.length === 0) return;
    setOffset({
      x: e.touches[0].clientX - dragStart.x,
      y: e.touches[0].clientY - dragStart.y,
    });
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
  };

  // Compress & crop image using HTML5 Canvas to produce lightweight JPEG (~25-45KB)
  const generateOptimizedAvatar = async (): Promise<string> => {
    if (activeTab === "presets" && selectedPresetUrl) {
      return selectedPresetUrl;
    }

    if (!imgRef.current || !imageSrc) {
      throw new Error("Chưa chọn hình ảnh để tải lên.");
    }

    const img = imgRef.current;
    const canvasSize = 360; // 360x360 px is optimal for high-DPI avatar displays
    const canvas = document.createElement("canvas");
    canvas.width = canvasSize;
    canvas.height = canvasSize;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Không thể khởi tạo bộ xử lý đồ họa canvas.");

    // Fill clean white background
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvasSize, canvasSize);

    // Center coordinate
    ctx.save();
    ctx.translate(canvasSize / 2, canvasSize / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(zoom, zoom);

    // Calculate aspect ratio
    const naturalWidth = img.naturalWidth || canvasSize;
    const naturalHeight = img.naturalHeight || canvasSize;
    const aspect = naturalWidth / naturalHeight;

    // The crop preview display circle is 224px (w-56)
    const previewScale = canvasSize / 224;
    ctx.translate(offset.x * previewScale, offset.y * previewScale);

    let drawW = canvasSize;
    let drawH = canvasSize;
    if (aspect > 1) {
      drawW = canvasSize * aspect;
      drawH = canvasSize;
    } else {
      drawW = canvasSize;
      drawH = canvasSize / aspect;
    }

    ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();

    // Export to JPEG with quality 0.82 (lightweight, ~25KB - 45KB)
    let finalDataUrl = canvas.toDataURL("image/jpeg", 0.82);

    // Ensure compact size (< 75KB) for mobile connections and reverse proxies
    if (finalDataUrl.length > 75000) {
      finalDataUrl = canvas.toDataURL("image/jpeg", 0.68);
    }

    return finalDataUrl;
  };

  const updateAvatarMutation = useMutation({
    mutationFn: async () => {
      const finalAvatarUrl = await generateOptimizedAvatar();
      await usersApi.updateMe({ avatar: finalAvatarUrl });
      return finalAvatarUrl;
    },
    onSuccess: (finalAvatarUrl) => {
      onSuccess(finalAvatarUrl);
      onClose();
    },
    onError: (err: any) => {
      setErrorMsg(
        err?.response?.data?.message ||
        err?.message ||
        "Không thể lưu ảnh đại diện. Vui lòng thử lại.",
      );
    },
  });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-3 backdrop-blur-xs sm:p-4 animate-in fade-in">
      <div className="flex max-h-[86dvh] w-full max-w-lg flex-col overflow-hidden rounded-sm border border-slate-200/90 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-sm bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-400">
              <Camera className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Đổi ảnh đại diện
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tải ảnh lên và căn chỉnh hoặc chọn mẫu phong cách CLVL
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-sm text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Modal Segmented Tabs */}
        <div className="border-b border-slate-100 dark:border-slate-800 px-5 pt-3">
          <div className="grid grid-cols-2 gap-1 rounded-sm bg-slate-100 dark:bg-slate-800 p-1">
            <button
              type="button"
              onClick={() => {
                setActiveTab("upload");
                setErrorMsg(null);
              }}
              className={`flex items-center justify-center gap-1.5 rounded-sm py-1.5 text-xs font-semibold transition ${activeTab === "upload"
                  ? "bg-white text-emerald-950 shadow-xs font-bold dark:bg-slate-900 dark:text-emerald-300"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                }`}
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Tải ảnh & Căn chỉnh</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab("presets");
                setErrorMsg(null);
              }}
              className={`flex items-center justify-center gap-1.5 rounded-sm py-1.5 text-xs font-semibold transition ${activeTab === "presets"
                  ? "bg-white text-emerald-950 shadow-xs font-bold dark:bg-slate-900 dark:text-emerald-300"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                }`}
            >
              <User className="h-3.5 w-3.5" />
              <span>Avatar mẫu</span>
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {errorMsg && (
            <div className="rounded-sm border border-rose-200 bg-rose-50 p-2.5 text-xs font-medium text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300">
              {errorMsg}
            </div>
          )}

          {activeTab === "upload" ? (
            <div>
              <input
                id="avatar-file-upload-input"
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/*"
                onChange={handleFileChange}
                className="sr-only"
              />

              {!imageSrc ? (
                /* File Dropzone - Native Label for Mobile Reliability */
                <label
                  htmlFor="avatar-file-upload-input"
                  className={`group flex w-full cursor-pointer flex-col items-center justify-center rounded-sm border-2 border-dashed border-slate-200 bg-slate-50/60 p-8 text-center transition hover:border-emerald-400 hover:bg-emerald-50/40 dark:border-slate-700 dark:bg-slate-800/60 dark:hover:border-emerald-500 dark:hover:bg-slate-800 ${
                    isLoadingFile ? "pointer-events-none opacity-60" : ""
                  }`}
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-sm bg-white shadow-xs text-slate-400 transition group-hover:scale-110 group-hover:text-emerald-600 dark:bg-slate-900 dark:text-slate-400 dark:group-hover:text-emerald-400">
                    {isLoadingFile ? (
                      <div className="h-6 w-6 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
                    ) : (
                      <Upload className="h-6 w-6" />
                    )}
                  </div>
                  <div className="mt-3 text-sm font-bold text-slate-800 group-hover:text-emerald-700 dark:text-slate-100 dark:group-hover:text-emerald-400">
                    {isLoadingFile
                      ? "Đang xử lý ảnh từ điện thoại..."
                      : "Chọn ảnh từ điện thoại hoặc máy tính"}
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Hỗ trợ PNG, JPG, WebP, HEIC. Tự động căn chỉnh khung tròn & nén nhẹ.
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1 rounded-sm bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition group-hover:bg-emerald-700">
                    <ImageIcon className="h-3.5 w-3.5" />
                    <span>{isLoadingFile ? "Vui lòng đợi..." : "Duyệt tệp ảnh..."}</span>
                  </span>
                </label>
              ) : (
                /* Interactive Crop & Adjust Stage */
                <div className="space-y-4">

                  {/* Circular Crop Box */}
                  <div
                    onMouseDown={handleMouseDown}
                    onMouseMove={handleMouseMove}
                    onMouseUp={handleMouseUp}
                    onMouseLeave={handleMouseUp}
                    onTouchStart={handleTouchStart}
                    onTouchMove={handleTouchMove}
                    onTouchEnd={handleTouchEnd}
                    className="relative mx-auto h-56 w-56 cursor-grab active:cursor-grabbing overflow-hidden rounded-full border-4 border-emerald-500 bg-slate-900 shadow-xl select-none touch-none"
                  >
                    <img
                      ref={imgRef}
                      src={imageSrc}
                      alt="Crop preview"
                      draggable={false}
                      style={{
                        transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom}) rotate(${rotation}deg)`,
                        transformOrigin: "center center",
                        transition: isDragging ? "none" : "transform 0.1s ease-out",
                      }}
                      className="h-full w-full object-contain pointer-events-none"
                    />

                    {/* Circular Crosshair / Grid overlay for framing */}
                    <div className="pointer-events-none absolute inset-0 rounded-full border border-white/30" />
                    <div className="pointer-events-none absolute left-1/2 top-0 bottom-0 w-px bg-white/20 -translate-x-1/2" />
                    <div className="pointer-events-none absolute top-1/2 left-0 right-0 h-px bg-white/20 -translate-y-1/2" />
                  </div>

                  {/* Zoom & Rotation Controls */}
                  <div className="rounded-sm border border-slate-200 bg-slate-50/70 dark:border-slate-700 dark:bg-slate-800/70 p-3 space-y-2.5">
                    {/* Zoom Slider */}
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 w-12">
                        Thu phóng:
                      </span>
                      <button
                        type="button"
                        onClick={() => setZoom((z) => Math.max(0.6, z - 0.1))}
                        className="flex h-7 w-7 items-center justify-center rounded-sm border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-700"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <input
                        type="range"
                        min="0.6"
                        max="3"
                        step="0.05"
                        value={zoom}
                        onChange={(e) => setZoom(parseFloat(e.target.value))}
                        className="h-1.5 flex-1 cursor-pointer appearance-none rounded-sm bg-slate-200 dark:bg-slate-700 accent-emerald-600"
                      />
                      <button
                        type="button"
                        onClick={() => setZoom((z) => Math.min(3, z + 0.1))}
                        className="flex h-7 w-7 items-center justify-center rounded-sm border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-700"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                      <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 w-8 text-right">
                        {Math.round(zoom * 100)}%
                      </span>
                    </div>

                    {/* Extra adjustment tools */}
                    <div className="flex items-center justify-between pt-1 border-t border-slate-200/60 dark:border-slate-700">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setRotation((r) => (r + 90) % 360)}
                          className="inline-flex items-center gap-1 rounded-sm border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-700"
                        >
                          <RotateCw className="h-3 w-3" />
                          <span>Xoay 90°</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setZoom(1);
                            setRotation(0);
                            setOffset({ x: 0, y: 0 });
                          }}
                          className="rounded-sm border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-700"
                        >
                          Căn giữa lại
                        </button>
                      </div>

                      <label
                        htmlFor="avatar-file-upload-input"
                        className="cursor-pointer text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300 underline"
                      >
                        Chọn ảnh khác
                      </label>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Presets Grid */
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Chọn avatar theo phong cách của bạn:
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPresetUrl(getDefaultAvatar(userName));
                  }}
                  className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                >
                  Dùng chữ cái mặc định
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {BADMINTON_AVATAR_PRESETS.map((preset) => {
                  const isSelected = selectedPresetUrl === preset.dataUrl;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setSelectedPresetUrl(preset.dataUrl)}
                      className={`group relative flex flex-col items-center rounded-sm border p-3 text-center transition-all ${isSelected
                          ? "border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/60 ring-2 ring-emerald-500 shadow-xs"
                          : "border-slate-200 bg-white hover:border-emerald-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-emerald-500 dark:hover:bg-slate-700/70"
                        }`}
                    >
                      <div className="relative h-16 w-16 overflow-hidden rounded-full ring-2 ring-white dark:ring-slate-900 shadow-sm transition-transform group-hover:scale-105">
                        <img
                          src={preset.dataUrl}
                          alt={preset.name}
                          className="h-full w-full object-cover"
                        />
                        {isSelected && (
                          <div className="absolute inset-0 flex items-center justify-center bg-emerald-600/40 text-white">
                            <Check className="h-6 w-6 stroke-[3]" />
                          </div>
                        )}
                      </div>
                      <div className="mt-2 font-bold text-xs text-slate-800 dark:text-slate-100 leading-tight">
                        {preset.name}
                      </div>
                      <span className="mt-0.5 inline-block rounded-sm bg-slate-100 dark:bg-slate-700 px-1.5 py-0.2 text-[9.5px] font-medium text-slate-500 dark:text-slate-300">
                        {preset.tag}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-900 px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-sm border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Hủy bỏ
          </button>
          <button
            type="button"
            disabled={
              updateAvatarMutation.isPending ||
              (activeTab === "upload" && !imageSrc) ||
              (activeTab === "presets" && !selectedPresetUrl)
            }
            onClick={() => updateAvatarMutation.mutate()}
            className="inline-flex items-center gap-1.5 rounded-sm bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {updateAvatarMutation.isPending ? (
              <>
                <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                <span>Đang tối ưu & lưu...</span>
              </>
            ) : (
              <>
                <Check className="h-4 w-4" />
                <span>Lưu ảnh đại diện</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
