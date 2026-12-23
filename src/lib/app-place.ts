/*
 * app-place — where you last were in the product, as its query string.
 *
 * The design-system shell and the bare product are two views of one app, and
 * going from one to the other must not cost you your place. The product writes
 * its place on every navigation; the shell reads it when it opens the product
 * in its frame and when you leave the shell.
 *
 * `sessionStorage`, because it is shared between a tab and a same-origin frame
 * inside it. So a page opened INSIDE the shell's App view is also where you
 * land after leaving the shell, with no messaging between the two windows.
 * It is not shared between tabs, which is right: each tab has its own place.
 */

const KEY = "muza:app-place"

export function rememberAppPlace(params: URLSearchParams) {
  const place = new URLSearchParams(params)
  // Facts about the window or the shell, not about the place.
  for (const key of ["embed", "tab", "section"]) place.delete(key)
  try { window.sessionStorage.setItem(KEY, place.toString()) } catch { /* private mode */ }
}

export function readAppPlace(): URLSearchParams {
  try { return new URLSearchParams(window.sessionStorage.getItem(KEY) ?? "") } catch { return new URLSearchParams() }
}
