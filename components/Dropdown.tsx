import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

const VARIANTS = {
  orange: {
    trigger: [
      "hover:border-orange-400 hover:text-orange-600 dark:hover:text-orange-400",
      "data-[state=open]:border-orange-500 data-[state=open]:text-orange-600 dark:data-[state=open]:text-orange-400",
      "focus-visible:border-orange-500 focus-visible:ring-orange-500/20",
    ],
    item: "focus:bg-orange-50 focus:text-orange-700 dark:focus:bg-orange-950/50 dark:focus:text-orange-300",
  },
  blue: {
    trigger: [
      "hover:border-blue-400 hover:text-blue-600 dark:hover:text-blue-400",
      "data-[state=open]:border-blue-500 data-[state=open]:text-blue-600 dark:data-[state=open]:text-blue-400",
      "focus-visible:border-blue-500 focus-visible:ring-blue-500/20",
    ],
    item: "focus:bg-blue-50 focus:text-blue-700 dark:focus:bg-blue-950/50 dark:focus:text-blue-300",
  },
  amber: {
    trigger: [
      "hover:border-amber-400 hover:text-amber-600 dark:hover:text-amber-400",
      "data-[state=open]:border-amber-500 data-[state=open]:text-amber-600 dark:data-[state=open]:text-amber-400",
      "focus-visible:border-amber-500 focus-visible:ring-amber-500/20",
    ],
    item: "focus:bg-amber-50 focus:text-amber-700 dark:focus:bg-amber-950/50 dark:focus:text-amber-300",
  },
  green: {
    trigger: [
      "hover:border-green-400 hover:text-green-600 dark:hover:text-green-400",
      "data-[state=open]:border-green-500 data-[state=open]:text-green-600 dark:data-[state=open]:text-green-400",
      "focus-visible:border-green-500 focus-visible:ring-green-500/20",
    ],
    item: "focus:bg-green-50 focus:text-green-700 dark:focus:bg-green-950/50 dark:focus:text-green-300",
  },
} as const;

type DropdownProps<T extends string> = {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
  variant?: keyof typeof VARIANTS;
  className?: string;
};

function Dropdown<T extends string>({
  label,
  value,
  options,
  onChange,
  variant = "orange",
  className,
}: DropdownProps<T>) {
  const styles = VARIANTS[variant];

  return (
    <Select value={value} onValueChange={(next) => onChange(next as T)}>
      <SelectTrigger
        aria-label={label}
        className={cn(
          "w-full min-w-0 transition-[color,border-color,box-shadow] duration-150 md:w-44",
          styles.trigger,
          className,
        )}
      >
        <SelectValue placeholder={label} />
      </SelectTrigger>

      <SelectContent>
        {options.map((option) => (
          <SelectItem
            key={option.value}
            value={option.value}
            className={styles.item}
          >
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export default Dropdown;
