import { Bug, CircleCheck, Flag, Flame, GitBranch, Heart, Laugh, Lightbulb, Palette, Rocket, Smile, ThumbsUp, TriangleAlert, Trophy, Wrench, type LucideIcon } from "lucide-react";
import { CATEGORIES, type Category, type ReactionKind } from "@/lib/constants";
import { cn } from "@/lib/utils";

/** One line icon per event category. The UI uses these; emoji stay only inside exported posts and videos. */
export const CATEGORY_ICONS: Record<Category, LucideIcon> = {
  idea: Lightbulb,
  task_done: CircleCheck,
  feature: Rocket,
  bug_found: Bug,
  bug_fixed: Wrench,
  difficulty: TriangleAlert,
  tech_decision: GitBranch,
  design_change: Palette,
  victory: Trophy,
  fun_moment: Smile,
  milestone: Flag,
};

/** `tinted` paints the icon in the category colour; otherwise it inherits the text colour. */
export function CategoryIcon({ category, className, tinted }: { category: Category; className?: string; tinted?: boolean }) {
  const Icon = CATEGORY_ICONS[category];
  return <Icon aria-hidden className={cn("inline-block h-3.5 w-3.5 shrink-0", className)} style={tinted ? { color: CATEGORIES[category].color } : undefined} />;
}

export const REACTION_ICONS: Record<ReactionKind, LucideIcon> = {
  like: Heart,
  fire: Flame,
  clap: ThumbsUp,
  rocket: Rocket,
  laugh: Laugh,
};
