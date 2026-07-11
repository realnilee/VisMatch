// Photo moderation service — Sightengine integration with auto-approve fallback.
// When SIGHTENGINE_API_USER + SIGHTENGINE_API_SECRET are set, photos are checked
// for nudity, NSFW, gore, and face detection before approval.
// Without env vars, all photos are auto-approved (development mode).
// Import on server only.

export interface PhotoModerationResult {
  status: "APPROVED" | "REJECTED" | "PENDING";
  reason?: string;
}

interface SightengineResponse {
  status: string;
  nudity?: { safe: number; raw: number; partial: number };
  weapon?: { classes?: { firearm?: number; knife?: number } };
  gore?: { prob: number };
  faces?: { total: number };
  error?: { message: string };
}

export async function moderatePhotoUrl(imageUrl: string): Promise<PhotoModerationResult> {
  const apiUser = process.env.SIGHTENGINE_API_USER;
  const apiSecret = process.env.SIGHTENGINE_API_SECRET;

  // No provider configured — auto-approve (dev / demo mode)
  if (!apiUser || !apiSecret) {
    return { status: "APPROVED" };
  }

  try {
    const params = new URLSearchParams({
      url: imageUrl,
      models: "nudity-2.1,weapon,gore-2.0,face-attributes",
      api_user: apiUser,
      api_secret: apiSecret,
    });

    const res = await fetch(`https://api.sightengine.com/1.0/check.json?${params}`, {
      next: { revalidate: 0 },
    });

    if (!res.ok) {
      // On provider error, queue for manual review
      return { status: "PENDING", reason: "Ошибка провайдера модерации" };
    }

    const data: SightengineResponse = await res.json();

    if (data.status !== "success") {
      return { status: "PENDING", reason: data.error?.message ?? "Модерация недоступна" };
    }

    // Reject explicit nudity
    const nudityRaw = data.nudity?.raw ?? 0;
    const nudityPartial = data.nudity?.partial ?? 0;
    if (nudityRaw > 0.5 || nudityPartial > 0.7) {
      return { status: "REJECTED", reason: "Фото содержит откровенный контент" };
    }

    // Reject gore
    if ((data.gore?.prob ?? 0) > 0.6) {
      return { status: "REJECTED", reason: "Фото содержит жестокое содержимое" };
    }

    // Reject weapon-heavy images
    const firearm = data.weapon?.classes?.firearm ?? 0;
    if (firearm > 0.7) {
      return { status: "REJECTED", reason: "Фото содержит оружие" };
    }

    // Require at least one face (dating app — must be a person photo)
    const faceCount = data.faces?.total ?? 0;
    if (faceCount === 0) {
      return { status: "PENDING", reason: "На фото не обнаружено лиц — отправлено на ручную проверку" };
    }

    return { status: "APPROVED" };
  } catch {
    // Network error — queue for manual review rather than blocking the upload
    return { status: "PENDING", reason: "Ошибка сети при модерации" };
  }
}

export async function moderatePhotoBuffer(
  buffer: Buffer,
  mimeType: string,
): Promise<PhotoModerationResult> {
  const apiUser = process.env.SIGHTENGINE_API_USER;
  const apiSecret = process.env.SIGHTENGINE_API_SECRET;

  if (!apiUser || !apiSecret) {
    return { status: "APPROVED" };
  }

  try {
    const fd = new FormData();
    fd.append("media", new Blob([new Uint8Array(buffer)], { type: mimeType }), "photo.jpg");
    fd.append("models", "nudity-2.1,weapon,gore-2.0,face-attributes");
    fd.append("api_user", apiUser);
    fd.append("api_secret", apiSecret);

    const res = await fetch("https://api.sightengine.com/1.0/check.json", {
      method: "POST",
      body: fd,
    });

    if (!res.ok) {
      return { status: "PENDING", reason: "Ошибка провайдера модерации" };
    }

    const data: SightengineResponse = await res.json();
    if (data.status !== "success") {
      return { status: "PENDING", reason: data.error?.message ?? "Модерация недоступна" };
    }

    const nudityRaw = data.nudity?.raw ?? 0;
    const nudityPartial = data.nudity?.partial ?? 0;
    if (nudityRaw > 0.5 || nudityPartial > 0.7) {
      return { status: "REJECTED", reason: "Фото содержит откровенный контент" };
    }

    if ((data.gore?.prob ?? 0) > 0.6) {
      return { status: "REJECTED", reason: "Фото содержит жестокое содержимое" };
    }

    const firearm = data.weapon?.classes?.firearm ?? 0;
    if (firearm > 0.7) {
      return { status: "REJECTED", reason: "Фото содержит оружие" };
    }

    const faceCount = data.faces?.total ?? 0;
    if (faceCount === 0) {
      return { status: "PENDING", reason: "На фото не обнаружено лиц — отправлено на ручную проверку" };
    }

    return { status: "APPROVED" };
  } catch {
    return { status: "PENDING", reason: "Ошибка сети при модерации" };
  }
}
