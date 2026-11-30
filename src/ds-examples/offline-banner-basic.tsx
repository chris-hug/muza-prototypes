"use client"

/*
 * Offline Banner — forced on with `offline`, so it can be seen without
 * pulling the cable. In the app it is placed once above the top bar with no
 * props and appears only while the device is offline.
 *
 * This file is a CALL SITE, not a copy: it renders the real `OfflineBanner`.
 */

import { OfflineBanner } from "@/components/ui/offline-banner"

export default function OfflineBannerBasicExample() {
  return (
    <div className="w-full">
      <OfflineBanner offline />
    </div>
  )
}
