import PusherJs from "pusher-js";

const globalForPusher = globalThis as unknown as { pusherClient: PusherJs };

function createPusherClient() {
  return new PusherJs(process.env.NEXT_PUBLIC_PUSHER_KEY!, {
    cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER!,
    authEndpoint: "/api/pusher/auth",
    authTransport: "ajax",
  });
}

export function getPusherClient(): PusherJs {
  if (typeof window === "undefined") throw new Error("Pusher client is browser-only");
  if (!globalForPusher.pusherClient) {
    globalForPusher.pusherClient = createPusherClient();
  }
  return globalForPusher.pusherClient;
}
