"use client"

/*
 * OrbitMark — the Muza mark read as ONE FRAME of a rotation (experiment, sits
 * next to AnimatedMark on the Experiments page).
 *
 * AnimatedMark spins five identical bars: it reads as rotation, but at no
 * point does it look like the logo, so it could be anyone's spinner. Here the
 * model is taken from the logo itself: a sphere (the circle, never
 * foreshortens) and two discs standing on a carousel around it. The logo's
 * two side ellipses are exactly those discs seen at an angle — the left one
 * nearly edge-on, the right one turned a little further toward the viewer.
 *
 * So the geometry below is not designed, it is SOLVED from LogoMark's paths
 * (logo.tsx, viewBox 581 × 407): each disc gets the rest angle, orbit radius
 * and size that reproduce its ellipse exactly at angle 0. The mark therefore
 * lands on the real logo, to the pixel, every time it comes to rest.
 *
 * Everything is one opaque colour. Depth is NOT an opacity fade: translucent
 * shapes that overlap add up to muddy greys, and the logo itself is a flat
 * union. The only depth cue is a slight perspective scale (near = larger),
 * which is also what tells the eye which way it turns — without it a flat
 * silhouette is direction-ambiguous.
 *
 * The one thing a flat union cannot show is a disc passing IN FRONT of the
 * sphere: it simply vanished into it, and mid-turn the mark was a blob with a
 * lump. So a disc in front cuts a thin gap out of whatever is behind it (an
 * SVG mask, so it works on any background — no colour is painted). The gap
 * is zero at the rest angle and grows toward the front, which keeps the rest
 * pose the untouched logo. A disc behind the sphere needs nothing: merging
 * into the union IS being hidden.
 *
 *   mode="loop"     one eased turn, then a hold on the logo. The hold is the
 *                   point: a constant-speed spin never shows the brand.
 *   mode="pointer"  rests as the logo. A pointer NEAR the mark turns it on a
 *                   spring; a click or tap throws it one full turn, toward
 *                   the side that was pressed.
 *
 * prefers-reduced-motion: no loop and no spring — the static logo pose.
 * The frame loop also stops while the mark is scrolled out of view.
 */

import { useEffect, useId, useRef } from "react"

// From LogoMark's three paths.
const VIEW_W = 581
const VIEW_H = 407
const AXIS_X = 265.863            // circle centre = the carousel's axis
const CY = 203.449
const SPHERE_R = 203.449
const DISC_R = 153.794            // both side ellipses share this ry
const REST = [
  { cx: 47.701, rx: 47.701 },     // left ellipse
  { cx: 510.118, rx: 70.346 },    // right ellipse
]

// Perspective: scale = 1 + P·depth. Small on purpose — at 0.2 the far disc
// shrank enough to read as a different object rather than the same one behind.
const P = 0.1

// Solve each disc so that phase 0 is the logo. A round disc of radius DISC_R
// shows width DISC_R·cos(a), so the rest angle follows from the ellipse's rx;
// orbit radius and base size then absorb the perspective scale at that angle.
const DISCS = REST.map(({ cx, rx }) => {
  const side = cx < AXIS_X ? -1 : 1
  const a0 = side * Math.acos(rx / DISC_R)
  const s0 = 1 + P * Math.cos(a0)
  return {
    a0,
    orbit: (cx - AXIS_X) / (Math.sin(a0) * s0),
    size: DISC_R / s0,
  }
})

const TURN = 2 * Math.PI
const SPIN_S = 3.2                // loop: seconds for the turn
const HOLD_S = 1.4                // loop: seconds resting on the logo
const GAP = 11                    // widest cut around a front disc (viewBox units)
const SWING = Math.PI / 2         // pointer: turn at the element's edge
// Pointer influence fades to nothing this many element-widths from the mark's
// edge. It used to track the pointer across the whole window, so the mark was
// turned away from the logo whenever the pointer was anywhere left or right
// of it — "at rest" was never true on a real page.
const REACH = 0.75
const STIFFNESS = 60              // pointer spring; with DAMPING 9 it
const DAMPING = 9                 // overshoots once, slightly, then settles

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

function pose(phase: number) {
  return DISCS.map(({ a0, orbit, size }) => {
    const a = a0 + phase
    const depth = Math.cos(a)
    const depth0 = Math.cos(a0)
    const s = 1 + P * depth
    return {
      cx: AXIS_X + orbit * Math.sin(a) * s,
      rx: Math.abs(size * depth * s),
      ry: size * s,
      front: depth >= 0,
      // 0 at the rest angle (and anywhere further back), 1 dead ahead.
      gap: GAP * Math.max(0, (depth - depth0) / (1 - depth0)),
    }
  })
}

const REST_POSE = pose(0)

