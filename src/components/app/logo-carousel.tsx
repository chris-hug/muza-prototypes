"use client"

/*
 * LogoCarousel — the animated logo mark (Home hero).
 *
 * It replaced AnimatedLogo (`animated-logo.tsx` + a `mal-*` block in app.css,
 * both now only in git history). "The original" below means that one: its
 * look and timings were the brief, its construction was not.
 *
 * The picture: four flat discs stand on a ring, each facing outward, seen in
 * perspective. The front disc is the logo's circle; its two neighbours stand
 * nearly edge-on and are the logo's side ellipses; the fourth hides behind
 * the first.
 *
 * DRAWN AS SVG, NOT CSS 3D. The original (and the first version of this
 * rebuild) let the browser do the 3D: a round div per disc, `rotateY` /
 * `translateZ`, `perspective` on the parent. It looks right but not sharp —
 * the browser paints each disc once into a bitmap and then stretches that
 * bitmap through the transform, so edges come out soft where a disc is
 * magnified and stair-stepped where it stands edge-on. Here the same
 * transform chain is computed in JS (`outline` in lib/logo-ring.ts, shared
 * with the now-playing mark) and each disc is a
 * vector path, so every edge is drawn fresh at the screen's resolution.
 *
 * AT REST IT IS THE LOGO MARK, exactly. The original was not: its ring was
 * symmetric — four equal discs 90° apart — so both side discs came out the
 * same thin sliver, as tall as the circle. The real mark (LogoMark in
 * logo.tsx) has a narrow left ellipse, a wider right one, and both only
 * three-quarters of the circle's height. So the ring here is not designed
 * but SOLVED: for each side the angle, orbit radius and disc size whose
 * perspective projection is that ellipse (`SLOTS`, same file). A disc is not
 * tied to one of those shapes — every disc takes the shape of the place it
 * is passing through, blended smoothly around the ring — so whichever disc
 * a click brings to the front, the picture it settles on is the same mark.
 * Perspective scales with the size for the same reason: at the original's
 * fixed 950px the projection, and with it the mark, changed with the size.
 *
 * What changed is how it is driven. The original spread one click across
 * four class names, three nested setTimeouts, a CSS transition, a keyframe
 * animation and a second set of flags for the idle wobble, so "where is the
 * logo right now" had no single answer. Here ONE frame loop holds a handful
 * of numbers and writes the transforms; a click is a pure function of the
 * time since it happened (`SPIN` below). The timings are the original's,
 * read off its CSS and timers.
 *
 * Differences that are on purpose:
 *
 *   · Blur. The original meant to blur discs passing the back during the
 *     spin, but computed it once at the start of the click — one arbitrary
 *     disc stayed blurred for the whole second, wherever it was. Here blur
 *     follows each disc's real depth every frame. It is also relative to the
 *     logo's size now (8px at 240px), where it was 8px at any size.
 *   · No magnet. The original shrank the front disc by up to a fifth and
 *     pushed it away from a pointer within 300px. Rebuilt, that was the
 *     first thing noticed: with the pointer anywhere near, the circle was
 *     visibly smaller than the mark's and had come away from the left
 *     ellipse. The static mark is the reference, so hovering must not
 *     reshape it.
 *   · Touch. Tilt follows a mouse only. A tap spun the original
 *     too, but also left it tilted toward the finger for good.
 *   · Each disc bobs slightly on its own, on top of the shared float.
 *   · Wobble swings 180° instead of 60°, faster, and ends each swing by
 *     hitting a wall at full speed and settling with one slow sway (`WALL`). When
 *     the pointer moves it brakes to a stop, where the original froze.
 *   · One click made during a spin is remembered and runs after it. The
 *     original ignored clicks until the spin was over.
 *   · prefers-reduced-motion: it stands still as the logo, and is not
 *     clickable.
 *   · No frames are spent while it is scrolled out of view.
 *   · Dropped: the 0.85 opacity on far discs during the spin (it was applied
 *     by the same stale calculation and is not visible in one flat colour),
 *     and the M·U·Z·A letters, which rendered at font-size 0.
 */

