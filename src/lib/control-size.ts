/*
 * The control size ladder — one source for every form control and Button.
 *
 * Three steps, and the promise is simple: a control at `lg` is the same height
 * and the same type size as any other control at `lg`, so a field and the
 * button beside it are one row rather than two guesses.
 *
 *   sm       h-8   32px   text-2xsmall  16px
 *   default  h-10  40px   text-small    19px
 *   lg       h-12  48px   text-small    19px   ← what a field renders at
 *
 * `lg` is the step a form control takes when nobody chooses: `Input`,
 * `SelectTrigger`, `Combobox`, `ChipInput`, `DatePicker` and `InputSelect`
 * all default to it, and every button inside a form block is set to match.
 * `default` is still on the ladder and still reachable by prop — it was the
 * desktop-first number for something you type into on a phone.
 *
 * Type stops climbing at `default`. 19px is the body size of the whole form
 * family; `lg` is a bigger TARGET, not bigger text, and a 21px control label
 * beside a 19px one would reintroduce exactly the mismatch this ladder was
 * built to remove. `sm` drops one step to 16px because 19px in a 32px box
 * leaves no optical room.
 *
 * What sits on a pill's edge differs per control (a chevron, a search icon,
 * nothing at all), so each control composes its own edge — but from the
 * ladders below, not from its own numbers: `CONTROL_PAD_X` for text on the
 * edge, `CONTROL_PAD_GLYPH` for a glyph on it, and `CONTROL_GLYPH_NUDGE` for
 * where that glyph sits vertically. Those two used to be written out in each
 * component, which is how four of them carried the same wrong value.
 *
 * Anything with a `size` prop writes it back as `data-size`, so the ladder can
 * be read off the DOM — that is how the design-system page measures a row of
 * controls without knowing which component drew each one.
 */

export type ControlSize = "sm" | "default" | "lg"

/** Height + type step. The part that MUST match across controls.
 *
 * The line height is part of the step, because it has to FIT: `CONTROL_PAD_Y`
 * and the border leave 20px at `sm` and 22px above it. The inherited 1.5 is
 * 22.5 and 28.5px, and a line taller than its box is not handled the same way
 * everywhere: an `<input>` centres it, a Select's value and a "US$" in front
 * of a price hang from the top. Those sat 1px higher than the number beside
 * them, at every step, until `check:visual` learned to compare them
 * (field/line). */
export const CONTROL_SIZE: Record<ControlSize, string> = {
  sm: "h-8 text-2xsmall leading-5",
  default: "h-10 text-small leading-5.5",
  lg: "h-12 text-small leading-5.5",
}

/** Symmetric padding for a field with nothing on its edges. Grows with the
 *  pill so the text never drifts toward the curve. */
export const CONTROL_PAD_X: Record<ControlSize, string> = {
  sm: "px-3",
  default: "px-4",
  lg: "px-5",
}

/*
 * The 2px optical lift, per step.
 *
 * Founders Grotesk sits low in its em box, so symmetric padding leaves the
 * glyphs visibly below the centre of a pill. Every control in the family
 * corrects it by moving 2px of padding from the bottom to the top — that is
 * what `pt-[6px] pb-[10px]` is on a 40px field, and these are the same
 * correction at the other two heights.
 */
export const CONTROL_PAD_Y: Record<ControlSize, string> = {
  sm: "pt-1 pb-[6px]",
  default: "pt-[6px] pb-[10px]",
  lg: "pt-[10px] pb-[14px]",
}

/*
 * The same lift for a BUTTON's label, per height.
 *
 * A button centres its label with flex, so bottom padding moves it by half:
 * 3px is 1px up at 40, 1px is half a pixel at 32 and 48. The reasoning and
 * the measurements are in `button.tsx`.
 *
 * It lives here because it was written out per component, and Chip, Toggle,
 * Tabs and FilterButton each had the 32px value on a 40px box: their labels
 * sat 1 to 1.5px below the Button beside them. `check:visual` (label/line)
 * now compares every button of one height on the page.
 */
export const CONTROL_LABEL_LIFT: Record<ControlSize, string> = {
  sm: "pb-px",
  default: "pb-[3px]",
  lg: "pb-px",
}

/*
 * A glyph on the edge of a pill — a chevron, a search or calendar icon.
 *
 * INSET. Tighter than text at the same step (a glyph is not a word), and it
 * grows with the height: 10 / 12 / 16. `Select` had `pr-2` at every step,
 * right for the 40px field it was drawn at; when 48px became the default the
 * chevron sat 9px from the edge against the text's 21, inside the curve.
 *
 * NUDGE. `CONTROL_PAD_Y` lifts the text, so a 16px glyph centred in the same
 * box sits high against it and is pushed back down — by ONE pixel at 40
 * and 48px, by half of one at 32. Measured against the cap height of the value, icon
 * centre minus cap centre, at 40 / 48px:
 *
 *   top 0     −1.01px   (high)
 *   top 1px   −0.01px
 *   top 2px   +0.99px   (low)   ← what Select, Combobox, DatePicker and
 *                                 FilterButton each wrote, from April 2026
 *
 * The 2px was reasoned ("the padding moves 2px, so move the glyph 2px") and
 * never measured: the capitals sit 1px above the box's centre, not 2. It is
 * `top`, not `translate`, so it does not compose with a chevron's
 * `rotate-180` into a jump mid-animation.
 *
 * `npm run check:visual` measures this on the rendered page, at every size.
 */
export const CONTROL_PAD_GLYPH: Record<ControlSize, { end: string; both: string }> = {
  sm:      { end: "pr-2.5", both: "px-2.5" },
  default: { end: "pr-3",   both: "px-3" },
  lg:      { end: "pr-4",   both: "px-4" },
}

export const CONTROL_GLYPH_NUDGE: Record<ControlSize, string> = {
  // Half a pixel at 32: the lift is half as large there. Zero left the glyph
  // 0.9px high on a 4x screenshot, a whole one 0.7px low on a 1x screen.
  sm: "relative top-[0.5px]",
  default: "relative top-px",
  lg: "relative top-px",
}

/*
 * For controls whose height is built UP from their children rather than
 * declared — `ChipInput` is the only one — the child height and the wrapper
 * padding that lands the sum exactly on the ladder:
 *
 *   sm       24 + 2 + 4  + 2 border = 32
 *   default  28 + 3 + 7  + 2 border = 40
 *   lg       36 + 3 + 7  + 2 border = 48
 *
 * `min-h` is then a floor, not the thing doing the work. `ChipInput` measured
 * 46.5px for exactly as long as it was the other way around.
 */
export const CONTROL_STACK: Record<ControlSize, { min: string; pad: string; child: string }> = {
  sm:      { min: "min-h-8",  pad: "pt-[2px] pb-[4px]", child: "h-6" },
  default: { min: "min-h-10", pad: "pt-[3px] pb-[7px]", child: "h-7" },
  lg:      { min: "min-h-12", pad: "pt-[3px] pb-[7px]", child: "h-9" },
}
