// Guards the Activity fixes found on native and reproduced on web:
// a toast tap falling through to the row underneath, the 320px header
// wrapping, and the filter strip squashed in the tablet/landscape popover.
import { expect, test } from "bun:test";
import { readFileSync } from "fs";

const src = (p: string) => readFileSync(`${import.meta.dir}/../${p}`, "utf8");
const nc = src("src/components/NotificationCenter.tsx");

test("toasts stay tappable over modal dialogs (body has pointer-events: none)", () => {
  expect(src("src/styles.css")).toMatch(
    /\[data-sonner-toast\]\s*\{\s*pointer-events:\s*auto;\s*\}/,
  );
});

test("a tap on a toast is not an outside tap for Activity (phone dialog and desktop popover)", () => {
  expect(nc).toMatch(/closest\("\[data-sonner-toaster\]"\)\) e\.preventDefault\(\)/);
  expect(nc.match(/onInteractOutside=\{keepOpenForToast\}/g)?.length).toBe(2);
});

test("header row never wraps; header and filter strip never shrink below their buttons", () => {
  expect(nc).not.toContain("flex flex-wrap items-center gap-x-1 border-b");
  expect(nc).toContain('className="flex shrink-0 items-center gap-x-1 border-b px-2 py-1.5"');
  expect(nc).toContain("min-w-0 flex-1 truncate whitespace-nowrap text-lg font-bold");
  expect(nc).toContain('<CheckCheck className="size-4 max-[359px]:hidden" />');
  expect(nc).toMatch(/className="flex shrink-0 gap-2 overflow-x-auto border-b px-3 py-2/);
  // filter buttons keep their 44px tap height
  expect(nc).toMatch(/aria-pressed=\{filter === t\.id\}[\s\S]{0,120}inline-flex min-h-11 shrink-0/);
});
