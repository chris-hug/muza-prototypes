"use client"

/*
 * LayeredMark — AnimatedMark's bar carousel with its three visible faults
 * fixed (experiment, sits next to it on the Experiments page). Same idea:
 * bars orbit a vertical axis, x = sin(angle), width = cos(angle).
 *
 * What was wrong in AnimatedMark, measured on the running page:
 *
 *   · Ghost hairlines. Width was clamped to a minimum of 1.6 and back bars
 *     kept at opacity 0.12, so three of the five bars were ALWAYS drawn as
 *     faint 1.6-wide lines. Here a bar's width follows |cos| all the way to
 *     zero, so it genuinely disappears when edge-on.
 *   · Muddy overlaps. Each bar had its own opacity, so where two translucent
 *     bars crossed the greys added up. Here there are exactly two tones: the
 *     back half lives in one group with a single group opacity (overlaps
 *     inside it stay flat), the front half is fully opaque on top. A bar
 *     changes group at the moment it is edge-on — width zero — so the switch
 *     is invisible.
 *   · No far side. Back bars were slivers, so half the turn was empty. Here
 *     they keep their cos() width behind the axis; a perspective scale
 *     (near = larger) separates front from back instead.
 *
 * prefers-reduced-motion: no spin — one static, symmetric pose.
 * The frame loop also stops while the mark is scrolled out of view.
 */

import { useEffect, useRef } from "react"

const N = 5
const SPREAD = (2 * Math.PI) / N  // full circle, as in AnimatedMark: constant density
const RADIUS = 28                 // orbit radius (viewBox units, centre 50)
const BAR_RX = 15
const BAR_RY = 31
const P = 0.14                    // perspective: scale = 1 + P·depth
const SPEED = 0.5                 // rad/sec
const BACK_OPACITY = 0.22

function place(el: SVGEllipseElement, a: number) {
  const depth = Math.cos(a)
  const s = 1 + P * depth
  el.setAttribute("cx", (50 + RADIUS * Math.sin(a) * s).toFixed(2))
  el.setAttribute("rx", (BAR_RX * Math.abs(depth) * s).toFixed(2))
  el.setAttribute("ry", (BAR_RY * s).toFixed(2))
  return depth
}

export function LayeredMark({ className }: { className?: string }) {
  const ref = useRef<SVGSVGElement>(null)

  useEffect(() => {
    const svg = ref.current
    if (!svg) return
    const back = svg.querySelector<SVGGElement>("[data-back]")
    const front = svg.querySelector<SVGGElement>("[data-front]")
    if (!back || !front) return
    const bars = Array.from(svg.querySelectorAll("ellipse"))

    const draw = (phase: number) => {
      bars
        .map((el, i) => ({ el, depth: place(el, phase + i * SPREAD) }))
        .sort((p, q) => p.depth - q.depth)                 // painter's order
        .forEach(({ el, depth }) => (depth < 0 ? back : front).appendChild(el))
    }

    draw(0)
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

    let raf = 0
    let last = 0
    let phase = 0
    let pointer = 0               // eased -1..1
    let pointerTarget = 0

    const frame = (t: number) => {
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 0
      last = t
      pointer += (pointerTarget - pointer) * 0.06
      phase += dt * SPEED
      draw(phase + pointer * 0.45)
      raf = requestAnimationFrame(frame)
    }

    const onMove = (e: PointerEvent) => {
      const r = svg.getBoundingClientRect()
      pointerTarget = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2))
    }
    window.addEventListener("pointermove", onMove, { passive: true })

    const io = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(raf)
      last = 0
      if (entry.isIntersecting) raf = requestAnimationFrame(frame)
    })
    io.observe(svg)

    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      window.removeEventListener("pointermove", onMove)
    }
  }, [])

  return (
    <svg ref={ref} viewBox="0 0 100 100" aria-hidden="true" className={className}>
      <g data-back opacity={BACK_OPACITY} />
      <g data-front>
        {Array.from({ length: N }).map((_, i) => (
          <ellipse key={i} cx="50" cy="50" rx={BAR_RX} ry={BAR_RY} fill="currentColor" />
        ))}
      </g>
    </svg>
  )
}
