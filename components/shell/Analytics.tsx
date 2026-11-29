"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";

const GA_ID = process.env.NEXT_PUBLIC_GA_ID;

// EEA + UK + Switzerland: analytics stays OFF there until a consent banner (CMP) grants it.
const CONSENT_DENIED_REGIONS = [
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU",
  "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE", "IS", "LI", "NO", "GB", "CH",
];

/**
 * Google Analytics 4 (Realtime report = live visitors).
 * - Loads only when NEXT_PUBLIC_GA_ID is set (e.g. G-ABC123XYZ), so dev and previews stay clean.
 * - Never counts /admin pages, and never counts a browser that has logged into /admin
 *   (localStorage "gw_notrack"), so your own visits do not pollute the live numbers.
 */
export default function Analytics() {
  const pathname = usePathname();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!GA_ID) return;
    let ownBrowser = false;
    try {
      ownBrowser = window.localStorage.getItem("gw_notrack") === "1";
    } catch {
      /* storage blocked: track normally */
    }
    const off = ownBrowser || pathname.startsWith("/admin");
    // Official GA switch: stops every hit while true (also for in-page navigation).
    (window as unknown as Record<string, unknown>)[`ga-disable-${GA_ID}`] = off;
    setReady(!ownBrowser);
  }, [pathname]);

  if (!GA_ID || !ready) return null;

  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
      <Script id="ga4-init" strategy="afterInteractive">
        {`
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('consent', 'default', {
  analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
  region: ${JSON.stringify(CONSENT_DENIED_REGIONS)}
});
gtag('js', new Date());
gtag('config', '${GA_ID}');
`}
      </Script>
    </>
  );
}
