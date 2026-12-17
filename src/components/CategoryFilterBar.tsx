import { POST_CATEGORY_LABELS, type Post } from "@/lib/posts";
import { SlidingTabBar } from "@/components/SlidingTabBar";
import { useSocialFeatures } from "@/lib/features";
import {
  LayoutGrid,
  MessagesSquare,
  Stethoscope,
  Wrench,
  Paintbrush,
  Gauge,
  Sparkles,
  Tag,
  Eye,
  ArrowLeftRight,
  Check,
  ChevronDown,
  SlidersHorizontal,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export type CategoryFilter = Post["category"] | "all" | "swaps";

const CATEGORY_ICONS = {
  discussion: MessagesSquare,
  diagnostics: Stethoscope,
  modifications: Wrench,
  bodywork: Paintbrush,
  maintenance: Gauge,
  showcase: Sparkles,
  for_sale: Tag,
  spotted: Eye,
} satisfies Record<Post["category"], typeof MessagesSquare>;

export function CategoryFilterBar({
  category,
  onCategoryChange,
}: {
  category: CategoryFilter;
  onCategoryChange: (category: CategoryFilter) => void;
}) {
  // "Spotted" only exists once the social features SQL has run.
  const social = useSocialFeatures();
  return (
    <SlidingTabBar activeId={category} gliderClassName="bg-foreground">
      {(registerRef) => (
        <>
          <button
            ref={registerRef("all")}
            onClick={() => onCategoryChange("all")}
            className={`relative z-10 flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
              category === "all"
                ? "border-transparent text-background"
                : "border-border bg-card text-foreground hover:border-foreground/40"
            }`}
          >
            <LayoutGrid className="size-3" />
            All
          </button>
          {Object.entries(POST_CATEGORY_LABELS)
            .filter(([id]) => social || id !== "spotted")
            .map(([id, label]) => {
              const Icon = CATEGORY_ICONS[id as Post["category"]];
              return (
                <button
                  key={id}
                  ref={registerRef(id)}
                  onClick={() => onCategoryChange(id as Post["category"])}
                  className={`relative z-10 flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                    category === id
                      ? "border-transparent text-background"
                      : "border-border bg-card text-foreground hover:border-foreground/40"
                  }`}
                >
                  <Icon className="size-3" />
                  {label}
                </button>
              );
            })}
          <button
            ref={registerRef("swaps")}
            onClick={() => onCategoryChange("swaps")}
            className={`relative z-10 flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
              category === "swaps"
                ? "border-transparent text-background"
                : "border-border bg-card text-foreground hover:border-foreground/40"
            }`}
          >
            <ArrowLeftRight className="size-3" />
            Swaps
          </button>
        </>
      )}
    </SlidingTabBar>
  );
}

/** One compact "Topic" button instead of a second scrolling row of pills. */
export function CategoryMenu({
  category,
  onCategoryChange,
}: {
  category: CategoryFilter;
  onCategoryChange: (category: CategoryFilter) => void;
}) {
  const social = useSocialFeatures();
  const options: { id: CategoryFilter; label: string; icon: typeof LayoutGrid }[] = [
    { id: "all", label: "All topics", icon: LayoutGrid },
    ...Object.entries(POST_CATEGORY_LABELS)
      .filter(([id]) => social || id !== "spotted")
      .map(([id, label]) => ({
        id: id as CategoryFilter,
        label,
        icon: CATEGORY_ICONS[id as Post["category"]],
      })),
    { id: "swaps", label: "Swaps", icon: ArrowLeftRight },
  ];
  const current = options.find((o) => o.id === category) ?? options[0]!;
  const filtered = category !== "all";
  const Icon = filtered ? current.icon : SlidersHorizontal;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Topic: ${current.label}`}
        className={`flex min-h-9 max-w-[9.5rem] shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors ${
          filtered
            ? "border-transparent bg-foreground text-background"
            : "border-border bg-card text-foreground"
        }`}
      >
        <Icon className="size-3.5 shrink-0" />
        <span className="truncate">{filtered ? current.label : "Topic"}</span>
        <ChevronDown className="size-3.5 shrink-0 opacity-70" />
      </DropdownMenuTrigger>
      {/* iOS-style glass menu: frosted, very round, hairline dividers, tick on the right. */}
      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-64 rounded-[1.75rem] border border-white/40 bg-white/70 p-1.5 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.35)] backdrop-blur-2xl backdrop-saturate-150 dark:border-white/10 dark:bg-neutral-900/70 dark:shadow-[0_20px_60px_-10px_rgba(0,0,0,0.8)]"
      >
        <p className="px-3.5 pb-1.5 pt-2 text-[13px] font-medium text-muted-foreground">
          Show posts about
        </p>
        <div className="divide-y divide-black/5 overflow-hidden rounded-[1.25rem] dark:divide-white/5">
          {options.map(({ id, label, icon: ItemIcon }) => {
            const selected = id === category;
            return (
              <DropdownMenuItem
                key={id}
                onSelect={() => onCategoryChange(id)}
                className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-none px-3.5 text-[15px] focus:bg-black/5 dark:focus:bg-white/10 ${
                  selected ? "font-semibold" : ""
                }`}
              >
                <ItemIcon className="size-[18px] text-muted-foreground" />
                <span className="flex-1">{label}</span>
                {selected && <Check className="size-[18px] text-primary" strokeWidth={2.5} />}
              </DropdownMenuItem>
            );
          })}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
