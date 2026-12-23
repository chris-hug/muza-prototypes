/*
 * signed-in — is anybody logged in? Only the top bars read it so far.
 *
 * The prototype has no accounts, so this is a switch: "Sign out" in the profile
 * menu turns it off, sending the login form turns it on. `?signedout=1` opens
 * any page signed out, for a link to share. The tab remembers the choice, since
 * most navigations replace the query string.
 */

import { useSyncExternalStore } from "react"

const KEY = "muza:signed-out"
const listeners = new Set<() => void>()
let value: boolean | null = null

function read(): boolean {
  if (value === null) {
    let out = new URLSearchParams(window.location.search).get("signedout") === "1"
    try { out ||= sessionStorage.getItem(KEY) === "1" } catch { /* storage is off */ }
    value = !out
  }
  return value
}

export function setSignedIn(next: boolean) {
  value = next
  try { next ? sessionStorage.removeItem(KEY) : sessionStorage.setItem(KEY, "1") } catch { /* storage is off */ }
  listeners.forEach(l => l())
}

export function useSignedIn(): boolean {
  return useSyncExternalStore(
    l => { listeners.add(l); return () => { listeners.delete(l) } },
    read,
    () => true,
  )
}