import { useEffect, useId, useRef } from "react"
import { DISCS, STEP, UNIT, outline } from "@/lib/logo-ring"

interface LogoCarouselProps {
  /** Number = px. A string is passed through, so callers can size it purely
   *  in CSS (`clamp(…, 20vw, …)`) and skip re-rendering on every resize. */
  size?: number | string
  className?: string
  /** Ambient mode: wobbles from the start, all interactions disabled. */
  ambient?: boolean
  /** Still mode, for the small mark in the chrome: it IS the static mark —
   *  no wobble, float, tilt or click — except that it spins once on mount
   *  and each time `spinKey` changes, then stands again. */
  still?: boolean
  /** Still mode only: a new value triggers one spin (e.g. the current page). */
  spinKey?: unknown
}


// Still mode plays the click's timeline this much faster: at 20px the spin
// is a flourish on a page change, and the hero's 1.45 s felt like waiting.
const STILL_RATE = 1.35

// Idle wobble: ± degrees around the settled pose, 180° end to end. The
// original swung ±30 and turned round in the middle of nowhere. At ±90 each
// end is a slot, so the far end of a swing is the mark again, with the
// neighbouring disc in front.
const WOBBLE_RANGE = 90
// The original's 1.2°/s suited its 60° swing; over 180° it took two and a
// half minutes and read as standing still. At 10°/s a swing is about 20 s:
// slow enough to stay ambient, fast enough to be seen turning.
const WOBBLE_SPEED = 10           // degrees / second — not per frame as in the original, which ran twice as fast at 120 Hz
const WOBBLE_ACCEL = 4            // degrees / second²: full speed after 2.5 s
// The original froze the wobble dead on any mouse move. Here it brakes to a
// stop within half a second.
const WOBBLE_BRAKE = 20           // degrees / second²

/* The end of a swing is a wall. The swing does not slow down on the way in —
   it is about to hit something — it runs a little past the mark at full
   speed, the direction flips in one frame, and it comes back with most of
   its speed. Then it settles with ONE slow sideways sway.

   What was tried on the way here:
     · braking gently into each end — smooth, no character;
     · hard flip plus a 6.5 Hz shudder with the discs squashing 3.5% — a
       staccato rattle, and the squash read as the logo jumping up and down;
     · a springy wall (the reversal spread over 0.6 s) with a 1.5 Hz, 2.5°
       sway — the spring made it slow down before the wall, which is wrong
       for a hit, and the sway on top of the rebound changed direction three
       times in half a second, which flickered.
   So the hit is hard and the aftermath is calm: under one cycle a second,
   about a degree, no squash. */
const WALL = {
  past: 6,                        // degrees beyond the end where it hits
  keep: 0.7,                      // share of its speed it bounces back with
  sway: 1.1,                      // degrees, first swing of the after-sway
  shift: 0.006,                   // × size, sideways shift in step with it
  hz: 0.9,                        // after-sway frequency
  fade: 0.7,                      // seconds for it to fall to 1/e
}
const IDLE_MS = 800               // quiet time before it starts

const FLOAT = 8 / 240             // × size; the original's 8px at its default size
const FLOAT_S = 3
// On top of the shared float each disc bobs a little on its own, so the mark
// reads as four things hanging together rather than one rigid cut-out. Kept
// to a quarter of the shared float: the static mark is the reference, and at
// this size the discs never visibly come apart. Periods are chosen not to
// share a small common multiple, so the pattern does not visibly repeat;
// phases just start them apart. [seconds, radians]
const DRIFT = FLOAT / 4
const DRIFTS = [[4.3, 0], [3.4, 2.1], [5.1, 4.0], [3.8, 5.3]]

const TILT_X = 44                 // degrees at the window's top/bottom edge
const TILT_Y = 14                 // degrees at its left/right edge
const TILT_EASE = 0.35            // share of the gap closed per 60 fps frame

