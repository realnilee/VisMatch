// YooKassa REST API client — server-only, never import in client components.

const SHOP_ID = process.env.YOOKASSA_SHOP_ID!;
const SECRET_KEY = process.env.YOOKASSA_SECRET_KEY!;
const API_BASE = "https://api.yookassa.ru/v3";

function authHeader() {
  const encoded = Buffer.from(`${SHOP_ID}:${SECRET_KEY}`).toString("base64");
  return `Basic ${encoded}`;
}

export type YookassaStatus = "pending" | "waiting_for_capture" | "succeeded" | "canceled";

export interface YookassaPayment {
  id: string;
  status: YookassaStatus;
  amount: { value: string; currency: string };
  description?: string;
  metadata?: Record<string, string>;
  confirmation?: { type: string; confirmation_url: string };
  paid: boolean;
  created_at: string;
}

interface CreatePaymentParams {
  amountRub: number;
  description: string;
  returnUrl: string;
  metadata: Record<string, string>;
  idempotenceKey: string;
}

export async function createPayment(params: CreatePaymentParams): Promise<YookassaPayment> {
  const body = {
    amount: { value: params.amountRub.toFixed(2), currency: "RUB" },
    confirmation: { type: "redirect", return_url: params.returnUrl },
    description: params.description,
    metadata: params.metadata,
    capture: true,
  };

  const res = await fetch(`${API_BASE}/payments`, {
    method: "POST",
    headers: {
      Authorization: authHeader(),
      "Content-Type": "application/json",
      "Idempotence-Key": params.idempotenceKey,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`YooKassa create error ${res.status}: ${err}`);
  }

  return res.json() as Promise<YookassaPayment>;
}

export async function getPayment(yookassaId: string): Promise<YookassaPayment> {
  const res = await fetch(`${API_BASE}/payments/${yookassaId}`, {
    headers: { Authorization: authHeader() },
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`YooKassa get error ${res.status}: ${err}`);
  }

  return res.json() as Promise<YookassaPayment>;
}
