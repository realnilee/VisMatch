// Client-side analytics helpers. Import only in "use client" components or useEffect.
// Works gracefully when posthog is not configured.

type EventProps = Record<string, string | number | boolean | null | undefined>;

function ph() {
  if (typeof window === "undefined") return null;
  // posthog-js attaches to window.posthog after init
  return (window as unknown as { posthog?: { capture: (e: string, p?: EventProps) => void } }).posthog ?? null;
}

export function track(event: string, props?: EventProps) {
  ph()?.capture(event, props);

  // Yandex Metrika
  const ym = (window as unknown as { ym?: (id: number, action: string, target: string) => void }).ym;
  const ymId = (window as unknown as { __YM_ID__?: number }).__YM_ID__;
  if (ym && ymId) {
    ym(ymId, "reachGoal", event);
  }
}

// Pre-defined events
export const Analytics = {
  register:        ()                               => track("user_registered"),
  login:           ()                               => track("user_logged_in"),
  like:            (targetId: string)               => track("like_sent",        { targetId }),
  superLike:       (targetId: string)               => track("superlike_sent",   { targetId }),
  match:           (matchId: string)                => track("match_created",    { matchId }),
  giftSent:        (giftSlug: string, coins: number) => track("gift_sent",       { giftSlug, coins }),
  purchase:        (type: string, amount: number)   => track("purchase",         { type, amount }),
  boostActivated:  (plan: string)                   => track("boost_activated",  { plan }),
  premiumOpen:     ()                               => track("premium_page_open"),
  shopOpen:        ()                               => track("coin_shop_open"),
  paymentStarted:  (type: string, amount: number)   => track("payment_started",  { type, amount }),
  paymentSuccess:  (type: string, amount: number)   => track("payment_success",  { type, amount }),
};
