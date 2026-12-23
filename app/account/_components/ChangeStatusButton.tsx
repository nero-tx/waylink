"use client";

import { useState, useTransition, type ComponentProps } from "react";
import { toast } from "sonner";
import {
  Loader2,
  CheckCircle2,
  CircleX,
  MessageSquare,
  Play,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { SupportStatus } from "@/lib/all-types";
import { changeTicketStatus } from "@/actions/support.action";
import { useSupportStore } from "@/stores/support.store";
import { useAuthStore } from "@/stores/auth.store";

type TicketActor = "customer" | "admin";
const CUSTOMER_ROLES = ["user", "provider"];

function getActorType(role: string): TicketActor {
  return CUSTOMER_ROLES.includes(role) ? "customer" : "admin";
}

const STATUS_TRANSITIONS: Record<
  SupportStatus,
  Partial<Record<TicketActor, SupportStatus[]>>
> = {
  open: {
    customer: ["closed"],
    admin: ["in_progress", "waiting_on_customer", "resolved", "closed"],
  },
  in_progress: {
    customer: ["closed"],
    admin: ["waiting_on_customer", "resolved", "closed"],
  },
  waiting_on_customer: {
    customer: ["in_progress", "closed"],
    admin: ["in_progress", "resolved", "closed"],
  },
  resolved: {
    customer: ["in_progress", "closed"],
    admin: ["in_progress", "waiting_on_customer", "closed"],
  },
  closed: {},
};

const ACTION_ORDER: SupportStatus[] = [
  "in_progress",
  "waiting_on_customer",
  "resolved",
  "closed",
];

type ActionConfig = {
  label: string;
  confirmLabel: string;
  pendingLabel: string;
  icon: React.ElementType;
  tone: "danger" | "success" | "info" | "neutral";
  title: string;
  description: string;
};

const TONE_STYLES: Record<ActionConfig["tone"], string> = {
  danger: "bg-destructive/10 text-destructive",
  success: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  info: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
  neutral: "bg-muted text-foreground",
};

const TRIGGER_BASE =
  "rounded-full border font-medium shadow-none transition-[color,background-color,border-color,transform] active:scale-[0.97] motion-reduce:transform-none motion-reduce:transition-none";

const TRIGGER_STYLES: Record<ActionConfig["tone"], string> = {
  danger:
    "border-destructive/30 bg-transparent text-destructive hover:bg-destructive/10 hover:text-destructive focus-visible:ring-destructive/30 dark:border-destructive/40 dark:bg-transparent dark:hover:bg-destructive/20",
  success:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 hover:text-emerald-800 focus-visible:ring-emerald-500/30 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-400 dark:hover:bg-emerald-500/20 dark:hover:text-emerald-300",
  info: "border-sky-500/30 bg-sky-500/10 text-sky-700 hover:bg-sky-500/20 hover:text-sky-800 focus-visible:ring-sky-500/30 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-400 dark:hover:bg-sky-500/20 dark:hover:text-sky-300",
  neutral:
    "border-border bg-muted text-foreground hover:bg-muted/70 hover:text-foreground dark:border-border dark:bg-muted dark:hover:bg-muted/70",
};

const CONFIRM_STYLES: Record<ActionConfig["tone"], string> = {
  danger: "",
  success: "bg-emerald-700 text-white hover:bg-emerald-800",
  info: "bg-sky-700 text-white hover:bg-sky-800",
  neutral: "",
};

function getActionConfig(
  current: SupportStatus,
  target: SupportStatus,
  actor: TicketActor,
): ActionConfig | null {
  const isAdmin = actor === "admin";

  switch (target) {
    case "closed":
      return {
        label: "Close ticket",
        confirmLabel: "Close ticket",
        pendingLabel: "Closing...",
        icon: CircleX,
        tone: "danger",
        title: "Close this ticket?",
        description: isAdmin
          ? "This ticket will be permanently closed and no further replies will be possible."
          : "You won't be able to reply to or reopen this ticket. If you need more help, you'll have to create a new one.",
      };

    case "resolved":
      return {
        label: "Resolve ticket",
        confirmLabel: "Mark as resolved",
        pendingLabel: "Resolving...",
        icon: CheckCircle2,
        tone: "success",
        title: "Mark this ticket as resolved?",
        description:
          "The customer can still reopen it if the problem persists.",
      };

    case "waiting_on_customer":
      return {
        label: "Customer reply",
        confirmLabel: "Request customer reply",
        pendingLabel: "Sending request...",
        icon: MessageSquare,
        tone: "info",
        title: "Request a customer response?",
        description:
          "The ticket will be moved to Waiting on Customer. The customer will be notified that additional information is needed before the support team can proceed.",
      };

    case "in_progress": {
      const isReopen = current === "resolved";
      const label = isReopen
        ? "Reopen ticket"
        : current === "open"
          ? "Start working"
          : "Resume ticket";

      return {
        label,
        confirmLabel: label,
        pendingLabel: "Updating...",
        icon: isReopen ? RotateCcw : Play,
        tone: "neutral",
        title: `${label}?`,
        description: isAdmin
          ? "The ticket will be marked as In Progress and handled by the support team."
          : "The ticket will go back to In Progress so the support team can continue working on it.",
      };
    }

    default:
      return null;
  }
}

type ButtonStyleProps = Pick<
  ComponentProps<typeof Button>,
  "variant" | "size" | "className"
>;

type ChangeStatusButtonProps = {
  ticketId: string;
  currentStatus: SupportStatus;
  targetStatus: SupportStatus;
  role: string;
  disabled?: boolean;
} & ButtonStyleProps;

function ChangeStatusButton({
  ticketId,
  currentStatus,
  targetStatus,
  role,
  disabled,
  variant,
  size = "sm",
  className,
}: ChangeStatusButtonProps) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const updateTicket = useSupportStore((state) => state.updateTicket);

  const actor = getActorType(role);
  const action = getActionConfig(currentStatus, targetStatus, actor);
  if (!action) return null;

  const Icon = action.icon;

  const handleOpenChange = (next: boolean) => {
    // Don't allow dismissing while the request is in flight
    if (!isPending) setOpen(next);
  };

  const handleConfirm = () => {
    startTransition(async () => {
      try {
        const res = await changeTicketStatus(
          ticketId,
          targetStatus,
          role === "provider" ? "provider" : "user",
          actor,
        );

        if (!res.success) {
          toast.error(res.message || "Failed to update ticket status.");
          return;
        }

        toast.success(res.message || "Ticket status updated.");
        setOpen(false);
        updateTicket(ticketId, { status: targetStatus });
      } catch (err) {
        console.error("Change ticket status error:", err);
        toast.error("Something went wrong. Please try again.");
      }
    });
  };

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogTrigger asChild>
        <Button
          type="button"
          variant={variant ?? "outline"}
          size={size}
          className={cn(
            TRIGGER_BASE,
            !variant && TRIGGER_STYLES[action.tone],
            className,
            "aspect-square p-0 has-[>svg]:p-0 md:aspect-auto md:px-3 md:has-[>svg]:px-2.5",
          )}
          aria-label={action.label}
          title={action.label}
          disabled={disabled || isPending}
        >
          <Icon className="size-4" />
          <span className="hidden md:inline">{action.label}</span>
        </Button>
      </AlertDialogTrigger>

      <AlertDialogContent className="sm:max-w-md">
        <AlertDialogHeader className="items-center gap-3 text-center">
          <div className="flex items-center justify-center gap-2.5">
            <div
              className={cn(
                "flex size-10 shrink-0 items-center justify-center rounded-xl border shadow-sm",
                TONE_STYLES[action.tone],
              )}
            >
              <Icon className="size-5" />
            </div>
            <AlertDialogTitle className="text-lg font-semibold tracking-tight">
              {action.title}
            </AlertDialogTitle>
          </div>

          <AlertDialogDescription className="text-sm leading-relaxed text-muted-foreground">
            {action.description}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter className="gap-2 sm:gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => setOpen(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant={action.tone === "danger" ? "destructive" : "default"}
            disabled={isPending}
            className={CONFIRM_STYLES[action.tone]}
            onClick={handleConfirm}
          >
            {isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Icon className="size-4" />
            )}
            {isPending ? action.pendingLabel : action.confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

type TicketStatusActionsProps = {
  ticket: { id: string; status: SupportStatus };
  /** Hide specific actions, e.g. ["closed"] on a compact card */
  exclude?: SupportStatus[];
  disabled?: boolean;
} & ButtonStyleProps;

export function TicketStatusActions({
  ticket,
  exclude,
  disabled,
  className,
  variant,
  size,
}: TicketStatusActionsProps) {
  const role = useAuthStore((s) => s.user?.role);
  if (!role) return null;

  const allowed = STATUS_TRANSITIONS[ticket.status]?.[getActorType(role)] ?? [];
  const targets = ACTION_ORDER.filter(
    (status) => allowed.includes(status) && !exclude?.includes(status),
  );

  if (targets.length === 0) return null;

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {targets.map((status) => (
        <ChangeStatusButton
          key={status}
          ticketId={ticket.id}
          currentStatus={ticket.status}
          targetStatus={status}
          role={role}
          disabled={disabled}
          variant={variant}
          size={size}
        />
      ))}
    </div>
  );
}
