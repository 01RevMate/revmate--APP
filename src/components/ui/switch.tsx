import * as React from "react";
import * as SwitchPrimitives from "@radix-ui/react-switch";

import { cn } from "@/lib/utils";

/**
 * The one switch for the whole app. Its look and thumb position live only in
 * the scoped `.rm-switch` rules in styles.css: the thumb sits at a fixed
 * left and only `transform` moves it, driven by Radix's data-state. Don't add
 * size, colour or translate utilities here or at call sites; that's what
 * pushed thumbs outside the track before. Class names deliberately contain
 * no "bg-" so the generic button hover/press effects never match.
 */
const Switch = React.forwardRef<
  React.ElementRef<typeof SwitchPrimitives.Root>,
  React.ComponentPropsWithoutRef<typeof SwitchPrimitives.Root>
>(({ className, ...props }, ref) => (
  <SwitchPrimitives.Root className={cn("rm-switch peer", className)} {...props} ref={ref}>
    <SwitchPrimitives.Thumb className="rm-switch-thumb" />
  </SwitchPrimitives.Root>
));
Switch.displayName = SwitchPrimitives.Root.displayName;

export { Switch };
