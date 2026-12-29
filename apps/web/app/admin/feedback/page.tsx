"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Check,
  Clock,
  ExternalLink,
  MessageSquarePlus,
  RefreshCw,
  Search,
  Trash2,
  User,
  X,
} from "lucide-react";
import { adminApi } from "@/lib/api";

const CATEGORY_META: Record<string, { label: string; style: string }> = {
  feature: {
    label: "Đề xuất tính năng",
    style: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  },
  bug: {
    label: "Báo lỗi",
    style: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  },
  venue: {
    label: "Bổ sung sân",
    style: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  },
  ui: {
    label: "Giao diện",
    style: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  },
  other: {
    label: "Khác",
    style: "bg-slate-700/60 text-slate-300 border-slate-600",
  },
};

const STATUS_META: Record<string, { label: string; style: string }> = {
  new: {
    label: "Mới",
    style: "bg-amber-500/20 text-amber-300 border-amber-500/40",
  },
  reviewed: {
    label: "Đã xem",
    style: "bg-sky-500/20 text-sky-300 border-sky-500/40",
  },
  planned: {
    label: "Sẽ làm",
    style: "bg-indigo-500/20 text-indigo-300 border-indigo-500/40",
  },
  done: {
    label: "Đã hoàn thành",
    style: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
  },
  dismissed: {
    label: "Bỏ qua",
    style: "bg-slate-700/60 text-slate-400 border-slate-600",
  },
};

