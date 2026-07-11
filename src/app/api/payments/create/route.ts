import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { createPayment } from "@/lib/yookassa";
import { COIN_PACKAGES, getPackageById } from "@/lib/coin-packages";
import { PLAN_PRICES } from "@/lib/plans";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

type Body =
  | { type: "subscription"; plan: "PLUS" | "VIP" }
  | { type: "coins"; packageId: string };

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = session.user.id;

  const body = await req.json() as Body;

  let amountRub: number;
  let description: string;
  let metadata: Record<string, string>;

  if (body.type === "subscription") {
    const prices = PLAN_PRICES[body.plan];
    if (!prices) return NextResponse.json({ error: "Invalid plan" }, { status: 400 });
    amountRub = prices.monthly;
    description = `Подписка VisMatch ${prices.label} — 1 месяц`;
    metadata = { type: "SUBSCRIPTION", plan: body.plan, userId };

  } else if (body.type === "coins") {
    const pkg = getPackageById(body.packageId);
    if (!pkg) return NextResponse.json({ error: "Invalid package" }, { status: 400 });
    amountRub = pkg.price;
    description = `VisMatch — ${pkg.coins} монет`;
    metadata = { type: "COINS", packageId: body.packageId, coins: String(pkg.coins), userId };

  } else {
    return NextResponse.json({ error: "Invalid type" }, { status: 400 });
  }

  const idempotenceKey = crypto.randomUUID();
  const returnUrl = `${APP_URL}/payment/success`;

  let ykPayment;
  try {
    ykPayment = await createPayment({
      amountRub,
      description,
      returnUrl,
      metadata,
      idempotenceKey,
    });
  } catch (e) {
    console.error("[payment/create]", e);
    return NextResponse.json({ error: "Ошибка платёжной системы" }, { status: 502 });
  }

  // Persist payment record (PENDING)
  await db.payment.create({
    data: {
      userId,
      yookassaId: ykPayment.id,
      type: body.type === "subscription" ? "SUBSCRIPTION" : "COINS",
      amount: Math.round(amountRub * 100),
      status: "PENDING",
      metadata: JSON.stringify(metadata),
      description,
    },
  });

  return NextResponse.json({
    paymentId: ykPayment.id,
    confirmationUrl: ykPayment.confirmation?.confirmation_url,
  });
}
