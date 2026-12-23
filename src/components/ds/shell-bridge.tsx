"use client"

/*
 * ShellBridge — the app's side of the design-system shell. Mounted only when
 * the app runs in the shell's frame (`?embed=1`), so the bare product never
 * loads any of it. The inspector itself pulls in every documented component,
 * and arrives as its own chunk the first time it is needed.
 */

import * as React from "react"

import { tellShell, type ShellState } from "@/lib/shell-messages"

const Inspector = React.lazy(() => import("./inspector"))

export function ShellBridge() {
  const [state, setState] = React.useState<ShellState | null>(null)

  React.useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== window.parent) return
      if (e.data?.type === "muza:shell") setState(e.data as ShellState)
    }
    window.addEventListener("message", onMessage)
    tellShell({ type: "muza:ready" })
    return () => window.removeEventListener("message", onMessage)
  }, [])

  if (!state || (!state.inspect && !state.show)) return null
  return (
    <React.Suspense fallback={null}>
      <Inspector inspect={state.inspect} show={state.show} />
    </React.Suspense>
  )
}
