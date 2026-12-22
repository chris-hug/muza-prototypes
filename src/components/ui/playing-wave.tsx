"use client"

/*
 * PlayingWave — the now-playing mark: the logo, turning at a constant speed
 * for as long as something plays. Same ring as `LogoCarousel`
 * (`lib/logo-ring.ts`), so it passes through the logo mark at every quarter
 * turn. No bounce, float or tilt: at 28px, beside a song title, those read as
 * jitter.
 *
 * DRAWN AS SVG. It was four CSS 3D dots (`preserve-3d` + `perspective`). The
 * browser painted those into a bitmap and stretched it, so they were soft at
 * 28px even when rendered at double size, and smeared whenever an ancestor
 * faded. Paths are drawn fresh every frame, and any host may fade them.
 *
 * ONE CLOCK FOR ALL OF THEM. The mark is mounted, invisible, in every song
 * row, so that it can crossfade with the track number. A loop per mark would
 * redraw hundreds of hidden ones. So a mark only joins the clock while
 * `active`, and the clock stops when none is left. It also computes the
 * frame once and hands the same paths to every active mark.
 *
 * Under prefers-reduced-motion it stands still as the logo.
 */

import { useEffect, useRef } from "react"

import { DISCS, LOGO_MAGNIFICATION, STEP, UNIT, outline, rim } from "@/lib/logo-ring"
import { cn } from "@/lib/utils"

export interface PlayingWaveProps {
  /** Outer box edge in px. Default 28, the song row's and the cover
   *  button's size. Everything inside scales with it. */
  size?: number
  /** Whether it turns. A host that keeps it mounted while hidden passes its
   *  playing state, so hidden marks cost nothing. */
  active?: boolean
  className?: string
}

// Degrees per second: a full turn in 8 s, as before.
const SPEED = 45
// The front disc's diameter as a share of the box. As before: 42% of the
// box, magnified 25/17 by the old perspective.
const FRONT = 0.42 * (25 / 17)
const VIEW = (UNIT * LOGO_MAGNIFICATION) / FRONT
// 48 corners: within 0.04px of a true circle at 56px.
const RIM = rim(48)

const draw = (turn: number) =>
  Array.from({ length: DISCS }, (_, i) => outline(turn + i * STEP, 1, 0, 0, 0, 0, RIM).d)
const REST = draw(0)

const active = new Set<SVGSVGElement>()
let raf = 0
let last = 0
let turn = 0

function frame(now: number) {
  raf = requestAnimationFrame(frame)
  // Capped, so a tab coming back from the background carries on, not jumps.
  turn = (turn + Math.min(0.05, last ? (now - last) / 1000 : 0) * SPEED) % 360
  last = now
  const paths = draw(turn)
  for (const svg of active) paths.forEach((d, i) => svg.children[i].setAttribute("d", d))
}

function join(svg: SVGSVGElement) {
  active.add(svg)
  if (!raf) { last = 0; raf = requestAnimationFrame(frame) }
  return () => {
    active.delete(svg)
    if (!active.size) { cancelAnimationFrame(raf); raf = 0 }
  }
}

export function PlayingWave({ size = 28, active: turning = true, className }: PlayingWaveProps) {
  const ref = useRef<SVGSVGElement>(null)

  useEffect(() => {
    if (!turning || !ref.current) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    return join(ref.current)
  }, [turning])

  return (
    <svg
      ref={ref}
      aria-hidden="true"
      viewBox={`${-VIEW / 2} ${-VIEW / 2} ${VIEW} ${VIEW}`}
      width={size}
      height={size}
      shapeRendering="geometricPrecision"
      fill="currentColor"
      className={cn("inline-block shrink-0", className)}
    >
      {REST.map((d, i) => <path key={i} d={d} />)}
    </svg>
  )
}
