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
} from "lucide-react";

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
