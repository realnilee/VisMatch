import crypto from "node:crypto";
import { db } from "@/lib/db";

function shortenFloats(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(shortenFloats);
  if (v && typeof v === "object") {
    return Object.fromEntries(
      Object.entries(v as Record<string, unknown>).map(([k, x]) => [k, shortenFloats(x)])
    );
  }
  if (typeof v === "number" && !Number.isInteger(v) && v % 1 === 0) return Math.trunc(v);
  return v;
}

function sortKeys(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(sortKeys);
  if (v && typeof v === "object") {
    return Object.keys(v as object)
      .sort()
      .reduce<Record<string, unknown>>((acc, k) => {
        acc[k] = sortKeys((v as Record<string, unknown>)[k]);
        return acc;
      }, {});
  }
  return v;
}

// In-memory dedup (survives restart restart cycles; good enough for low-traffic)
const processed = new Set<string>();

export async function POST(req: Request) {
  const raw = await req.text();
  const sig = req.headers.get("x-signature-v2") ?? "";
  const ts = Number(req.headers.get("x-timestamp"));

  if (!ts || Math.abs(Date.now() / 1000 - ts) > 300) {
    return new Response("stale", { status: 401 });
  }

  const parsed = JSON.parse(raw) as Record<string, unknown>;
  const canonical = JSON.stringify(sortKeys(shortenFloats(parsed)));

  const expected = crypto
    .createHmac("sha256", process.env.DIDIT_WEBHOOK_SECRET!)
    .update(canonical, "utf8")
    .digest("hex");

  if (
    sig.length !== expected.length ||
    !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig))
  ) {
    return new Response("bad sig", { status: 401 });
  }

  const eventId = parsed.event_id as string;
  if (processed.has(eventId)) return new Response("ok");
  processed.add(eventId);

  const userId = parsed.vendor_data as string;
  const status = parsed.status as string;

  try {
    if (status === "Approved") {
      await db.user.update({
        where: { id: userId },
        data: { emailVerified: new Date() },
      });
    }
  } catch (e) {
    console.error("[Didit webhook] DB error:", e);
  }

  return new Response("ok");
}
