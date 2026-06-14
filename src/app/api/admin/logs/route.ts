import { auth } from "@/auth";
import { db } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function isAdmin(session: any) {
  return session?.user?.role === "ADMIN";
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!isAdmin(session)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { searchParams } = req.nextUrl;
  const search = searchParams.get("search") ?? "";
  const route = searchParams.get("route") ?? "";
  const page = parseInt(searchParams.get("page") ?? "1");
  const pageSize = 30;

  const where = {
    ...(search ? { message: { contains: search, mode: "insensitive" as const } } : {}),
    ...(route ? { route: { contains: route, mode: "insensitive" as const } } : {}),
  };

  const [logs, total] = await Promise.all([
    db.errorLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true, message: true, route: true, statusCode: true, createdAt: true, stack: true,
        user: { select: { email: true, profile: { select: { username: true } } } },
      },
    }),
    db.errorLog.count({ where }),
  ]);

  return NextResponse.json({ logs, total, page, pageSize });
}

export async function DELETE(req: NextRequest) {
  const session = await auth();
  if (!isAdmin(session)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { logId } = await req.json();
  if (logId === "all") {
    await db.errorLog.deleteMany();
  } else {
    await db.errorLog.delete({ where: { id: logId } });
  }
  return NextResponse.json({ ok: true });
}
