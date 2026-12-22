"use client"

import * as React from "react"
import { AlertDialog as AlertDialogPrimitive } from "@base-ui/react/alert-dialog"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

// ─── Alert Dialog ─────────────────────────────────────────────────────────────
//
// Figma source: L9yw4Yaec9YtAXGxP8q4fu › node 83:122
//
// Used for destructive or irreversible confirmations (e.g. delete track,
// remove release). Blocks interaction with a backdrop.
//
// Anatomy:
//   <AlertDialog>
//     <AlertDialogTrigger>
//     <AlertDialogContent>
//       <AlertDialogTitle>
//       <AlertDialogDescription>
//       <AlertDialogFooter>
//         <AlertDialogCancel>
//         <AlertDialogAction>
// ─────────────────────────────────────────────────────────────────────────────

function AlertDialog({ ...props }: AlertDialogPrimitive.Root.Props) {
  return <AlertDialogPrimitive.Root data-slot="alert-dialog" {...props} />
}

function AlertDialogTrigger({ ...props }: AlertDialogPrimitive.Trigger.Props) {
  return <AlertDialogPrimitive.Trigger data-slot="alert-dialog-trigger" {...props} />
}

function AlertDialogPortal({ ...props }: AlertDialogPrimitive.Portal.Props) {
  return <AlertDialogPrimitive.Portal data-slot="alert-dialog-portal" {...props} />
}

function AlertDialogBackdrop({
  className,
  ...props
}: AlertDialogPrimitive.Backdrop.Props) {
  return (
    <AlertDialogPrimitive.Backdrop
      data-slot="alert-dialog-backdrop"
      className={cn(
        "fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px]",
        "data-open:animate-in data-open:fade-in-0",
        "duration-200",
        className
      )}
      {...props}
    />
  )
}

function AlertDialogContent({
  className,
  children,
  ...props
}: AlertDialogPrimitive.Popup.Props) {
  return (
    <AlertDialogPortal>
      <AlertDialogBackdrop />
      <AlertDialogPrimitive.Popup
        data-slot="alert-dialog-content"
        className={cn(
          // Position — same app-wide rule as Dialog: bottom sheet on mobile,
          // centered modal on desktop (sm+, 640).
          "fixed z-50 w-full",
          "inset-x-0 bottom-0 top-auto translate-x-0 translate-y-0 max-w-full rounded-b-none rounded-t-[28px]",
          "data-open:slide-in-from-bottom-4 data-open:zoom-in-100",
          "sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 sm:max-w-md sm:rounded-2xl",
          "sm:data-open:slide-in-from-bottom-0 sm:data-open:zoom-in-95",
          // Surface — bg-background (never bg-white)
          "bg-background border border-border",
          // Spacing
          "px-3 py-6 sm:p-6 shadow-xl",
          // Animations
          "data-open:animate-in data-open:fade-in-0",
          "duration-200",
          "outline-none",
          className
        )}
        {...props}
      >
        {children}
      </AlertDialogPrimitive.Popup>
    </AlertDialogPortal>
  )
}

function AlertDialogHeader({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-header"
      className={cn("flex flex-col gap-2 mb-4", className)}
      {...props}
    />
  )
}

function AlertDialogFooter({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-footer"
      /* STACKED on a phone, a row from `sm` — the same shape `DialogFooter`
         takes, and for the same reason. Two `lg` buttons carry `px-10` each,
         so a row of "Keep picking" and "Discard" is wider than a 375px sheet:
         the outline button ran off the left edge with its label clipped, on
         the one dialog whose whole job is to be read before answering.
         `flex-col-reverse` puts the confirming action on TOP and the way out
         underneath — the platform order, and the one that keeps the
         destructive button away from the thumb's resting place. */
      className={cn(
        "flex flex-col-reverse gap-2 mt-6 sm:flex-row sm:justify-end",
        className,
      )}
      {...props}
    />
  )
}

function AlertDialogTitle({
  className,
  ...props
}: AlertDialogPrimitive.Title.Props) {
  return (
    <AlertDialogPrimitive.Title
      data-slot="alert-dialog-title"
      className={cn("text-base font-medium text-foreground leading-snug", className)}
      {...props}
    />
  )
}

function AlertDialogDescription({
  className,
  ...props
}: AlertDialogPrimitive.Description.Props) {
  return (
    <AlertDialogPrimitive.Description
      data-slot="alert-dialog-description"
      className={cn("text-small text-muted-foreground leading-relaxed", className)}
      {...props}
    />
  )
}

function AlertDialogAction({
  children,
  className,
  ...props
}: AlertDialogPrimitive.Close.Props) {
  return (
    <AlertDialogPrimitive.Close
      data-slot="alert-dialog-action"
      // `lg` (48px), like every other action that confirms something: this
      // dialog is most often read with a thumb, and it is the last chance to
      // decline. The size is fixed here rather than at each call site.
      render={<Button variant="destructive" size="lg" className={cn("w-full sm:w-auto", className)} />}
      {...props}
    >
      {children}
    </AlertDialogPrimitive.Close>
  )
}

function AlertDialogCancel({
  children,
  className,
  ...props
}: AlertDialogPrimitive.Close.Props) {
  return (
    <AlertDialogPrimitive.Close
      data-slot="alert-dialog-cancel"
      render={<Button variant="outline" size="lg" className={cn("w-full sm:w-auto", className)} />}
      {...props}
    >
      {children}
    </AlertDialogPrimitive.Close>
  )
}

export {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogPortal,
  AlertDialogBackdrop,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
}
