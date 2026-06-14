import { db } from "@/lib/db";

export async function logError(opts: {
  message: string;
  stack?: string;
  route?: string;
  userId?: string | null;
  statusCode?: number;
}) {
  try {
    await db.errorLog.create({
      data: {
        message: opts.message.slice(0, 500),
        stack: opts.stack?.slice(0, 4000),
        route: opts.route?.slice(0, 200),
        userId: opts.userId ?? null,
        statusCode: opts.statusCode ?? 500,
      },
    });
  } catch {
    // Never throw from error logger
  }
}
