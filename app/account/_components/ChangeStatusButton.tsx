"use client";

import { useState, useTransition, ComponentProps, useMemo } from "react";
import { toast } from "sonner";
import {
  Loader2,
  CheckCircle2,
  CircleX,
  MessageSquare,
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
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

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
    admin: ["waiting_on_customer", "resolved"],
  },
  in_progress: {
    customer: ["closed"],
    admin: ["waiting_on_customer", "resolved"],
  },
  waiting_on_customer: {
    customer: ["in_progress", "closed"],
    admin: ["resolved"],
  },
  resolved: {
    customer: ["closed", "in_progress"],
    admin: ["in_progress", "waiting_on_customer"],
  },
  closed: {},
};

function canTransition(
  current: SupportStatus,
  next: SupportStatus,
  actor: TicketActor,
): boolean {
  return STATUS_TRANSITIONS[current][actor]?.includes(next) ?? false;
}

type ActionConfig = {
  label: string;
  confirmLabel: string;
  pendingLabel: string;
  icon: React.ElementType;
  tone: "danger" | "success" | "info" | "neutral";
  title: string;
  description: Record<TicketActor, string>;
};

const STATUS_ACTIONS: Partial<Record<SupportStatus, ActionConfig>> = {
  closed: {
    label: "Close ticket",
    confirmLabel: "Yes, close ticket",
    pendingLabel: "Closing...",
    icon: CircleX,
    tone: "danger",
    title: "Close this ticket?",
    description: {
      customer:
        "Closing this ticket means you won't be able to reply or reopen it. If you need more help later, you'll have to create a new ticket.",
      admin:
        "This ticket will be permanently closed and no further replies will be possible.",
    },
  },
  resolved: {
    label: "Resolve ticket",
    confirmLabel: "Mark as resolved",
    pendingLabel: "Resolving...",
    icon: CheckCircle2,
    tone: "success",
    title: "Mark this ticket as resolved?",
    description: {
      customer: "This will mark your issue as resolved.",
      admin:
        "The customer will be notified that their issue has been resolved. They can still reopen it if the problem persists.",
    },
  },
  waiting_on_customer: {
    label: "Request information",
    confirmLabel: "Request information",
    pendingLabel: "Sending...",
    icon: MessageSquare,
    tone: "info",
    title: "Request more information?",
    description: {
      customer: "This will mark the ticket as waiting on your response.",
      admin:
        "The ticket will be set to “Waiting on customer” and the customer will be asked to provide more details.",
    },
  },
  in_progress: {
    label: "Reopen ticket",
    confirmLabel: "Reopen ticket",
    pendingLabel: "Reopening...",
    icon: RotateCcw,
    tone: "neutral",
    title: "Reopen this ticket?",
    description: {
      customer:
        "By confirming, your ticket will be moved to In Progress. This means our support team will review your issue, take care of it, and keep you updated through this conversation.",
      admin:
        "The ticket will be moved to In Progress, indicating that you are actively reviewing and handling this issue.",
    },
  },
};

const TONE_STYLES: Record<ActionConfig["tone"], string> = {
  danger: "bg-destructive/10 text-destructive",
  success: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  info: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
  neutral: "bg-muted text-foreground",
};

type Props = {
  ticketId: string;
  currentStatus: SupportStatus;
  targetStatus: SupportStatus;
  disabled?: boolean;
} & Pick<ComponentProps<typeof Button>, "variant" | "size" | "className">;

function ChangeStatusButton({
  ticketId,
  currentStatus,
  targetStatus,
  disabled,
  variant,
  size = "sm",
  className,
}: Props) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const updateTicket = useSupportStore((state) => state.updateTicket);
  const user = useAuthStore((s) => s.user);

  const action = STATUS_ACTIONS[targetStatus];
  if (!user || !action) return null;

  const role = user.role;
  const actor = getActorType(role);

  if (!canTransition(currentStatus, targetStatus, actor)) return null;

  const Icon = action.icon;
  const triggerVariant =
    variant ?? (action.tone === "danger" ? "destructive" : "outline");

  const handleOpenChange = (next: boolean) => {
    // Don't allow dismissing while the request is in flight
    if (isPending) return;
    setOpen(next);
  };

  const handleConfirm = (e: React.MouseEvent) => {
    // Keep the dialog open until the request finishes
    e.preventDefault();
    if (isPending) return;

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
        updateTicket(ticketId, { status: targetStatus });
        setOpen(false);
      } catch (err) {
        console.error("Change ticket status error: ", err);
        toast.error("Something went wrong. Please try again.");
      }
    });
  };

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <Tooltip>
        <TooltipTrigger asChild>
          <AlertDialogTrigger asChild>
            <Button
              type="button"
              variant={triggerVariant}
              size={size}
              className={className}
              disabled={disabled || isPending}
            >
              <Icon className="size-4" />
              <span className="hidden md:inline">{action.label}</span>
            </Button>
          </AlertDialogTrigger>
        </TooltipTrigger>

        <TooltipContent>{action.label}</TooltipContent>
      </Tooltip>
      <AlertDialogContent className="sm:max-w-md">
        <AlertDialogHeader className="items-center text-center gap-3">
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
            {action.description[actor]}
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

// Display order: constructive actions first, destructive last
const ACTION_ORDER: SupportStatus[] = [
  "in_progress",
  "waiting_on_customer",
  "resolved",
  "closed",
];

function getAvailableTransitions(
  current: SupportStatus,
  role: string,
): SupportStatus[] {
  const actor = getActorType(role);
  const allowed = STATUS_TRANSITIONS[current][actor] ?? [];

  return ACTION_ORDER.filter(
    (status) => allowed.includes(status) && status in STATUS_ACTIONS,
  );
}

type MainProps = {
  ticket: { id: string; status: SupportStatus };
  /** Hide specific actions, e.g. ["closed"] on a compact card */
  exclude?: SupportStatus[];
  className?: string;
} & Pick<Props, "variant" | "size">;

export function TicketStatusActions({
  ticket,
  exclude,
  className,
  variant,
  size,
}: MainProps) {
  const role = useAuthStore((s) => s.user?.role);

  const targets = useMemo(() => {
    if (!role) return [];
    return getAvailableTransitions(ticket.status, role).filter(
      (status) => !exclude?.includes(status),
    );
  }, [ticket.status, role, exclude]);

  // Nothing to do (e.g. ticket is closed, or the role has no transitions)
  if (targets.length === 0) return null;

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {targets.map((status) => (
        <ChangeStatusButton
          key={status}
          ticketId={ticket.id}
          currentStatus={ticket.status}
          targetStatus={status}
          variant={variant}
          size={size}
        />
      ))}
    </div>
  );
}
