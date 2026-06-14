"use client";

import { useState } from "react";
import { Trash2, Shield, ChevronLeft, ChevronRight } from "lucide-react";

type Photo = {
  id: string; url: string; isMain: boolean; createdAt: string | Date;
  user: { id: string; email: string; profile: { displayName: string; username: string } | null } | null;
};

export function AdminPhotosClient({ initialPhotos, total }: { initialPhotos: Photo[]; total: number }) {
  const [photos, setPhotos] = useState<Photo[]>(initialPhotos);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(total);
  const [confirm, setConfirm] = useState<{ photoId: string; withBlock: boolean } | null>(null);

  const pageSize = 24;
  const totalPages = Math.ceil(totalCount / pageSize);

  async function fetchPage(pg: number) {
    const res = await fetch(`/api/admin/photos?page=${pg}`);
    const data = await res.json();
    setPhotos(data.photos);
    setTotalCount(data.total);
    setPage(pg);
  }

  async function handleDelete(photoId: string, blockUser: boolean) {
    await fetch("/api/admin/photos", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ photoId, blockUser }),
    });
    setConfirm(null);
    fetchPage(page);
  }

  return (
    <div className="p-8 max-w-6xl">
      <h1 className="text-2xl font-bold text-white mb-1">Модерация фотографий</h1>
      <p className="text-gray-500 text-sm mb-6">Всего фото: {totalCount.toLocaleString("ru-RU")}</p>

      <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3">
        {photos.map((photo) => (
          <div key={photo.id} className="relative group rounded-xl overflow-hidden aspect-square"
            style={{ background: "rgba(255,255,255,0.04)" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.url} alt="" className="w-full h-full object-cover" />

            {/* Overlay */}
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/60 transition-colors" />

            {/* User info */}
            <div className="absolute bottom-0 left-0 right-0 p-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
              <p className="text-[9px] text-white font-medium truncate">
                {photo.user?.profile?.displayName ?? photo.user?.email ?? "—"}
              </p>
              <p className="text-[8px] text-gray-400 truncate">@{photo.user?.profile?.username ?? "—"}</p>
            </div>

            {/* Actions */}
            <div className="absolute top-1 right-1 flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                title="Удалить фото"
                onClick={() => setConfirm({ photoId: photo.id, withBlock: false })}
                className="w-6 h-6 rounded-full flex items-center justify-center"
                style={{ background: "rgba(239,68,68,0.85)" }}>
                <Trash2 size={10} className="text-white" />
              </button>
              <button
                title="Удалить + заблокировать"
                onClick={() => setConfirm({ photoId: photo.id, withBlock: true })}
                className="w-6 h-6 rounded-full flex items-center justify-center"
                style={{ background: "rgba(245,158,11,0.85)" }}>
                <Shield size={10} className="text-white" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-6">
          <button onClick={() => fetchPage(page - 1)} disabled={page === 1}
            className="p-1.5 rounded-lg disabled:opacity-30 hover:bg-white/5">
            <ChevronLeft size={16} className="text-gray-400" />
          </button>
          <span className="text-sm text-gray-500">{page} / {totalPages}</span>
          <button onClick={() => fetchPage(page + 1)} disabled={page === totalPages}
            className="p-1.5 rounded-lg disabled:opacity-30 hover:bg-white/5">
            <ChevronRight size={16} className="text-gray-400" />
          </button>
        </div>
      )}

      {confirm && (
        <div className="fixed inset-0 flex items-center justify-center z-50"
          style={{ background: "rgba(0,0,0,0.8)" }}
          onClick={() => setConfirm(null)}>
          <div className="rounded-2xl p-6 w-80 text-center" onClick={(e) => e.stopPropagation()}
            style={{ background: "#0D0D1A", border: "1px solid rgba(255,255,255,0.08)" }}>
            <Trash2 size={24} className="text-red-400 mx-auto mb-3" />
            <p className="text-white font-bold mb-1">
              {confirm.withBlock ? "Удалить фото и заблокировать?" : "Удалить фото?"}
            </p>
            <p className="text-gray-500 text-sm mb-5">
              {confirm.withBlock
                ? "Фото будет удалено, пользователь заблокирован. Уведомление отправится автоматически."
                : "Фото будет удалено. Пользователь получит уведомление."}
            </p>
            <div className="flex gap-3">
              <button onClick={() => setConfirm(null)}
                className="flex-1 py-2.5 rounded-xl text-sm text-gray-400 border border-white/10">
                Отмена
              </button>
              <button onClick={() => handleDelete(confirm.photoId, confirm.withBlock)}
                className="flex-1 py-2.5 rounded-xl text-sm text-white font-medium"
                style={{ background: confirm.withBlock ? "rgba(245,158,11,0.85)" : "rgba(239,68,68,0.85)" }}>
                {confirm.withBlock ? "Удалить + блок" : "Удалить"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
