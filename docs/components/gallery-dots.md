---
title: Gallery Dots
source: src/components/ui/gallery-dots.tsx
related: [release-shop, stepper, card-rail]
usage:
  - Album › Shop this release | /?page=Album&album=lanquidity
---

`GalleryDots` stand under a strip of pictures that shows one at a time. They
say how many there are and which one is on screen, and a press on a dot goes
to its picture.

## Behaviour

- **At rest only the dots.** On hover the strip gets a translucent surface, and
  the dot under the pointer gets stronger.
- **The dot is small, the target is not.** Each dot is 5px in a target of 20 by
  28px, so neighbouring targets touch and none is missed between two dots.
- **Keyboard.** Every dot is a button with the system's `focus-ring`, and the
  current one is announced as current.
- **On touch the swipe is the way.** The dots work there too, but nobody has to
  hit one.
- **One picture has no dots.** The component renders nothing below two.
- **Any ground.** The colours come from `foreground`, so the same dots stand on
  a page and inside a `dark` panel.

## Usage

```tsx
<GalleryDots
  count={images.length}
  current={current}
  onSelect={i => strip.current?.scrollTo({ left: i * strip.current.clientWidth })}
/>
```

| Prop | What it does |
|---|---|
| `count` | how many pictures |
| `current` | index of the one that shows; take it from the strip's scroll position, so a swipe moves the dots |
| `onSelect` | called with the index of the pressed dot |
| `className` | position only |

## When not

- **Steps of a task**: use the [Stepper](stepper.md).
- **Cards in a row**: a [Card Rail](card-rail.md) has arrows and shows a cut-off
  card.
- **Where the pictures themselves should be compared**: use thumbnails, as the
  product dialog does.
