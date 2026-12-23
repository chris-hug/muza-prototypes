/*
 * shell-messages — what the design-system shell and the app in its frame say
 * to each other. Same origin, so both sides check that and nothing else.
 *
 * The app speaks first ("ready"), on every full load. The shell cannot know
 * when a frame has hydrated, and a message sent at `onload` can arrive before
 * anything listens.
 */

/** Shell → app. `show` names a design-system section to find on the page. */
export interface ShellState { type: "muza:shell"; inspect: boolean; show: string | null }

/** App → shell. */
export type AppMessage =
  | { type: "muza:ready" }
  /** A component was picked in Inspect. */
  | { type: "muza:open-section"; id: string }
  /** The component asked for with `show` came on screen. */
  | { type: "muza:shown"; id: string }
  /** Escape in the frame. */
  | { type: "muza:inspect-off" }

export function tellShell(message: AppMessage) {
  window.parent.postMessage(message, window.location.origin)
}
