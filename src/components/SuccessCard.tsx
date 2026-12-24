/*
 * From [The Largest Library of Open-Source UI elements](https://Uiverse.io) by seyed-mohsen-mousavi - [Card by seyed-mohsen-mousavi made with Tailwind](https://uiverse.io/seyed-mohsen-mousavi/wicked-chipmunk-81)
 * MIT License, Copyright (c) seyed-mohsen-mousavi (SEYED).
 *
 * Adapted for RevMate: light and dark colours with readable contrast, no fixed
 * height (text wraps instead of clipping), a 44px dismiss button with a label,
 * and a drawn tick that respects reduced motion. Only show it after an
 * operation has actually been confirmed — never optimistically.
 */
import { Check, X } from "lucide-react";

export function SuccessCard({
  title,
  description,
  onDismiss,
}: {
  title: string;
  description?: string | undefined;
  onDismiss?: (() => void) | undefined;
}) {
  return (
    <div
      role="status"
      className="flex w-[min(20rem,calc(100vw-2rem))] cursor-default items-center justify-between gap-2 rounded-lg bg-white px-[10px] py-2 text-xs text-neutral-900 shadow-lg ring-1 ring-black/5 sm:w-72 dark:bg-[#232531] dark:text-white dark:ring-white/10"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="shrink-0 rounded-lg bg-[#2b9875]/10 p-1 text-[#1f7a5c] backdrop-blur-xl dark:bg-white/5 dark:text-[#3ec495]">
          <Check className="success-tick size-6" strokeWidth={2.5} aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold leading-snug">{title}</p>
          {description && (
            <p className="text-xs leading-snug text-neutral-600 dark:text-gray-400">
              {description}
            </p>
          )}
        </div>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss"
          className="-mr-1 flex size-11 shrink-0 items-center justify-center rounded-md text-neutral-500 transition-colors ease-linear hover:bg-black/5 dark:text-gray-400 dark:hover:bg-white/5"
        >
          <X className="size-5" aria-hidden />
        </button>
      )}
    </div>
  );
}
