"use client"

/*
 * The logo in the app chrome, with the mark alive: `LogoCarousel` in still
 * mode standing in for the static mark. It spins once on load and on every
 * page change (`spinKey`), and is otherwise the static mark.
 *
 * Both components take the place of a static one from `logo.tsx` and must
 * occupy exactly its box, or the sidebar shifts when one is swapped for the
 * other. So nothing here is sized by eye: every number is read off the
 * static SVG's own geometry, as a share of its height.
 */

import { LogoCarousel } from "@/components/app/logo-carousel"
import { Wordmark } from "@/components/ui/logo"
import { LOGO_MAGNIFICATION } from "@/lib/logo-ring"

// LogoMark (viewBox 581 × 407): the circle is the full height; its centre
// sits left of the middle because the right ellipse is the wider one.
const MARK = { width: 581 / 407, circleX: 265.863 / 407 }

// LogoHorizontal (viewBox 856 × 171): the mark is 170.131 tall (the circle),
// the wordmark starts 33.169 after it and is 96.87 tall, 579.651 wide.
const LOCKUP = { mark: 170.131 / 171, gap: 33.169 / 171, wordHeight: 96.87 / 171, wordWidth: 579.651 / 171 }

/** Stands in for `LogoMark` at `height` px. */
export function LogoMarkAnimated({ height, spinKey, className }: { height: number; spinKey?: unknown; className?: string }) {
  // The carousel draws its front disc larger than its own box, so the box is
  // sized for the circle to come out exactly `height` across.
  const size = height / LOGO_MAGNIFICATION
  return (
    <span
      className={`relative block shrink-0 ${className ?? ""}`}
      style={{ width: height * MARK.width, height }}
    >
      <span
        className="absolute"
        style={{ left: height * MARK.circleX - size / 2, top: (height - size) / 2 }}
      >
        <LogoCarousel still size={size} spinKey={spinKey} />
      </span>
    </span>
  )
}

/** Stands in for `LogoHorizontal` at `height` px. */
export function LogoHorizontalAnimated({ height, spinKey, className }: { height: number; spinKey?: unknown; className?: string }) {
  return (
    <span
      role="img"
      aria-label="Muza"
      className={`flex shrink-0 items-center text-foreground ${className ?? ""}`}
      style={{ height, gap: height * LOCKUP.gap }}
    >
      <LogoMarkAnimated height={height * LOCKUP.mark} spinKey={spinKey} />
      <span className="block" style={{ height: height * LOCKUP.wordHeight, width: height * LOCKUP.wordWidth }}>
        <Wordmark className="size-full" />
      </span>
    </span>
  )
}
