import { useId } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { DifficultyLevel, ExperienceType } from "@/lib/all-types";
import { ReactNode } from "react";
import { Search, X, Leaf, Footprints, Mountain, Flame } from "lucide-react";
import Dropdown from "./Dropdown";

export interface Filters {
  difficulty: DifficultyLevel | null;
  onlyVerified: boolean;
  minPrice?: number;
  maxPrice?: number;
}

export const DEFAULT_FILTERS: Filters = {
  difficulty: null,
  onlyVerified: false,
};

export const SORT_OPTIONS = [
  { value: "recommended", label: "Recommended" },
  { value: "basePrice", label: "Price: low to high" },
  { value: "-basePrice", label: "Price: high to low" },
  { value: "-bookingsCount", label: "Most booked" },
  { value: "-reviewsCount", label: "Most reviews" },
  { value: "-averageRating", label: "Top rated" },
] as const;

export type SortKey = (typeof SORT_OPTIONS)[number]["value"];
export type TypeKey = ExperienceType | "all";

export const TYPE_OPTIONS: { value: TypeKey; label: string }[] = [
  { value: "all", label: "All types" },
  { value: "tour", label: "Tours" },
  { value: "adventure", label: "Adventure" },
  { value: "cultural", label: "Cultural" },
  { value: "entertainment", label: "Entertainment" },
  { value: "food_drink", label: "Food & drink" },
  { value: "sports", label: "Sports" },
  { value: "wellness", label: "Wellness" },
  { value: "water", label: "Water" },
  { value: "wildlife", label: "Wildlife" },
  { value: "photography", label: "Photography" },
  { value: "nature", label: "Nature" },
  { value: "shopping", label: "Shopping" },
  { value: "nightlife", label: "Nightlife" },
  { value: "learning", label: "Learning" },
  { value: "seasonal", label: "Seasonal" },
];

export const DIFFICULTIES = [
  {
    value: "easy",
    label: "Easy",
    icon: Leaf,
    color: "green",
  },
  {
    value: "moderate",
    label: "Moderate",
    icon: Footprints,
    color: "blue",
  },
  {
    value: "challenging",
    label: "Challenging",
    icon: Mountain,
    color: "amber",
  },
  {
    value: "extreme",
    label: "Extreme",
    icon: Flame,
    color: "red",
  },
] as const;

const difficultyStyles = {
  green:
    "border-green-500/30 text-green-600 hover:bg-green-500/10! data-[active=true]:border-green-500! data-[active=true]:bg-green-500/10! dark:text-green-400",
  blue: "border-blue-500/30 text-blue-600 hover:bg-blue-500/10! data-[active=true]:border-blue-500! data-[active=true]:bg-blue-500/10! dark:text-blue-400",
  amber:
    "border-amber-500/30 text-amber-600 hover:bg-amber-500/10! data-[active=true]:border-amber-500! data-[active=true]:bg-amber-500/10! dark:text-amber-400",
  red: "border-red-500/30 text-red-600 hover:bg-red-500/10! data-[active=true]:border-red-500! data-[active=true]:bg-red-500/10! dark:text-red-400",
} as const;

export function ExpFiltersPanel({
  filters,
  onChange,
  onReset,
  activeCount,
}: {
  filters: Filters;
  onChange: (next: Filters) => void;
  onReset: () => void;
  activeCount: number;
}) {
  const id = useId(); // the panel renders twice: sidebar and mobile sheet

  const setPrice = (key: "minPrice" | "maxPrice", raw: string) => {
    const n = Number(raw);
    onChange({ ...filters, [key]: raw === "" || !(n >= 0) ? undefined : n });
  };

  return (
    <div className="space-y-6">
      <div className="flex h-8 items-center justify-between">
        <h2 className="text-sm font-semibold">Filters</h2>
        {activeCount > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onReset}
            className="text-orange-3"
          >
            Clear all
          </Button>
        )}
      </div>

      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-medium">Price (USD)</legend>
        <div className="grid grid-cols-2 gap-2">
          {(["minPrice", "maxPrice"] as const).map((key) => (
            <Input
              key={key}
              type="number"
              inputMode="numeric"
              min={0}
              aria-label={
                key === "minPrice" ? "Minimum price" : "Maximum price"
              }
              placeholder={key === "minPrice" ? "Min" : "Max"}
              value={filters[key] ?? ""}
              onChange={(e) => setPrice(key, e.target.value)}
              className="bg-background"
            />
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-sm font-medium">Difficulty</legend>
        <div className="grid gap-2">
          {DIFFICULTIES.map(({ value, label, icon: Icon, color }) => {
            const active = filters.difficulty === value;

            return (
              <Button
                key={value}
                variant="outline"
                aria-pressed={active}
                data-active={active}
                onClick={() =>
                  onChange({
                    ...filters,
                    difficulty: active ? null : value,
                  })
                }
                className={cn(difficultyStyles[color])}
              >
                <Icon className="size-4" />
                {label}
              </Button>
            );
          })}
        </div>
      </fieldset>

      <div className="flex items-center justify-between gap-3">
        <Label htmlFor={id}>Verified providers only</Label>
        <Switch
          id={id}
          checked={filters.onlyVerified}
          onCheckedChange={(onlyVerified) =>
            onChange({ ...filters, onlyVerified })
          }
          className="data-[state=checked]:bg-orange-3"
        />
      </div>
    </div>
  );
}

export function ExpToolbar(props: {
  search: string;
  onSearch: (v: string) => void;
  type: TypeKey;
  onType: (v: TypeKey) => void;
  sort: SortKey;
  onSort: (v: SortKey) => void;
  filterButton: ReactNode;
}) {
  return (
    <div className="sticky top-18 z-40 border-b backdrop-blur-md md:top-20">
      <div className="mian-container flex flex-col gap-2 px-4 py-3 md:flex-row">
        <div className="relative flex-1">
          <Search
            aria-hidden
            className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            aria-label="Search experiences"
            placeholder="Search experiences or destinations"
            value={props.search}
            onChange={(e) => props.onSearch(e.target.value)}
            className="px-9"
          />
          {props.search && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => props.onSearch("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer p-1 text-muted-foreground hover:text-orange-3"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex gap-2">
          {props.filterButton}
          <Dropdown
            label="Experience type"
            value={props.type}
            options={TYPE_OPTIONS}
            onChange={props.onType}
          />
          <Dropdown
            label="Sort by"
            value={props.sort}
            options={SORT_OPTIONS}
            onChange={props.onSort}
          />
        </div>
      </div>
    </div>
  );
}
