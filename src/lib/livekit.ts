import { AccessToken, RoomServiceClient } from "livekit-server-sdk";

const LIVEKIT_URL = process.env.LIVEKIT_URL!;
const LIVEKIT_API_KEY = process.env.LIVEKIT_API_KEY!;
const LIVEKIT_API_SECRET = process.env.LIVEKIT_API_SECRET!;

// Room service client for server-side room management
export const roomService = new RoomServiceClient(
  LIVEKIT_URL,
  LIVEKIT_API_KEY,
  LIVEKIT_API_SECRET
);

// Generate a participant token for a user to join a specific room
export async function createRoomToken(
  roomName: string,
  userId: string,
  displayName: string
): Promise<string> {
  const at = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET, {
    identity: userId,
    name: displayName,
    ttl: "2h",
  });

  at.addGrant({
    room: roomName,
    roomJoin: true,
    canPublish: true,
    canSubscribe: true,
    canPublishData: true, // Enables data channel for in-call chat
  });

  return await at.toJwt();
}

// Generate a unique room name for a roulette session
export function generateRoomName(): string {
  return `roulette-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

// Delete a room from LiveKit server (cleanup after session ends)
export async function deleteRoom(roomName: string): Promise<void> {
  try {
    await roomService.deleteRoom(roomName);
  } catch {
    // Room may already be empty/deleted — not a critical error
  }
}
