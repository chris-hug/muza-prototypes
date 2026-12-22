import { clsx, type ClassValue } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

// Register custom font-size classes so they don't conflict with text-color classes.
// Without this, tailwind-merge treats `text-2xsmall` and `text-primary-foreground` as
// the same conflict group — the last one wins and the color gets stripped.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [
        { text: ["xxs", "2xsmall", "xsmall", "small", "large", "xlarge", "2xlarge", "3xlarge", "4xlarge"] },
      ],
      // tailwind-merge 3.5 does not know `max-h-none`, so it never dropped it.
      // The Dialog's `sm:max-h-none` stayed beside a call site's
      // `sm:max-h-[90vh]` and won by stylesheet order: the purchase dialog was
      // 977px tall in a 900px window, its Pay button cut off.
      "max-h": ["max-h-none"],
    },
  },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
