import { db } from "@/lib/db";

export type DailyReward = "none" | "streak_badge" | "superlike_1" | "superlike_3";

export type LoginStreakResult = {
  streak: number;
  isNewDay: boolean;
  reward: DailyReward;
};

function toDateStr(d: Date): string {
  return d.toISOString().slice(0, 10); // YYYY-MM-DD UTC
}

export async function checkLoginStreak(userId: string): Promise<LoginStreakResult> {
  const profile = await db.profile.findUnique({
    where: { userId },
    select: { loginStreak: true, lastLoginDate: true },
  });
  if (!profile) return { streak: 0, isNewDay: false, reward: "none" };

  const today = toDateStr(new Date());
  const lastDate = profile.lastLoginDate ? toDateStr(profile.lastLoginDate) : null;

  if (lastDate === today) {
    return { streak: profile.loginStreak, isNewDay: false, reward: "none" };
  }

  const yesterday = toDateStr(new Date(Date.now() - 86_400_000));
  const newStreak = lastDate === yesterday ? profile.loginStreak + 1 : 1;

  await db.profile.update({
    where: { userId },
    data: { loginStreak: newStreak, lastLoginDate: new Date() },
  });

  let reward: DailyReward = "none";
  if (newStreak === 3) reward = "superlike_1";
  else if (newStreak === 7) reward = "superlike_3";
  else if (newStreak >= 1) reward = "streak_badge";

  return { streak: newStreak, isNewDay: true, reward };
}

export function streakRewardLabel(reward: DailyReward): string {
  switch (reward) {
    case "streak_badge":  return "Серия посещений активна!";
    case "superlike_1":  return "+1 суперлайк за серию 3 дня!";
    case "superlike_3":  return "+3 суперлайка за серию 7 дней!";
    default: return "";
  }
}

export const STREAK_REWARDS: { days: number; label: string; reward: DailyReward }[] = [
  { days: 1,  label: "Бейдж стрика",    reward: "streak_badge"  },
  { days: 3,  label: "+1 суперлайк",    reward: "superlike_1"   },
  { days: 7,  label: "+3 суперлайка",   reward: "superlike_3"   },
  { days: 14, label: "Boost (скоро)",   reward: "none"          },
];