// One click, in milliseconds since it happened.
const SPIN = {
  degrees: 450,                   // a full turn plus one disc on
  turnFrom: 30, turnFor: 1000,
  squashFor: 100, squash: 0.75,
  swellFrom: 200, swellFor: 600, swell: 1.15,
  bounceFrom: 1000, bounceFor: 450,
  blurFor: 500, blur: 8 / 240,    // at the very back, × size
  done: 1450,
  resumeAfter: 350,               // wobble picks up this long after `done`
}
// The landing bounce: [progress, scale].
const BOUNCE: [number, number][] = [[0, 1.15], [0.4, 0.97], [0.65, 1.03], [0.8, 0.99], [1, 1]]

/* CSS cubic-bezier as a function, so the curves are the original's and not
   look-alikes. Bisection on x: 20 steps is far below a pixel here. */
function bezier(x1: number, y1: number, x2: number, y2: number) {
  const at = (a: number, b: number, t: number) => 3 * a * (1 - t) * (1 - t) * t + 3 * b * (1 - t) * t * t + t * t * t
  return (x: number) => {
    if (x <= 0) return 0
    if (x >= 1) return 1
    let lo = 0, hi = 1
    for (let i = 0; i < 20; i++) {
      const mid = (lo + hi) / 2
      if (at(x1, x2, mid) < x) lo = mid
      else hi = mid
    }
    return at(y1, y2, (lo + hi) / 2)
  }
}
const easeInOutCubic = bezier(0.645, 0.045, 0.355, 1)
const easeOut = bezier(0, 0, 0.58, 1)
const easeInOut = bezier(0.42, 0, 0.58, 1)

const clamp01 = (n: number) => Math.max(0, Math.min(1, n))
const mix = (a: number, b: number, t: number) => a + (b - a) * t

/** Disc scale during a click: squash, swell through the turn, bounce home. */
function spinScale(ms: number) {
  if (ms < SPIN.swellFrom) return mix(1, SPIN.squash, easeOut(clamp01(ms / SPIN.squashFor)))
  if (ms < SPIN.bounceFrom) return mix(SPIN.squash, SPIN.swell, easeInOutCubic(clamp01((ms - SPIN.swellFrom) / SPIN.swellFor)))
  const p = clamp01((ms - SPIN.bounceFrom) / SPIN.bounceFor)
  for (let i = 1; i < BOUNCE.length; i++) {
    const [p0, s0] = BOUNCE[i - 1]
    const [p1, s1] = BOUNCE[i]
    if (p <= p1) return mix(s0, s1, easeOut((p - p0) / (p1 - p0)))
  }
  return 1
}

/** How much of the depth blur is on: fades in as the turn starts, out as it lands. */
function spinBlur(ms: number) {
  const fadeIn = easeInOut(clamp01((ms - SPIN.turnFrom) / SPIN.blurFor))
  const fadeOut = easeInOut(clamp01((ms - SPIN.bounceFrom) / SPIN.blurFor))
  return fadeIn * (1 - fadeOut)
}

