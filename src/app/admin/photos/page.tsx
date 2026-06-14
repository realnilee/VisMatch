import { db } from "@/lib/db";
import { AdminPhotosClient } from "./AdminPhotosClient";

export default async function AdminPhotosPage() {
  const photos = await db.photo.findMany({
    orderBy: { createdAt: "desc" },
    take: 24,
    select: {
      id: true, url: true, isMain: true, createdAt: true,
      user: { select: { id: true, email: true, profile: { select: { displayName: true, username: true } } } },
    },
  });
  const total = await db.photo.count();
  return <AdminPhotosClient initialPhotos={photos} total={total} />;
}
