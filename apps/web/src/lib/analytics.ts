export type AnalyticsEventType =
  | "page_view"
  | "listing_view"
  | "search"
  | "buy_click"
  | "offer_click"
  | "message_click"
  | "sell_step";

function getSessionId(): string {
  if (typeof window === "undefined") return "";
  try {
    let id = window.sessionStorage.getItem("curio_sid");
    if (!id) {
      id = typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      window.sessionStorage.setItem("curio_sid", id);
    }
    return id;
  } catch {
    return "";
  }
}

export function trackEvent(
  eventType: AnalyticsEventType,
  options?: {
    path?: string;
    listingId?: number | string | null;
    metadata?: Record<string, unknown>;
  }
): void {
  if (typeof window === "undefined") return;

  const rawListingId = options?.listingId;
  const parsedListingId =
    rawListingId !== undefined && rawListingId !== null && /^\d+$/.test(String(rawListingId))
      ? Number(rawListingId)
      : null;

  const payload = JSON.stringify({
    eventType,
    sessionId: getSessionId(),
    path: options?.path || window.location.pathname,
    listingId: parsedListingId,
    referrer: document.referrer || null,
    metadata: options?.metadata || null,
  });

  try {
    if (navigator.sendBeacon) {
      const blob = new Blob([payload], { type: "application/json" });
      navigator.sendBeacon("/api/analytics", blob);
      return;
    }
    fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Never interrupt UX for analytics
  }
}
