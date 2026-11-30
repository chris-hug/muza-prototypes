"use client"

/*
 * OfflineBanner — the strip across the top of the app while the device has
 * no connection. It says what still works ("Music on this device still
 * plays"), not only what broke: offline is a state the app is built for
 * (downloads, imported files), not an error.
 *
 * It renders NOTHING while online and owns its own detection
 * (`useOnline`), so the shell places it once and never thinks about it again.
 *
 * Icon: `CloudOff`. The first version used `WifiOff`, whose three arcs are
 * cut into five pieces by the slash — at 14px it read as a broken drawing
 * rather than a sign. The cloud is one closed outline with one cut: the slash
 * reads as the message, not as damage. It is also the more accurate word —
 * the device may be on Wi-Fi and still have no internet.
 *
 * Placement: in flow, ABOVE the top bar, full width of the content column —
 * never over the page, so nothing beneath it is hidden.
 */

import * as React from "react"
import { CloudOff } from "lucide-react"

import { cn } from "@/lib/utils"

const subscribe = (onChange: () => void) => {
  window.addEventListener("online", onChange)
  window.addEventListener("offline", onChange)
  return () => {
    window.removeEventListener("online", onChange)
    window.removeEventListener("offline", onChange)
  }
}

/** `navigator.onLine`, kept live. Online on the server: the banner never
 *  renders into server HTML, so hydration cannot disagree about it. */
export function useOnline(): boolean {
  return React.useSyncExternalStore(subscribe, () => navigator.onLine, () => true)
}

interface OfflineBannerProps {
  /** Force the offline state, for the design-system page. In the app leave
   *  it out: the banner follows the connection by itself. */
  offline?: boolean
  className?: string
}

function OfflineBanner({ offline, className }: OfflineBannerProps) {
  const online = useOnline()
  if (offline === undefined ? online : !offline) return null
  return (
    <div
      role="status"
      data-slot="offline-banner"
      className={cn(
        "flex shrink-0 items-center justify-center gap-2 bg-muted px-4 py-1.5 text-center",
        "text-xsmall text-muted-foreground",
        className,
      )}
    >
      <CloudOff className="size-4 shrink-0" aria-hidden="true" />
      <span>You're offline. Music on this device still plays.</span>
    </div>
  )
}

export { OfflineBanner }
