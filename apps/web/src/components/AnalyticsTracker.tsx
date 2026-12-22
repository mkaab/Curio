"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { trackEvent } from "@/lib/analytics";
import { extractListingId } from "@/lib/listings";

export function AnalyticsTracker() {
  const pathname = usePathname();
  const lastTrackedPath = useRef<string | null>(null);

  useEffect(() => {
    if (!pathname || pathname === lastTrackedPath.current) return;
    // Skip admin dashboard hits from public traffic metrics
    if (pathname.startsWith("/admin")) return;

    lastTrackedPath.current = pathname;

    if (pathname.startsWith("/item/")) {
      const rawSegment = pathname.replace("/item/", "").split("/")[0];
      const numericId = extractListingId(rawSegment);
      trackEvent("listing_view", { path: pathname, listingId: numericId });
    } else {
      trackEvent("page_view", { path: pathname });
    }
  }, [pathname]);

  return null;
}