export function LogoCarousel({ size = 240, className, ambient = false, still = false, spinKey }: LogoCarouselProps) {
  const rootRef = useRef<SVGSVGElement>(null)
  const filterId = useId()
  // The frame loop lives inside the effect below; this is its one handle out.
  const spinRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const discs = Array.from(root.querySelectorAll("path"))
    const blurs = Array.from(root.querySelectorAll("feGaussianBlur"))

    let raf = 0
    let visible = false
    let last = 0
    let clock = 0                 // seconds, for the float
    let settled = 0               // degrees the ring rests at — a multiple of STEP
    let shown = 0                 // degrees it is drawn at
    let spin: { start: number; from: number; to: number } | null = null
    let wobble = 0                // degrees off `settled`
    let wobbleDir = 1
    let wobbleSpeed = 0           // signed, degrees / second
    let queued = 0                // direction of a click made mid-spin, or 0
    let hitAt = -Infinity         // when the swing last hit a wall
    let hitDir = 0                // which way it bounced
    let quietSince = ambient ? -Infinity : performance.now()
    let tiltX = 0, tiltY = 0, tiltXTo = 0, tiltYTo = 0
    const blurred = discs.map(() => 0)

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      // Nothing moves mid-resize: dragging the window edge streams pointer
      // moves the tilt would read as the pointer flying about, and the frame
      // belongs to the relayout anyway.
      if (resizing) { last = 0; return }
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0
      last = now
      clock += dt

      const ease = 1 - Math.pow(1 - TILT_EASE, dt * 60)
      tiltX += (tiltXTo - tiltX) * ease
      tiltY += (tiltYTo - tiltY) * ease

      let scale = 1
      let blur = 0
      if (spin) {
        const ms = (now - spin.start) * (still ? STILL_RATE : 1)
        shown = mix(spin.from, spin.to, easeInOutCubic(clamp01((ms - SPIN.turnFrom) / SPIN.turnFor)))
        scale = spinScale(ms)
        blur = spinBlur(ms)
        if (ms >= SPIN.done) {
          settled = spin.to
          shown = settled
          spin = null
          wobble = 0
          wobbleDir = 1
          wobbleSpeed = 0
          quietSince = Math.max(quietSince, now - IDLE_MS + SPIN.resumeAfter)
          if (queued) { startSpin(queued, now); queued = 0 }
        }
      } else {
        const idle = !still && now - quietSince > IDLE_MS
        const want = idle ? wobbleDir * WOBBLE_SPEED : 0
        const step = (idle ? WOBBLE_ACCEL : WOBBLE_BRAKE) * dt
        wobbleSpeed += Math.max(-step, Math.min(step, want - wobbleSpeed))
        wobble += wobbleSpeed * dt
        const wall = WOBBLE_RANGE + WALL.past
        if (Math.abs(wobble) >= wall && wobble * wobbleSpeed > 0) {
          wobble = Math.sign(wobble) * wall
          wobbleSpeed *= -WALL.keep
          wobbleDir = Math.sign(wobbleSpeed)
          hitAt = now
          hitDir = wobbleDir
        }
        shown = settled + wobble
      }

      // The sway after a hit. Drawn on top of `shown`, never stored in it,
      // so a click during it still starts from the true position.
      let sway = 0
      const since = (now - hitAt) / 1000
      if (!spin && since < WALL.fade * 6) {
        sway = hitDir * Math.exp(-since / WALL.fade) * Math.sin(since * WALL.hz * 2 * Math.PI)
      }

      // Float is added after the projection, as a plain shift — the original
      // moved the whole scene, perspective included. (A sine; its
      // ease-in-out differs by less than a pixel over 8.) It goes into the
      // path rather than a CSS transform on the SVG, which would hand the
      // drawing back to the compositor as a bitmap.
      const lift = still ? 0 : (-FLOAT / 2) * (1 - Math.cos((clock / FLOAT_S) * 2 * Math.PI))

      discs.forEach((disc, i) => {
        const own = still ? 0 : DRIFT * Math.sin((clock / DRIFTS[i][0]) * 2 * Math.PI + DRIFTS[i][1])
        const { d, depth } = outline(shown + sway * WALL.sway + i * STEP, scale, tiltX, tiltY, lift + own, sway * WALL.shift)
        disc.setAttribute("d", d)
        const soft = Math.round(blur * SPIN.blur * Math.max(0, -depth) * UNIT)
        if (soft !== blurred[i]) {
          blurred[i] = soft
          // No filter at all when sharp: a zero blur still costs an offscreen pass.
          if (soft) {
            blurs[i].setAttribute("stdDeviation", String(soft))
            disc.setAttribute("filter", `url(#${filterId}-${i})`)
          } else disc.removeAttribute("filter")
        }
      })

      // Still mode has nothing to do between spins: this frame drew the rest
      // pose, so the loop stops until the next one.
      if (still && !spin) { cancelAnimationFrame(raf); raf = 0 }
    }

    let resizing = false
    let resizeTimer: ReturnType<typeof setTimeout>
    const onResize = () => {
      resizing = true
      clearTimeout(resizeTimer)
      resizeTimer = setTimeout(() => { resizing = false }, 200)
    }

    const onMove = (e: PointerEvent) => {
      if (resizing || e.pointerType !== "mouse") return
      tiltXTo = (e.clientY / window.innerHeight - 0.5) * TILT_X
      tiltYTo = (e.clientX / window.innerWidth - 0.5) * TILT_Y
      // Any movement holds the wobble where it is, as in the original (which
      // stopped it dead; here the frame loop brakes it).
      quietSince = performance.now()
    }
    const onLeave = () => { tiltXTo = 0; tiltYTo = 0 }
    // Starts from wherever the wobble left it, lands on the next disc.
    const startSpin = (dir: number, now: number) => {
      spin = { start: now, from: shown, to: settled + dir * SPIN.degrees }
      if (!raf && visible) { last = 0; raf = requestAnimationFrame(frame) }
    }
    spinRef.current = () => { if (!spin) startSpin(1, performance.now()) }
    const onClick = (e: MouseEvent) => {
      // Left half of the window turns it one way, right half the other.
      const dir = e.clientX < window.innerWidth / 2 ? -1 : 1
      // The original swallowed every click for the 1.45 s a spin takes. One
      // is remembered now and runs as soon as this spin has landed — one, not
      // a queue, so mashing the logo cannot wind up a minute of spinning.
      if (spin) queued = dir
      else startSpin(dir, performance.now())
    }

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      cancelAnimationFrame(raf)
      raf = 0
      last = 0
      if (visible && (!still || spin)) raf = requestAnimationFrame(frame)
    })
    io.observe(root)

    window.addEventListener("resize", onResize, { passive: true })
    if (!ambient && !still) {
      root.addEventListener("click", onClick)
      window.addEventListener("pointermove", onMove, { passive: true })
      document.documentElement.addEventListener("pointerleave", onLeave)
    }

    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(resizeTimer)
      spinRef.current = null
      io.disconnect()
      window.removeEventListener("resize", onResize)
      root.removeEventListener("click", onClick)
      window.removeEventListener("pointermove", onMove)
      document.documentElement.removeEventListener("pointerleave", onLeave)
    }
  }, [ambient, still, filterId])

  // After the effect above, so on mount the loop exists by the time this asks.
  useEffect(() => {
    if (still) spinRef.current?.()
  }, [still, spinKey])

  const sizeCss = typeof size === "number" ? `${size}px` : size

  return (
    <svg
      ref={rootRef}
      viewBox={`${-UNIT / 2} ${-UNIT / 2} ${UNIT} ${UNIT}`}
      // The box is the logo's nominal size, as the original's was; the discs
      // reach past it on every side (the front one is drawn 1.18× as large).
      overflow="visible"
      // Asks for accurate edges over speed; the default lets the browser pick.
      shapeRendering="geometricPrecision"
      aria-hidden="true"
      // Under reduced motion a click does nothing, so it must not look clickable.
      className={`block shrink-0 select-none text-foreground ${ambient || still ? "" : "cursor-pointer motion-reduce:cursor-auto"} ${className ?? ""}`}
      style={{ width: sizeCss, height: sizeCss }}
    >
      {Array.from({ length: DISCS }).map((_, i) => (
        <filter
          key={i}
          id={`${filterId}-${i}`}
          filterUnits="userSpaceOnUse"
          x={-UNIT * 1.5} y={-UNIT * 1.5} width={UNIT * 3} height={UNIT * 3}
        >
          <feGaussianBlur stdDeviation="0" />
        </filter>
      ))}
      {Array.from({ length: DISCS }).map((_, i) => (
        <path key={i} d={outline(i * STEP, 1, 0, 0, 0).d} fill="currentColor" />
      ))}
    </svg>
  )
}
