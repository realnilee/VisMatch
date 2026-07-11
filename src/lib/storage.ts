import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.SUPABASE_URL!;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const BUCKET = "photos";

// Server-side Supabase client with service_role — bypasses RLS for uploads/deletes.
// NEVER expose this client to the browser.
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

// Upload a single image buffer, return its public URL.
export async function uploadPhoto(
  userId: string,
  buffer: Buffer,
  ext: string
): Promise<string> {
  const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
  const contentType = ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";

  const { error } = await supabase.storage.from(BUCKET).upload(path, buffer, {
    contentType,
    upsert: false,
  });
  if (error) throw new Error(`Upload failed: ${error.message}`);

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

// Extract the storage path from a public URL so we can delete it.
function pathFromUrl(url: string): string | null {
  const marker = `/object/public/${BUCKET}/`;
  const idx = url.indexOf(marker);
  if (idx === -1) return null;
  return url.slice(idx + marker.length);
}

// Delete photos by their public URLs (best-effort; never throws).
export async function deletePhotos(urls: string[]): Promise<void> {
  const paths = urls.map(pathFromUrl).filter((p): p is string => p !== null);
  if (paths.length === 0) return;
  await supabase.storage.from(BUCKET).remove(paths).catch(() => {});
}

// Delete all photos for a user (used on account deletion).
export async function deleteUserFolder(userId: string): Promise<void> {
  const { data } = await supabase.storage.from(BUCKET).list(userId);
  if (!data || data.length === 0) return;
  const paths = data.map((f) => `${userId}/${f.name}`);
  await supabase.storage.from(BUCKET).remove(paths).catch(() => {});
}

// ─── Video storage ─────────────────────────────────────────────────────────────
const VIDEO_BUCKET = "videos";

export async function uploadVideo(
  userId: string,
  buffer: Buffer,
  ext: string
): Promise<string> {
  const path = `${userId}/${Date.now()}.${ext}`;
  const contentType = ext === "webm" ? "video/webm" : "video/mp4";

  const { error } = await supabase.storage.from(VIDEO_BUCKET).upload(path, buffer, {
    contentType,
    upsert: true,
  });
  if (error) throw new Error(`Video upload failed: ${error.message}`);

  const { data } = supabase.storage.from(VIDEO_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

export async function deleteVideo(url: string): Promise<void> {
  const marker = `/object/public/${VIDEO_BUCKET}/`;
  const idx = url.indexOf(marker);
  if (idx === -1) return;
  const path = url.slice(idx + marker.length);
  await supabase.storage.from(VIDEO_BUCKET).remove([path]).catch(() => {});
}
