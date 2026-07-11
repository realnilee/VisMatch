import { create } from "zustand";

export type RouletteStage = "lobby" | "searching" | "connected" | "partner_left";

export type RoulettePartner = {
  displayName: string;
  avatarUrl: string | null;
  city: string | null;
  age: number | null;
  isVerified?: boolean;
};

export type RouletteSession = {
  roomName: string;
  token: string;
  livekitUrl: string;
  partner: RoulettePartner;
};

type RouletteState = {
  stage: RouletteStage;
  session: RouletteSession | null;
  waitSeconds: number;
  error: string | null;

  setStage: (stage: RouletteStage) => void;
  setSession: (session: RouletteSession) => void;
  setWaitSeconds: (s: number) => void;
  setError: (e: string | null) => void;
  reset: () => void;
};

const INITIAL = {
  stage: "lobby" as RouletteStage,
  session: null,
  waitSeconds: 0,
  error: null,
};

export const useRouletteStore = create<RouletteState>((set) => ({
  ...INITIAL,
  setStage: (stage) => set({ stage }),
  setSession: (session) => set({ session, stage: "connected" }),
  setWaitSeconds: (waitSeconds) => set({ waitSeconds }),
  setError: (error) => set({ error }),
  reset: () => set(INITIAL),
}));
