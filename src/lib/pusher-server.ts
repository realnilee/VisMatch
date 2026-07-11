import Pusher from "pusher";

const globalForPusher = globalThis as unknown as { pusherServer: Pusher };

export const pusherServer =
  globalForPusher.pusherServer ??
  new Pusher({
    appId: process.env.PUSHER_APP_ID!,
    key: process.env.NEXT_PUBLIC_PUSHER_KEY!,
    secret: process.env.PUSHER_SECRET!,
    cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER!,
    useTLS: true,
  });

if (process.env.NODE_ENV !== "production") globalForPusher.pusherServer = pusherServer;

// Channel naming helpers — keeps naming consistent across server and client
export const chatChannel = (matchId: string) => `private-chat-${matchId}`;
export const typingEvent = "client-typing";
export const messageEvent = "new-message";
export const readEvent = "messages-read";

// Roulette matchmaking channel — private per user
export const rouletteChannel = (userId: string) => `private-roulette-${userId}`;
export const matchFoundEvent = "match-found";
export const partnerLeftEvent = "partner-left";

// Personal notification channel — private per user
export const userChannel = (userId: string) => `private-user-${userId}`;
export const notificationEvent = "notification-created";
export const matchCreatedEvent = "match-created";

// Video call events — sent on the chat channel
export const callInitiatedEvent = "call-initiated";
export const callAcceptedEvent = "call-accepted";
export const callEndedEvent = "call-ended";

// Gift / coin events — sent on user channel
export const giftReceivedEvent = "gift-received";
export const balanceUpdatedEvent = "balance-updated";
