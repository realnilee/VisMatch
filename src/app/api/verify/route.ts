import { NextResponse } from "next/server";
import { auth } from "@/auth";

const DIDIT_WORKFLOW_ID = "abd43af2-500c-4a98-ae70-1dcdf506d480";

export async function POST() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const res = await fetch("https://verification.didit.me/v3/session/", {
    method: "POST",
    headers: {
      "x-api-key": process.env.DIDIT_API_KEY!,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      workflow_id: DIDIT_WORKFLOW_ID,
      vendor_data: session.user.id,
      callback: `${process.env.NEXT_PUBLIC_APP_URL}/verify/done`,
    }),
  });

  if (!res.ok) {
    const detail = await res.text();
    console.error("[Didit] session create failed:", detail);
    return NextResponse.json({ error: "Не удалось запустить верификацию" }, { status: 502 });
  }

  const data = (await res.json()) as { url: string; session_id: string };
  return NextResponse.json({ url: data.url, session_id: data.session_id });
}
