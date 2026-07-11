import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getPayment } from "@/lib/yookassa";
import { COIN_PACKAGES } from "@/lib/coin-packages";

// YooKassa sends POST with JSON body:
// { type: "notification", event: "payment.succeeded" | "payment.canceled", object: { id, status, metadata } }

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body || body.type !== "notification") {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const yookassaId: string = body.object?.id;
  if (!yookassaId) return NextResponse.json({ ok: false }, { status: 400 });

  // Verify by re-fetching from YooKassa (don't trust the webhook body alone)
  let ykPayment;
  try {
    ykPayment = await getPayment(yookassaId);
  } catch (e) {
    console.error("[webhook] Failed to verify payment:", e);
    return NextResponse.json({ ok: false }, { status: 502 });
  }

  const payment = await db.payment.findUnique({
    where: { yookassaId },
    select: { id: true, userId: true, status: true, metadata: true, type: true },
  });

  if (!payment) {
    // Unknown payment — ignore but ack
    return NextResponse.json({ ok: true });
  }

  if (payment.status !== "PENDING") {
    return NextResponse.json({ ok: true }); // already processed
  }

  if (ykPayment.status === "succeeded") {
    try {
      await handleSuccess(payment);
    } catch (e) {
      // Log the error but always ack the webhook — YooKassa will not retry
      // for an already-PENDING payment after we've verified it as succeeded.
      console.error("[webhook] handleSuccess failed:", e);
    }
  } else if (ykPayment.status === "canceled") {
    await db.payment.update({
      where: { yookassaId },
      data: { status: "CANCELED" },
    });
  }

  return NextResponse.json({ ok: true });
}

async function handleSuccess(payment: {
  id: string;
  userId: string;
  type: string;
  metadata: string;
}) {
  const meta = JSON.parse(payment.metadata) as Record<string, string>;

  await db.payment.update({
    where: { id: payment.id },
    data: { status: "SUCCEEDED" },
  });

  if (payment.type === "SUBSCRIPTION") {
    const plan = meta.plan as "PLUS" | "VIP";
    const now = new Date();
    const endDate = new Date(now.getTime() + 30 * 24 * 3600_000); // +30 days

    await db.subscription.upsert({
      where: { userId: payment.userId },
      create: {
        userId: payment.userId,
        plan,
        status: "ACTIVE",
        isActive: true,
        startDate: now,
        endDate,
      },
      update: {
        plan,
        status: "ACTIVE",
        isActive: true,
        startDate: now,
        endDate,
        isLifetime: false,
      },
    });

    await db.notification.create({
      data: {
        userId: payment.userId,
        type: "PREMIUM_GRANTED",
        title: `Подписка ${plan} активирована`,
        body: `Твоя подписка ${plan} активна до ${endDate.toLocaleDateString("ru-RU")}`,
      },
    });

  } else if (payment.type === "COINS") {
    const coins = parseInt(meta.coins ?? "0", 10);
    if (coins > 0) {
      const balance = await db.coinBalance.upsert({
        where: { userId: payment.userId },
        create: { userId: payment.userId, balance: coins },
        update: { balance: { increment: coins } },
      });

      await db.coinTransaction.create({
        data: {
          userId: payment.userId,
          balanceId: balance.id,
          amount: coins,
          type: "PURCHASE",
          description: `Покупка ${coins} монет`,
        },
      });

      await db.notification.create({
        data: {
          userId: payment.userId,
          type: "SYSTEM",
          title: `${coins} монет зачислены`,
          body: "Монеты добавлены на ваш кошелёк VisMatch",
        },
      });
    }
  }
}
