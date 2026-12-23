"use client"

/*
 * GalleryDots — how many pictures a swipeable strip has and which one shows.
 * A press on a dot goes to its picture.
 *
 * Small on purpose, a hint and not a control bar: at rest there are only the
 * dots. When a pointer comes near, the strip shows its surface, so it reads as
 * something to press. The dots are 5px, what can be pressed is 20 by 28.
 *
 * The colours come from `foreground`, so it stands on a light page and inside
 * a `dark` panel alike. With fewer than two pictures it renders nothing: one
 * dot says there is something to swipe, and there is not.
 */

import { cn } from "@/lib/utils"

export function GalleryDots({ count, current, onSelect, className }: {
  count: number
  /** Index of the picture that shows. */
  current: number
  onSelect: (index: number) => void
  /** Position only. */
  className?: string
}) {
  if (count < 2) return null
  return (
    <div data-slot="gallery-dots" className={cn("flex w-fit rounded-full px-1.5 transition-colors duration-150 ease-out hover:bg-foreground/10", className)}>
      {Array.from({ length: count }, (_, i) => (
        <button
          key={i}
          type="button"
          aria-label={`Picture ${i + 1} of ${count}`}
          aria-current={i === current || undefined}
          onClick={() => onSelect(i)}
          className="group/dot grid h-7 w-5 cursor-pointer place-items-center rounded-full outline-none focus-ring"
        >
          <span className={cn("size-1.25 rounded-full transition-colors duration-150 ease-out", i === current ? "bg-foreground/90" : "bg-foreground/35 group-hover/dot:bg-foreground/70")} />
        </button>
      ))}
    </div>
  )
}
