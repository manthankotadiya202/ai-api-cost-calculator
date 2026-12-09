"use client";

import { useEffect, useRef } from "react";
import { site } from "@/lib/site";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

/**
 * One AdSense unit. Renders nothing until NEXT_PUBLIC_ADSENSE_CLIENT and a slot id are set,
 * so the site has no empty boxes while it waits for AdSense approval.
 */
export function AdSlot({ slot, className = "" }: { slot?: string; className?: string }) {
  const pushed = useRef(false);
  const slotId = slot ?? process.env.NEXT_PUBLIC_ADSENSE_SLOT;

  useEffect(() => {
    if (!site.adsenseClient || !slotId || pushed.current) return;
    pushed.current = true;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // Ad blockers throw here; the page works without ads.
    }
  }, [slotId]);

  if (!site.adsenseClient || !slotId) return null;

  return (
    <aside aria-label="Advertisement" className={`my-10 ${className}`}>
      <ins
        className="adsbygoogle block"
        data-ad-client={site.adsenseClient}
        data-ad-slot={slotId}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
}
