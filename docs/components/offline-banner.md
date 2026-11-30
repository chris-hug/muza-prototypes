---
title: Offline Banner
source: src/components/ui/offline-banner.tsx
related: [alerts, local-badge, toast]
usage:
  - App shell, above the top bar, while the device is offline | /?page=Home
---

`OfflineBanner` is the strip across the top of the app while the device has
no connection. It says what still works — "You're offline. Music on this
device still plays." — because offline is a state the app is built for
(downloads, imported files), not an error. It renders nothing while online
and detects the connection itself, so the shell places it once.

## Anatomy

```tsx
<OfflineBanner />          // app shell: shows itself while offline
<OfflineBanner offline />  // forced on (design-system page)
```

- **Strip** — `bg-muted`, full width of the content column, `px-4 py-1.5`,
  centred. `role="status"`, so a screen reader announces it when it appears.
- **Icon** — `CloudOff`, `size-4`. Not `WifiOff`: its three arcs are cut
  into five pieces by the slash, and at this size it read as a broken drawing
  rather than a sign. The cloud is one closed outline with one cut. It is also
  the more accurate word — a device on Wi-Fi can still have no internet.
- **Text** — `text-xsmall text-muted-foreground`, one sentence: the state,
  then what still works.

## Behaviour

- `useOnline()` (exported) is `navigator.onLine` through
  `useSyncExternalStore`, listening to `online` / `offline`. The server
  snapshot is online, so the banner never appears in server HTML and
  hydration cannot disagree about it.
- Placement: **in flow above the top bar**, never over the page. The top bar
  is absolute over the scroll area; the banner sits outside that box, so
  when it appears the whole column moves down by its height and nothing is
  covered.

## Touch

Nothing to tap: a status line, not a control. It takes 32px of height on a
phone while shown, which is why it is one line.

## Open questions

- A "Back online" moment when the connection returns (a toast?) — today the
  strip simply goes.
