export const CARD_LINK_CLASS = [
  "absolute inset-0 z-10 rounded-xl focus-visible:outline-none",
  "focus-visible:ring-3 focus-visible:ring-ring/50",
].join(" ")

export const RESOURCE_CARD_CLASS = [
  "relative gap-3 py-3 ring-0 transition-colors",
  "hover:border-primary/35 hover:bg-muted/30",
].join(" ")

export const RESOURCE_META_CLASS = [
  "flex flex-wrap gap-x-4 gap-y-1 text-sm",
  "text-muted-foreground",
].join(" ")

export const FILTER_GRID_CLASS = [
  "grid min-w-0 grid-cols-2 gap-3 lg:grid-cols-3",
  "xl:grid-cols-5",
].join(" ")

export const FILTER_GRID_WIDE_CLASS = [
  "grid min-w-0 grid-cols-2 gap-3 lg:grid-cols-3",
  "xl:grid-cols-6",
].join(" ")

export const READ_ONLY_BADGE_CLASS = [
  "border-warning/30 bg-warning-soft text-warning",
].join(" ")