export function OrbitMark({
  mode = "loop", className,
}: {
  mode?: "loop" | "pointer"
  className?: string
}) {
  const ref = useRef<SVGSVGElement>(null)
  const maskId = useId()

  useEffect(() => {
    const svg = ref.current
    if (!svg) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const discs = Array.from(svg.querySelectorAll<SVGEllipseElement>("[data-disc]"))
    const cuts = Array.from(svg.querySelectorAll<SVGEllipseElement>("[data-cut]"))
    const behind = svg.querySelector<SVGGElement>("[data-behind]")
    const ahead = svg.querySelector<SVGGElement>("[data-ahead]")
    if (!behind || !ahead) return

    let raf = 0
    let last = 0
    let clock = 0                 // loop: seconds into the cycle
    let angle = 0                 // pointer: current phase
    let velocity = 0
    let target = 0                // pointer: where the spring pulls to
    let thrown = 0                // pointer: full turns added by clicks

    const draw = (phase: number) => {
      pose(phase).forEach((p, i) => {
        for (const el of [discs[i], cuts[i]]) {
          el.setAttribute("cx", p.cx.toFixed(2))
          el.setAttribute("rx", p.rx.toFixed(2))
          el.setAttribute("ry", p.ry.toFixed(2))
        }
        // The stroke straddles the disc's edge: the inner half is covered by
        // the disc itself, the outer half is the visible gap.
        cuts[i].setAttribute("stroke-width", (p.gap * 2).toFixed(2))
        // A disc changes layer when edge-on (width 0), so the move is unseen.
        // Behind, it sits in the masked group and is cut like the sphere.
        const layer = p.front ? ahead : behind
        if (discs[i].parentNode !== layer) layer.appendChild(discs[i])
      })
    }

    const frame = (t: number) => {
      // Clamp: after a background tab the first dt would be seconds long and
      // the spring would explode.
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 0
      last = t
      if (mode === "loop") {
        clock = (clock + dt) % (SPIN_S + HOLD_S)
        draw(clock < HOLD_S ? 0 : TURN * easeInOut((clock - HOLD_S) / SPIN_S))
      } else {
        velocity += (STIFFNESS * (target + thrown - angle) - DAMPING * velocity) * dt
        angle += velocity * dt
        draw(angle)
      }
      raf = requestAnimationFrame(frame)
    }

    const onMove = (e: PointerEvent) => {
      const r = svg.getBoundingClientRect()
      const x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2))
      // Distance outside the mark's box, in element-widths, on either axis.
      const dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right)
      const dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom)
      const near = Math.max(0, 1 - Math.hypot(dx, dy) / (r.width * REACH))
      target = SWING * x * near
    }
    const onLeave = () => { target = 0 }
    // A finger has no hover: without this the mark stayed turned to wherever
    // the last touch ended.
    const onUp = (e: PointerEvent) => { if (e.pointerType !== "mouse") target = 0 }
    const onClick = (e: MouseEvent) => {
      const r = svg.getBoundingClientRect()
      thrown += e.clientX < r.left + r.width / 2 ? -TURN : TURN
    }

    // Only spend frames while visible.
    const io = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(raf)
      last = 0
      if (entry.isIntersecting) raf = requestAnimationFrame(frame)
    })
    io.observe(svg)

    if (mode === "pointer") {
      window.addEventListener("pointermove", onMove, { passive: true })
      window.addEventListener("pointerup", onUp, { passive: true })
      window.addEventListener("pointercancel", onUp, { passive: true })
      document.documentElement.addEventListener("pointerleave", onLeave)
      svg.addEventListener("click", onClick)
    }

    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerup", onUp)
      window.removeEventListener("pointercancel", onUp)
      document.documentElement.removeEventListener("pointerleave", onLeave)
      svg.removeEventListener("click", onClick)
    }
  }, [mode])

  return (
    <svg
      ref={ref}
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      // The viewBox is the logo's own, so the rest pose sits flush in it. Mid
      // turn a disc swings a few units past either side (orbit and width peak
      // together); clipped there it showed a flat, cut-off edge.
      overflow="visible"
      aria-hidden="true"
      className={className}
    >
      {/* White keeps, black removes. Sized past the viewBox because discs
          swing outside it. */}
      <mask id={maskId} maskUnits="userSpaceOnUse" x={-VIEW_W} y={-VIEW_H} width={VIEW_W * 3} height={VIEW_H * 3}>
        <rect x={-VIEW_W} y={-VIEW_H} width={VIEW_W * 3} height={VIEW_H * 3} fill="white" />
        {REST_POSE.map((p, i) => (
          <ellipse key={i} data-cut cx={p.cx} cy={CY} rx={p.rx} ry={p.ry} fill="none" stroke="black" strokeWidth={0} />
        ))}
      </mask>
      <g data-behind mask={`url(#${maskId})`}>
        <circle cx={AXIS_X} cy={CY} r={SPHERE_R} fill="currentColor" />
      </g>
      {/* Both discs face the viewer at rest, so they start in front. */}
      <g data-ahead>
        {REST_POSE.map((p, i) => (
          <ellipse key={i} data-disc cx={p.cx} cy={CY} rx={p.rx} ry={p.ry} fill="currentColor" />
        ))}
      </g>
    </svg>
  )
}
