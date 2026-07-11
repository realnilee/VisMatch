"use client";

import { useEffect, useState } from "react";
import { getPusherClient } from "@/lib/pusher-client";
import { userChannel, balanceUpdatedEvent } from "@/lib/pusher-server";

type BalancePayload = { balance: number };

export function useCoinBalance(initialBalance: number, userId?: string | null) {
  const [balance, setBalance] = useState(initialBalance);

  useEffect(() => { setBalance(initialBalance); }, [initialBalance]);

  useEffect(() => {
    if (!userId) return;
    const pusher = getPusherClient();
    const channel = pusher.subscribe(userChannel(userId));

    channel.bind(balanceUpdatedEvent, (payload: BalancePayload) => {
      setBalance(payload.balance);
    });

    return () => {
      channel.unbind(balanceUpdatedEvent);
      pusher.unsubscribe(userChannel(userId));
    };
  }, [userId]);

  return { balance, setBalance };
}