export default function AdminFeedbackPage() {
  const queryClient = useQueryClient();

  const [statusFilter, setStatusFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [flash, setFlash] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const { data, isLoading, refetch } = useQuery({
    queryKey: [
      "admin",
      "feedback",
      { statusFilter, categoryFilter, search, page },
    ],
    queryFn: async () => {
      const res = await adminApi.getFeedbacks({
        status: statusFilter || undefined,
        category: categoryFilter || undefined,
        search: search.trim() || undefined,
        page,
        limit: 20,
      });
      return res.data.data;
    },
    staleTime: 5000,
  });

  const items = (data?.items || []) as any[];
  const summary = data?.summary || { newCount: 0, plannedCount: 0, doneCount: 0 };
  const pagination = data?.pagination || { total: 0, totalPages: 1, page: 1 };

  const updateMutation = useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: { status?: string; adminNote?: string };
    }) => {
      const res = await adminApi.updateFeedback(id, payload);
      return res.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "feedback"] });
      setFlash({ type: "success", text: "Đã cập nhật góp ý." });
      setTimeout(() => setFlash(null), 2500);
    },
    onError: (err: any) => {
      setFlash({
        type: "error",
        text: err?.response?.data?.message || "Lỗi cập nhật góp ý",
      });
      setTimeout(() => setFlash(null), 3500);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await adminApi.deleteFeedback(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "feedback"] });
      setFlash({ type: "success", text: "Đã xóa góp ý." });
      setTimeout(() => setFlash(null), 2500);
    },
    onError: (err: any) => {
      setFlash({
        type: "error",
        text: err?.response?.data?.message || "Không thể xóa góp ý",
      });
      setTimeout(() => setFlash(null), 3500);
    },
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              Góp Ý &amp; Đề Xuất Người Dùng
            </h1>
            <span className="rounded-sm bg-amber-500/20 px-2 py-0.5 text-xs font-bold text-amber-300 border border-amber-500/30 tabular-nums">
              {summary.newCount} mới
            </span>
            <span className="rounded-sm bg-slate-800 px-2 py-0.5 text-xs font-semibold text-slate-300 border border-slate-700 tabular-nums">
              Tổng {pagination.total}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Tiếp nhận góp ý tính năng, báo lỗi giao diện và yêu cầu bổ sung sân từ cộng đồng.
          </p>
        </div>

        <button
          type="button"
          onClick={() => refetch()}
          className="inline-flex items-center gap-2 rounded-sm border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-bold text-slate-200 hover:bg-slate-800 transition shrink-0"
        >
          <RefreshCw className="h-3.5 w-3.5 text-emerald-400" />
          <span>Làm mới</span>
        </button>
      </div>

      {flash && (
        <div
          className={`p-3 rounded-sm text-xs font-bold flex items-center justify-between ${
            flash.type === "success"
              ? "bg-emerald-500/20 border border-emerald-500/30 text-emerald-300"
              : "bg-rose-500/20 border border-rose-500/30 text-rose-300"
          }`}
        >
          <span>{flash.text}</span>
          <button
            type="button"
            onClick={() => setFlash(null)}
            className="text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Filter Bar */}
      <div className="grid gap-2.5 sm:grid-cols-12">
        <div className="relative sm:col-span-6">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Tìm nội dung, tên người gửi, liên hệ hoặc đường dẫn..."
            className="w-full rounded-sm border border-slate-800 bg-slate-900 py-2 pl-9 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="sm:col-span-3 rounded-sm border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="new">Mới ({summary.newCount})</option>
          <option value="reviewed">Đã xem</option>
          <option value="planned">Sẽ làm ({summary.plannedCount})</option>
          <option value="done">Đã hoàn thành ({summary.doneCount})</option>
          <option value="dismissed">Bỏ qua</option>
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setPage(1);
          }}
          className="sm:col-span-3 rounded-sm border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
        >
          <option value="">Tất cả chủ đề</option>
          <option value="feature">Đề xuất tính năng</option>
          <option value="bug">Báo lỗi</option>
          <option value="venue">Bổ sung sân</option>
          <option value="ui">Giao diện</option>
          <option value="other">Khác</option>
        </select>
      </div>

      {/* List */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-28 rounded-sm border border-slate-800 bg-slate-900 animate-pulse"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-sm border border-dashed border-slate-800 bg-slate-900/50 p-10 text-center">
          <MessageSquarePlus className="mx-auto h-7 w-7 text-slate-600" />
          <p className="mt-2 text-sm font-bold text-slate-300">
            Chưa có góp ý nào khớp bộ lọc
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const cat = CATEGORY_META[item.category] || CATEGORY_META.other;
            const st = STATUS_META[item.status] || STATUS_META.new;
            const currentNote =
              noteDrafts[item._id] !== undefined
                ? noteDrafts[item._id]
                : item.adminNote || "";
            const noteDirty = currentNote !== (item.adminNote || "");

            return (
              <div
                key={item._id}
                className="rounded-sm border border-slate-800 bg-slate-900 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-800 pb-2.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`rounded-sm border px-2 py-0.5 text-[10.5px] font-bold ${cat.style}`}
                    >
                      {cat.label}
                    </span>
                    <span
                      className={`rounded-sm border px-2 py-0.5 text-[10.5px] font-bold ${st.style}`}
                    >
                      {st.label}
                    </span>

                    <span className="inline-flex items-center gap-1 text-slate-300 font-semibold">
                      <User className="h-3 w-3 text-slate-500" />
                      {item.user?._id ? (
                        <Link
                          href={`/profile/${item.user._id}`}
                          target="_blank"
                          className="hover:text-emerald-400 underline"
                        >
                          {item.senderName || item.user.name}
                        </Link>
                      ) : (
                        <span>{item.senderName || "Khách ẩn danh"}</span>
                      )}
                    </span>

                    {item.senderContact && (
                      <span className="text-[11px] text-slate-400">
                        · {item.senderContact}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 text-[11px] text-slate-400 tabular-nums">
                    {item.pageUrl && (
                      <Link
                        href={item.pageUrl as any}
                        target="_blank"
                        className="inline-flex items-center gap-1 rounded-sm bg-slate-800 px-2 py-0.5 text-[10.5px] text-slate-300 hover:text-emerald-400"
                        title="Trang người dùng đang xem khi gửi góp ý"
                      >
                        <span>{item.pageUrl}</span>
                        <ExternalLink className="h-2.5 w-2.5" />
                      </Link>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {item.createdAt
                        ? new Date(item.createdAt).toLocaleString("vi-VN")
                        : ""}
                    </span>
                  </div>
                </div>

                <p className="text-sm text-slate-100 whitespace-pre-line leading-relaxed">
                  {item.message}
                </p>

                <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-2 border-t border-slate-800/80">
                  <select
                    value={item.status}
                    onChange={(e) =>
                      updateMutation.mutate({
                        id: item._id,
                        payload: { status: e.target.value },
                      })
                    }
                    className="rounded-sm border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-white focus:border-emerald-500 focus:outline-none sm:w-40"
                  >
                    <option value="new">Mới</option>
                    <option value="reviewed">Đã xem</option>
                    <option value="planned">Sẽ làm</option>
                    <option value="done">Đã hoàn thành</option>
                    <option value="dismissed">Bỏ qua</option>
                  </select>

                  <div className="flex-1 flex items-center gap-1.5">
                    <input
                      type="text"
                      value={currentNote}
                      onChange={(e) =>
                        setNoteDrafts((prev) => ({
                          ...prev,
                          [item._id]: e.target.value,
                        }))
                      }
                      placeholder="Ghi chú nội bộ của Admin..."
                      className="flex-1 rounded-sm border border-slate-700 bg-slate-800/70 px-2.5 py-1.5 text-xs text-slate-200 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                    />
                    {noteDirty && (
                      <button
                        type="button"
                        onClick={() =>
                          updateMutation.mutate({
                            id: item._id,
                            payload: { adminNote: currentNote },
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-sm bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>Lưu</span>
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm("Xóa góp ý này?")) {
                        deleteMutation.mutate(item._id);
                      }
                    }}
                    className="inline-flex items-center justify-center gap-1 rounded-sm border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs font-semibold text-rose-400 hover:bg-rose-500/20 transition"
                    title="Xóa góp ý"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span className="sm:hidden">Xóa</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between pt-2 text-xs text-slate-400">
          <span>
            Trang {pagination.page} / {pagination.totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-sm border border-slate-700 bg-slate-900 px-3 py-1.5 font-semibold text-slate-200 disabled:opacity-40"
            >
              Trước
            </button>
            <button
              type="button"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-sm border border-slate-700 bg-slate-900 px-3 py-1.5 font-semibold text-slate-200 disabled:opacity-40"
            >
              Sau
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
